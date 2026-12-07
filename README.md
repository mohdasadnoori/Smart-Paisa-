# SmartPaisa — Personal Finance Manager v2

AI features have been removed. This version is a simple multi-user monthly income and expense manager using INR.

## What it does
- Email/password registration, login, logout and password reset
- First-time **Get Your Analysis** form after registration/login
- Records monthly salary and monthly expenses: Grocery, Bills, Entertainment, Fuel/Transport, Kids, Family, Education, Healthcare and Other
- Calculates total expenses and remaining monthly money automatically
- Displays five practical, general savings ideas according to the remaining amount (starting at ₹5,000)
- Lets each user edit salary and all expense amounts whenever income or costs change
- Saves each user's profile in Supabase with Row Level Security
- Responsive white-and-blue interface

No AI assistant, AI API key, demo account, sample balance, bank connection or payment movement is included.

## 1. Supabase setup
1. Create/open your Supabase project.
2. Open **SQL Editor** and run the complete `supabase.sql` file.
3. In **Project Settings → API / API Keys**, copy the Project URL and anon/publishable key.
4. In **Authentication → URL Configuration**, set Site URL to your deployed Render URL and add it to Redirect URLs.
5. Keep email confirmation enabled if you want users to verify their email. Configure a trusted SMTP provider before public launch for reliable email delivery.

## 2. GitHub upload
Upload all files and folders in this project, including `server.js`, `package.json`, `.env.example`, `supabase.sql`, `README.md`, and the `public` folder.
Do not upload real secret keys or a `.env` file.

## 3. Render deployment
Create a Render Web Service connected to the GitHub repository:
- Build command: `npm install`
- Start command: `npm start`

Add these environment variables in Render:
- `SUPABASE_URL` = Supabase project URL
- `SUPABASE_ANON_KEY` = Supabase anon/publishable key

No OpenAI key or Supabase service-role key is required by this version. Never put a service-role key in browser code or GitHub.

## 4. Test before sharing publicly
1. Register with a test email and verify it if confirmation is enabled.
2. Log in. If the account has no finance profile, the Get Your Analysis form opens.
3. Enter salary and monthly category expenses, then save.
4. Check the dashboard calculations and the five savings suggestions.
5. Use Edit salary & expenses and confirm the changes persist after logout/login.
6. Test password reset and email confirmation.

## Notes
The remaining amount is a calculation from the monthly estimates entered by the user, not a live bank balance. Savings ideas are general budgeting education, not personalised investment, tax, lending or financial advice. Users should discuss financial products with a qualified professional and trusted adult. This application does not connect to banks or move money. Review privacy requirements, backups, authentication email delivery and security before public launch.
