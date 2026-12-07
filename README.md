# SmartPaisa 2.0 — Personal Finance Manager (No AI)

SmartPaisa is a multi-user personal finance app. It does not use an AI chatbot, AI analysis, or an OpenAI API key.

## Features
- Email/password sign-up and login with Supabase Auth.
- First-login salary and monthly category expense setup; user can edit it later.
- Overview cards for income, expenses, remaining amount and savings rate.
- Expense category doughnut charts and six-month income/expense bar chart.
- Transactions (income/expense), searchable in the account's activity list, with CSV export.
- Monthly category budgets with progress and overspend warnings.
- Savings goals with editable progress.
- Bill due-date reminders.
- Monthly spending calendar.
- Print / Save PDF report and light/dark theme.
- Row Level Security on all user-owned tables.

## Deploy on Render
1. Upload the contents of this ZIP to the root of your GitHub repository (replace the previous SmartPaisa app files).
2. Create / update a Render **Web Service** connected to that repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add Render Environment Variables:
   - `SUPABASE_URL` = Supabase Project URL
   - `SUPABASE_ANON_KEY` = Supabase publishable/anon key
6. Deploy. No OpenAI key and no service-role key are required by this version.

## Supabase database
Run the complete `supabase.sql` file in Supabase SQL Editor. It preserves existing `finance_profiles` data and creates the transactions, category budgets, savings goals and bill reminders tables with user-specific RLS policies. If your current project already has the profile table, running this script again is intended to be safe.

## Important setup checks
- In Supabase Auth, configure the correct Site URL and redirect URLs for your Render domain.
- For public use, configure email SMTP/verification, privacy information, backups and account recovery.
- Test with two separate test accounts and confirm that each account can only see its own rows.
- This app is a budgeting tool, not a bank connection. Users enter their own data manually.
- Budget totals combine the monthly estimates from the salary setup with transactions logged in the current month. Avoid entering the same expense in both places, or it will be counted twice.
- The report button uses the browser's Print dialog; choose “Save as PDF”.

## Local run
`npm install` then `npm start`; open `http://localhost:3000`. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in the environment before starting.
