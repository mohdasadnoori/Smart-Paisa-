# SmartPaisa AI — Production Launch 1.0

This is a real multi-user application. It contains no demo accounts, seeded transactions, sample balances or browser-local financial storage.

## Included features
- Public account registration, login, logout and password reset
- Private user-specific transactions (create, edit, delete)
- Monthly budget management
- Saving goals with progress editing
- Dashboard, category breakdown and spending insights
- Authenticated AI assistant that reads the signed-in user's financial records server-side
- Supabase Row Level Security (RLS)
- Responsive white-and-blue interface
- INR formatting

## 1. Create Supabase project
1. Create a project at https://supabase.com.
2. Open **SQL Editor**.
3. Paste and run the complete `supabase.sql` file.
4. Open **Project Settings → API** (or API Keys).
5. Copy the Project URL and publishable/anon key.
6. Keep the `service_role` / secret key private. It belongs only in Render environment variables.

## 2. Configure Supabase Auth
1. Open **Authentication → URL Configuration**.
2. Set Site URL to your deployed Render URL, e.g. `https://your-app.onrender.com`.
3. Add that URL to Redirect URLs.
4. In **Authentication → Providers → Email**, enable email signup.
5. For production, configure an SMTP provider and test confirmation and password-reset emails.
6. If email confirmation is enabled, users must confirm their email before logging in. This is recommended.

## 3. Upload to GitHub
Upload all project files and folders, including:
- `server.js`
- `package.json`
- `.env.example`
- `supabase.sql`
- `README.md`
- `public/index.html`
- `public/styles.css`
- `public/app.js`

Do not upload a real `.env` file or API keys.

## 4. Deploy on Render
1. Create a **Web Service** and connect your GitHub repository.
2. Runtime: Node.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add these Environment Variables:
   - `SUPABASE_URL` = your Supabase project URL
   - `SUPABASE_ANON_KEY` = your Supabase anon/publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase service-role/secret key
   - `OPENAI_API_KEY` = your AI provider key (required for live AI)
   - `OPENAI_MODEL` = `gpt-4.1-mini` (optional; default is this)
6. Deploy and open the Render URL.

## 5. Test launch
- Register a new account.
- Confirm email if confirmation is enabled.
- Log in and verify that the dashboard starts empty.
- Add an income transaction and an expense.
- Edit and delete a transaction.
- Set the current month's budget.
- Create and update a saving goal.
- Test password reset.
- Test the AI assistant after adding `OPENAI_API_KEY`.

## Security notes
- The browser receives only the Supabase anon/publishable key. This key is designed for use with RLS.
- The Supabase service-role key is used only by the Node server for the AI context query. It bypasses RLS and must never be exposed to the browser, committed to GitHub, or shared.
- The AI route verifies the user's Supabase access token before reading records and fetches only that user's data.
- RLS policies enforce ownership for normal database operations.
- Use HTTPS hosting, strong passwords, email confirmation, and a trusted SMTP provider.
- Do not collect bank login credentials, card numbers, PINs or OTPs.
- AI guidance is educational and not professional financial, investment, tax or lending advice.
- This application does not connect to banks or move money.

## Important production checklist
Before a public launch to real users, also configure Supabase backups, monitor Render logs, set AI provider usage limits, publish a privacy policy and terms, and review applicable Indian privacy and consumer-protection requirements. This project is a working application foundation, not a legal or security certification.
