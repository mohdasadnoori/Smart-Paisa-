const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/assistant", async (req, res) => {
  const { message, summary } = req.body || {};
  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Please enter a message." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.json({
      mode: "offline",
      reply: offlineReply(message, summary || {})
    });
  }

  try {
    const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        instructions: "You are SmartPaisa AI, an educational personal budgeting assistant for Indian users. Give simple, practical budgeting and saving guidance in INR. Do not provide investment, tax, loan, insurance, or other regulated financial recommendations. Never ask for bank details, passwords, OTPs, card numbers, or account credentials. Be supportive and concise. Clearly state that suggestions are educational, not professional financial advice.",
        input: `User's current money summary (INR): ${JSON.stringify(summary)}\n\nUser question: ${message}`
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      console.error("AI provider error:", response.status, err);
      return res.status(502).json({
        mode: "offline",
        reply: offlineReply(message, summary || {})
      });
    }

    const data = await response.json();
    const output = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    return res.json({
      mode: "ai",
      reply: output || offlineReply(message, summary || {})
    });
  } catch (error) {
    console.error("Assistant error:", error.message);
    return res.json({
      mode: "offline",
      reply: offlineReply(message, summary || {})
    });
  }
});

function offlineReply(message, summary) {
  const q = message.toLowerCase();
  const income = Number(summary.income || 0);
  const expense = Number(summary.expense || 0);
  const savings = income - expense;
  const rate = income > 0 ? Math.round((savings / income) * 100) : 0;

  if (q.includes("save") || q.includes("saving")) {
    return `Your recorded income is ₹${income.toLocaleString("en-IN")} and expenses are ₹${expense.toLocaleString("en-IN")}. Your current difference is ₹${savings.toLocaleString("en-IN")}. Try setting a small weekly saving target, reviewing non-essential purchases, and saving towards one clear goal.`;
  }
  if (q.includes("budget")) {
    return `A simple starting point is to divide your available monthly income into needs, wants and savings. First list fixed essentials, then set a limit for flexible spending. Your recorded expense total is ₹${expense.toLocaleString("en-IN")}. Review the budget weekly and adjust it realistically.`;
  }
  if (q.includes("expense") || q.includes("spend")) {
    return `Your recorded expenses total ₹${expense.toLocaleString("en-IN")}. Check the category breakdown on your dashboard to spot the largest areas. Look for repeat purchases you can plan better; avoid cutting essential needs.`;
  }
  if (q.includes("income")) {
    return `Your recorded income is ₹${income.toLocaleString("en-IN")}. Add each income entry with a clear note so your dashboard can compare income and expenses accurately.`;
  }
  return `Here's your current snapshot: income ₹${income.toLocaleString("en-IN")}, expenses ₹${expense.toLocaleString("en-IN")}, and the difference is ₹${savings.toLocaleString("en-IN")}. Your savings-to-income rate is ${rate}%. I can help you think through budgeting, tracking expenses or setting a realistic savings goal. This is general financial education, not professional financial advice.`;
}

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => console.log(`SmartPaisa AI running on port ${PORT}`));
