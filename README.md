
# Personal Finance Tracker

A responsive, browser based tool for tracking income and expenses. It uses only HTML, CSS, and vanilla JavaScript. Transactions are saved in the browser with LocalStorage.

## Run locally

Open `index.html` in a modern browser. No install or build step is needed. For more consistent LocalStorage behavior, serve this folder with any simple static file server and open its local address.

## Features

- Add income and expenses with a positive amount, category, and description.
- Review income, expenses, remaining balance, and transaction history.
- Confirm before deleting a transaction.
- Persist transactions with LocalStorage and handle storage failures gracefully.
- View expenses grouped by month for the last six months.
- Responsive layout for desktop and mobile screens.

## Files

- `index.html` provides the page structure and form.
- `styles.css` provides responsive visual styling.
- `app.js` validates input, calculates summaries, updates history and chart, and saves data.
