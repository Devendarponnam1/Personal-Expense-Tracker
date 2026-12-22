# MyBudget — Personal Expense Tracker

MyBudget is a real-time personal finance web app built with Flask. Create an account, record and organize expenses, set a monthly budget, and see your spending update across the dashboard. The interface is responsive and uses Indian rupees (INR).

## Screenshots

These examples use synthetic data.

### Create an account

![MyBudget sign-up screen](docs/screenshots/signup-example.png)

### Spending dashboard

![MyBudget dashboard with sample expenses, budget, charts, and AI assistant](docs/screenshots/dashboard-example.png)

## Features

- **Private accounts:** Register and sign in with securely hashed passwords; expense and budget data is scoped to the signed-in user.
- **Expense management:** Add, edit, delete, search, and export transactions as CSV.
- **Budget tracking:** Set a monthly budget and see remaining funds alongside spending totals.
- **Reports:** View spending for today, this month, or this year, including category totals and a seven-day chart.
- **Live dashboard:** Refreshes every five seconds so new transactions appear without reloading the page.
- **AI spending assistant:** Optional OpenAI integration for questions about your current-month spending. The app sends your question and recent transaction summary only after you submit a question.
- **Persistent storage:** SQLite for local development; PostgreSQL for deployment.
