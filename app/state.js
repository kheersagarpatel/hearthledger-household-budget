const STORAGE_KEY = "hearthledger_v1";

export const DEFAULT_DATA = {
  envelopes: [
    { id: "housing", name: "Housing & Rent", group: "Needs", limit: 2250 },
    { id: "groceries", name: "Groceries & Pantry", group: "Needs", limit: 780 },
    { id: "utilities", name: "Utilities & Internet", group: "Needs", limit: 340 },
    { id: "childcare", name: "Childcare & School", group: "Needs", limit: 650 },
    { id: "transport", name: "Transport & Fuel", group: "Needs", limit: 380 },
    { id: "dining", name: "Dining & Takeout", group: "Wants", limit: 360 },
    { id: "family", name: "Family & Weekend", group: "Wants", limit: 280 },
    { id: "health", name: "Health & Pharmacy", group: "Needs", limit: 220 }
  ],
  transactions: [
    { id: "t1", date: "2026-11-01", desc: "Primary Salary (Maya)", category: "Income", type: "income", amount: 4450 },
    { id: "t2", date: "2026-11-01", desc: "Oakwood Apartments Rent", category: "housing", type: "expense", amount: 2250 },
    { id: "t3", date: "2026-11-03", desc: "Maple Street Market", category: "groceries", type: "expense", amount: 184.60 },
    { id: "t4", date: "2026-11-05", desc: "City Electric & Gas", category: "utilities", type: "expense", amount: 162.40 },
    { id: "t5", date: "2026-11-07", desc: "Little Oaks Aftercare", category: "childcare", type: "expense", amount: 650 },
    { id: "t6", date: "2026-11-10", desc: "Metro Fiber Internet", category: "utilities", type: "expense", amount: 79.00 },
    { id: "t7", date: "2026-11-12", desc: "Shell Station Fuel", category: "transport", type: "expense", amount: 64.20 },
    { id: "t8", date: "2026-11-14", desc: "Greenleaf Co-op Groceries", category: "groceries", type: "expense", amount: 212.15 },
    { id: "t9", date: "2026-11-15", desc: "Design Consulting (Sam)", category: "Income", type: "income", amount: 3000 },
    { id: "t10", date: "2026-11-16", desc: "Nonna's Trattoria", category: "dining", type: "expense", amount: 96.50 },
    { id: "t11", date: "2026-11-18", desc: "Corner Pharmacy", category: "health", type: "expense", amount: 48.90 },
    { id: "t12", date: "2026-11-20", desc: "Science Museum Tickets", category: "family", type: "expense", amount: 74.00 },
    { id: "t13", date: "2026-11-22", desc: "Maple Street Market", category: "groceries", type: "expense", amount: 196.80 },
    { id: "t14", date: "2026-11-24", desc: "Transit Pass & Fuel", category: "transport", type: "expense", amount: 118.00 },
    { id: "t15", date: "2026-11-25", desc: "Bistro & Coffee", category: "dining", type: "expense", amount: 68.40 }
  ],
  bills: [
    { id: "b1", name: "Oakwood Apartments Rent", due: "Nov 1", category: "housing", amount: 2250, autopay: true, paid: true },
    { id: "b2", name: "City Electric & Gas", due: "Nov 5", category: "utilities", amount: 162.40, autopay: true, paid: true },
    { id: "b3", name: "Metro Fiber Internet", due: "Nov 10", category: "utilities", amount: 79.00, autopay: true, paid: true },
    { id: "b4", name: "Water & Trash Service", due: "Nov 28", category: "utilities", amount: 88.50, autopay: false, paid: false },
    { id: "b5", name: "Auto Insurance (2 Cars)", due: "Nov 30", category: "transport", amount: 174.00, autopay: true, paid: false }
  ],
  goals: [
    { id: "g1", name: "6-Month Emergency Fund", target: 24000, saved: 18400, monthly: 600, targetDate: "Aug 2027" },
    { id: "g2", name: "Family Summer Lake Trip", target: 3600, saved: 2350, monthly: 300, targetDate: "Jun 2027" },
    { id: "g3", name: "Home Maintenance Reserve", target: 5000, saved: 3100, monthly: 200, targetDate: "Sep 2027" }
  ],
  history: [
    { month: "Jun", income: 7100, spent: 5280 },
    { month: "Jul", income: 7250, spent: 5640 },
    { month: "Aug", income: 7100, spent: 5190 },
    { month: "Sep", income: 7450, spent: 5420 },
    { month: "Oct", income: 7450, spent: 5310 }
  ]
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetState() {
  const fresh = structuredClone(DEFAULT_DATA);
  saveState(fresh);
  return fresh;
}

export function fmtMoney(n) {
  const abs = Math.abs(n);
  const str = abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? `-$${str}` : `$${str}`;
}

export function computeSummary(state) {
  const income = state.transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const spent = state.transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const remaining = income - spent;
  const savingsRate = income > 0 ? Math.max(0, (remaining / income) * 100) : 0;

  const spentByCat = {};
  for (const t of state.transactions) {
    if (t.type === "expense") {
      spentByCat[t.category] = (spentByCat[t.category] || 0) + t.amount;
    }
  }

  let needsSpent = 0;
  let wantsSpent = 0;
  for (const env of state.envelopes) {
    const s = spentByCat[env.id] || 0;
    if (env.group === "Needs") needsSpent += s;
    else wantsSpent += s;
  }

  const totalBudgeted = state.envelopes.reduce((s, e) => s + e.limit, 0);
  const unpaidBills = state.bills.filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0);

  return {
    income,
    spent,
    remaining,
    savingsRate,
    spentByCat,
    needsSpent,
    wantsSpent,
    totalBudgeted,
    unpaidBills
  };
}

export function exportTransactionsCsv(state) {
  const rows = [["Date", "Description", "Category", "Type", "Amount"]];
  for (const t of state.transactions) {
    rows.push([t.date, `"${t.desc.replace(/"/g, '""')}"`, t.category, t.type, t.amount.toFixed(2)]);
  }
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "hearthledger-nov-2026.csv";
  a.click();
  URL.revokeObjectURL(url);
}
