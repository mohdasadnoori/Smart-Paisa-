const express = require("express");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

const PORT = process.env.PORT || 3000;
const required = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
const missing = required.filter(k => !process.env[k]);
if (missing.length) {
  console.error("Missing required environment variables:", missing.join(", "));
  process.exit(1);
}

const supabaseUrl = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const admin = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

app.get("/api/config", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ supabaseUrl, supabaseAnonKey: anonKey });
});

async function requireUser(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Please sign in to continue." });

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ error: "Your session is invalid or expired. Please sign in again." });
  req.user = data.user;
  next();
}

app.post("/api/assistant", requireUser, async (req, res) => {
  const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
  if (!message || message.length > 1500) {
    return res.status(400).json({ error: "Enter a message of up to 1,500 characters." });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "The AI assistant is not configured yet. Please try again later." });
  }

  try {
    const uid = req.user.id;
    const [txResult, budgetResult, goalsResult] = await Promise.all([
      admin.from("transactions").select("title,amount,type,category,transaction_date").eq("user_id", uid).order("transaction_date", { ascending: false }).limit(500),
      admin.from("budgets").select("month,amount").eq("user_id", uid).order("month", { ascending: false }).limit(12),
      admin.from("saving_goals").select("name,target_amount,current_amount,target_date").eq("user_id", uid).limit(30)
    ]);
    if (txResult.error || budgetResult.error || goalsResult.error) {
      console.error("AI context query failed", txResult.error || budgetResult.error || goalsResult.error);
      return res.status(500).json({ error: "Could not load your financial summary." });
    }

    const transactions = txResult.data || [];
    const income = transactions.filter(x => x.type === "income").reduce((a, x) => a + Number(x.amount), 0);
    const expenses = transactions.filter(x => x.type === "expense").reduce((a, x) => a + Number(x.amount), 0);
    const byCategory = {};
    transactions.filter(x => x.type === "expense").forEach(x => {
      byCategory[x.category] = (byCategory[x.category] || 0) + Number(x.amount);
    });

    const context = {
      currency: "INR",
      income_total: income,
      expense_total: expenses,
      difference: income - expenses,
      expense_by_category: byCategory,
      monthly_budgets: budgetResult.data || [],
      saving_goals: goalsResult.data || []
    };

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: [
          "You are SmartPaisa AI, an educational budgeting and money-management assistant for users in India.",
          "Use Indian Rupees and the user's supplied account summary when relevant.",
          "Give clear, practical, non-judgmental guidance about tracking expenses, budgeting and savings habits.",
          "Do not recommend specific investments, securities, loans, insurance, tax strategies or financial products.",
          "Do not claim to be a certified financial adviser. State that guidance is educational, not professional financial advice.",
          "Never ask for passwords, OTPs, PINs, card numbers, bank credentials or account numbers.",
          "Keep answers concise and explain calculations where useful."
        ].join(" "),
        input: `Authenticated user's financial summary:\n${JSON.stringify(context)}\n\nQuestion:\n${message}`
      })
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("AI provider returned", response.status, payload.error || "");
      return res.status(502).json({ error: "The AI service is temporarily unavailable. Please try again." });
    }
    const answer = (payload.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n")
      .trim();

    res.json({ reply: answer || "I couldn't prepare an answer just now. Please try again." });
  } catch (err) {
    console.error("Assistant error:", err.message);
    res.status(500).json({ error: "Something went wrong while preparing your answer." });
  }
});

app.use(express.static(path.join(__dirname, "public"), {
  etag: true,
  maxAge: "1h"
}));
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => console.log(`SmartPaisa AI listening on ${PORT}`));
