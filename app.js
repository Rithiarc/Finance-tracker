"use strict";

const STORAGE_KEY = "personalFinanceTracker.transactions.v1";
const CURRENCY = "USD";
const form = document.querySelector("#transaction-form");
const list = document.querySelector("#transaction-list");
const notice = document.querySelector("#storage-notice");
let transactions = loadTransactions();

const money = new Intl.NumberFormat(undefined, { style: "currency", currency: CURRENCY });
const dateFormatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });

function showNotice(message) {
  notice.textContent = message;
  notice.hidden = !message;
}

function loadTransactions() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Saved data is not a list.");
    return parsed.filter((item) => item && typeof item.id === "string" &&
      (item.type === "income" || item.type === "expense") && Number.isFinite(item.amount) &&
      item.amount > 0 && typeof item.category === "string" && typeof item.description === "string" &&
      typeof item.date === "string" && !Number.isNaN(Date.parse(item.date)));
  } catch (error) {
    showNotice("Saved transactions could not be read. You can still use the tracker, but browser storage may be unavailable.");
    return [];
  }
}

function saveTransactions() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    showNotice("");
    return true;
  } catch (error) {
    showNotice("Your change is visible for this session, but it could not be saved in this browser.");
    return false;
  }
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;
}

function renderSummary() {
  const income = transactions.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const expenses = transactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  document.querySelector("#total-income").textContent = money.format(income);
  document.querySelector("#total-expenses").textContent = money.format(expenses);
  document.querySelector("#balance").textContent = money.format(income - expenses);
}

function renderHistory() {
  list.replaceChildren();
  const count = transactions.length;
  document.querySelector("#transaction-count").textContent = `${count} ${count === 1 ? "transaction" : "transactions"}`;
  if (count === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.innerHTML = '<span class="empty-state-icon" aria-hidden="true">◇</span><strong>No transactions yet</strong><p>Add your first income or expense to see it here.</p>';
    list.append(empty);
    return;
  }

  [...transactions].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).forEach((transaction) => {
    const row = document.createElement("li");
    row.className = `transaction-row ${transaction.type}`;
    const main = document.createElement("div");
    main.className = "transaction-main";
    const icon = document.createElement("span");
    icon.className = "transaction-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = transaction.type === "income" ? "↗" : "↘";
    const copy = document.createElement("span");
    copy.className = "transaction-copy";
    const description = document.createElement("span");
    description.className = "transaction-description";
    description.textContent = transaction.description;
    const category = document.createElement("span");
    category.className = "transaction-category";
    category.textContent = transaction.category;
    copy.append(description, category);
    main.append(icon, copy);

    const date = document.createElement("time");
    date.className = "transaction-date";
    date.dateTime = transaction.date;
    date.textContent = dateFormatter.format(new Date(transaction.date));
    const amount = document.createElement("span");
    amount.className = "transaction-amount";
    amount.textContent = `${transaction.type === "income" ? "+" : "−"}${money.format(transaction.amount)}`;
    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Delete ${transaction.description}`);
    remove.addEventListener("click", () => deleteTransaction(transaction.id));
    row.append(main, date, amount, remove);
    list.append(row);
  });
}

function renderChart() {
  const chart = document.querySelector("#monthly-chart");
  chart.replaceChildren();
  const now = new Date();
  const months = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    months.push({ key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, label: new Intl.DateTimeFormat(undefined, { month: "short" }).format(date), total: 0 });
  }
  const totals = new Map(months.map((month) => [month.key, month]));
  transactions.filter((item) => item.type === "expense").forEach((item) => {
    const date = new Date(item.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    if (totals.has(key)) totals.get(key).total += item.amount;
  });
  const max = Math.max(...months.map((month) => month.total));
  months.forEach((month) => {
    const column = document.createElement("div");
    column.className = "chart-column";
    const value = document.createElement("span");
    value.className = "bar-value";
    value.textContent = month.total > 0 ? money.format(month.total) : "";
    const track = document.createElement("div");
    track.className = "bar-track";
    track.setAttribute("aria-hidden", "true");
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.height = `${month.total === 0 ? 0 : Math.max(5, (month.total / max) * 100)}%`;
    track.append(fill);
    const label = document.createElement("span");
    label.className = "bar-month";
    label.textContent = month.label;
    column.title = `${month.label}: ${money.format(month.total)} in expenses`;
    column.append(value, track, label);
    chart.append(column);
  });
  chart.setAttribute("aria-label", `Monthly expenses for the last six months: ${months.map((month) => `${month.label} ${money.format(month.total)}`).join(", ")}`);
}

function render() {
  renderSummary();
  renderHistory();
  renderChart();
}

function setError(field, message) {
  document.querySelector(`#${field}-error`).textContent = message;
  document.querySelector(`#${field}`).setAttribute("aria-invalid", message ? "true" : "false");
}

function validateForm(amount, category, description) {
  let valid = true;
  if (!Number.isFinite(amount) || amount <= 0) { setError("amount", "Enter an amount greater than zero."); valid = false; }
  else setError("amount", "");
  if (!category) { setError("category", "Choose a category."); valid = false; }
  else setError("category", "");
  if (!description.trim()) { setError("description", "Enter a description."); valid = false; }
  else setError("description", "");
  return valid;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const amountText = String(data.get("amount") ?? "").trim();
  const amount = amountText === "" ? Number.NaN : Number(amountText);
  const category = String(data.get("category") ?? "").trim();
  const description = String(data.get("description") ?? "").trim();
  if (!validateForm(amount, category, description)) return;
  transactions.push({ id: createId(), type: String(data.get("type")), amount, category, description, date: new Date().toISOString() });
  saveTransactions();
  render();
  form.reset();
  setError("amount", ""); setError("category", ""); setError("description", "");
  document.querySelector("#amount").focus();
});

function deleteTransaction(id) {
  const transaction = transactions.find((item) => item.id === id);
  if (!transaction || !window.confirm(`Delete “${transaction.description}”?`)) return;
  transactions = transactions.filter((item) => item.id !== id);
  saveTransactions();
  render();
}

render();
