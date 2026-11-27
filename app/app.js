import { loadState, saveState, resetState, exportTransactionsCsv, fmtMoney } from "/state.js";
import {
  renderQuickAddCard,
  renderOverview,
  renderEnvelopes,
  renderTransactions,
  renderBills,
  renderGoals
} from "/views.js";

const ROUTES = {
  overview: {
    title: "Household Overview",
    subtitle: "Monthly cashflow, 50/30/20 allocation, and safe-to-spend balance"
  },
  envelopes: {
    title: "Budget Envelopes",
    subtitle: "Adjust category limits and track spending against your monthly plan"
  },
  transactions: {
    title: "Transactions Ledger",
    subtitle: "Search, filter, log, and export every household inflow and expense"
  },
  bills: {
    title: "Bills & Recurring",
    subtitle: "Stay ahead of upcoming due dates and auto-pay commitments"
  },
  goals: {
    title: "Savings Goals",
    subtitle: "Track emergency reserves, family trips, and home maintenance funds"
  }
};

let state = loadState();
let quickAddOpen = false;
const filters = { query: "", category: "all", type: "all" };

const contentEl = document.getElementById("app-content");
const titleEl = document.getElementById("page-title");
const subtitleEl = document.getElementById("page-subtitle");
const toastEl = document.getElementById("toast");

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

function getRoute() {
  const hash = location.hash.replace("#", "").trim();
  return ROUTES[hash] ? hash : "overview";
}

function render() {
  const route = getRoute();
  titleEl.textContent = ROUTES[route].title;
  subtitleEl.textContent = ROUTES[route].subtitle;

  for (const link of document.querySelectorAll(".nav-link")) {
    link.classList.toggle("active", link.dataset.route === route);
  }

  let body = renderQuickAddCard(state, quickAddOpen);
  if (route === "overview") body += renderOverview(state);
  else if (route === "envelopes") body += renderEnvelopes(state);
  else if (route === "transactions") body += renderTransactions(state, filters);
  else if (route === "bills") body += renderBills(state);
  else if (route === "goals") body += renderGoals(state);

  contentEl.innerHTML = body;
}

window.addEventListener("hashchange", render);

document.getElementById("quick-add-toggle").addEventListener("click", () => {
  quickAddOpen = !quickAddOpen;
  render();
});

document.getElementById("export-csv-btn").addEventListener("click", () => {
  exportTransactionsCsv(state);
  showToast("Exported hearthledger-nov-2026.csv");
});

document.getElementById("reset-demo-btn").addEventListener("click", () => {
  state = resetState();
  render();
  showToast("Demo household data restored");
});

contentEl.addEventListener("submit", (e) => {
  if (e.target.id === "tx-form") {
    e.preventDefault();
    const fd = new FormData(e.target);
    const amount = parseFloat(fd.get("amount"));
    if (!Number.isFinite(amount) || amount <= 0) return;
    state.transactions.push({
      id: "t" + Date.now(),
      date: fd.get("date"),
      desc: String(fd.get("desc")).trim(),
      type: fd.get("type"),
      category: fd.get("type") === "income" ? "Income" : fd.get("category"),
      amount
    });
    saveState(state);
    quickAddOpen = false;
    render();
    showToast(`Logged ${fmtMoney(amount)}`);
  } else if (e.target.id === "env-form") {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = String(fd.get("name")).trim();
    const limit = parseFloat(fd.get("limit"));
    if (!name || !Number.isFinite(limit) || limit <= 0) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-3);
    state.envelopes.push({ id, name, group: fd.get("group"), limit });
    saveState(state);
    render();
    showToast(`Added envelope "${name}"`);
  }
});

contentEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const { action, id } = btn.dataset;

  if (action === "close-quick-add") {
    quickAddOpen = false;
    render();
  } else if (action === "export-csv") {
    exportTransactionsCsv(state);
    showToast("Exported hearthledger-nov-2026.csv");
  } else if (action === "delete-tx") {
    state.transactions = state.transactions.filter((t) => t.id !== id);
    saveState(state);
    render();
    showToast("Transaction removed");
  } else if (action === "toggle-bill") {
    const bill = state.bills.find((b) => b.id === id);
    if (bill) {
      bill.paid = !bill.paid;
      if (bill.paid) {
        state.transactions.push({
          id: "tb-" + Date.now(),
          date: "2026-11-27",
          desc: bill.name,
          category: bill.category,
          type: "expense",
          amount: bill.amount
        });
      }
      saveState(state);
      render();
      showToast(bill.paid ? `Marked "${bill.name}" paid` : `Marked "${bill.name}" unpaid`);
    }
  } else if (action === "contribute-goal") {
    const goal = state.goals.find((g) => g.id === id);
    if (goal) {
      goal.saved = Math.min(goal.target, goal.saved + goal.monthly);
      saveState(state);
      render();
      showToast(`Added ${fmtMoney(goal.monthly)} to ${goal.name}`);
    }
  }
});

contentEl.addEventListener("change", (e) => {
  if (e.target.dataset.action === "edit-limit") {
    const env = state.envelopes.find((x) => x.id === e.target.dataset.id);
    const val = parseFloat(e.target.value);
    if (env && Number.isFinite(val) && val >= 10) {
      env.limit = val;
      saveState(state);
      render();
      showToast(`Updated ${env.name} limit to ${fmtMoney(val)}`);
    }
  } else if (e.target.id === "tx-type-filter") {
    filters.type = e.target.value;
    render();
  } else if (e.target.id === "tx-cat-filter") {
    filters.category = e.target.value;
    render();
  }
});

contentEl.addEventListener("input", (e) => {
  if (e.target.id === "tx-search") {
    filters.query = e.target.value;
    render();
  }
});

render();
