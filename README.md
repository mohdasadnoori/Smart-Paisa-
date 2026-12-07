# SmartPaisa AI

A responsive, no-login personal money manager built for an educational exhibition.

## Features
- Dashboard for income, expenses, balance and savings rate
- Add income and expense transactions
- Category-based expense analysis
- Monthly budget tracker
- Savings goals
- AI Money Assistant with a useful offline fallback
- Browser local storage (data stays on the same browser/device)
- INR formatting throughout

## Run locally
1. Install Node.js 18 or newer.
2. Open this project folder in a terminal.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Deploy on Render
1. Upload this project to a GitHub repository.
2. In Render, create a **Web Service** and connect the repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Choose a free/appropriate instance according to Render's current plans.
6. Deploy. Render provides the public URL.

## Enable real AI
The app works without an AI key using its offline assistant. To enable live AI:
1. Create an API key with your chosen AI provider.
2. In Render → your service → Environment, add `OPENAI_API_KEY`.
3. Optionally add `OPENAI_MODEL` (default: `gpt-4.1-mini`).
4. Save and redeploy.

Keep the key only in hosting environment variables. Never share it or commit it to GitHub. API usage may incur charges; set a usage limit with the provider.

## Privacy and limitations
- No account or cloud sync is included.
- Transactions and goals are saved in the browser's local storage on that device/browser.
- Clearing browser data or using another device/browser can remove or hide the saved demo data.
- Do not enter bank credentials, card details, OTPs, account numbers or other sensitive information.
- This is an educational budgeting tool, not a bank, payment app or professional financial adviser.
