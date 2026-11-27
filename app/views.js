import { computeSummary, fmtMoney } from "/state.js";
import { renderAllocationRing, renderCashflowBars } from "/charts.js";

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function envelopeOptions(envelopes, selected = "") {
  return envelopes
    .map((e) => `<option value="${esc(e.id)}" ${e.id === selected ? "selected" : ""}>${esc(e.name)}</option>`)
    .join("");
}

export function renderQuickAddCard(state, open) {
  if (!open) return "";
  return `
    <section class="card" aria-label="Log transaction">
      <div class="card-head">
        <h2 class="card-title">Log Household Transaction</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-action="close-quick-add">Close</button>
      </div>
      <form id="tx-form" class="form-row">
        <label>Date <input type="date" name="date" value="2026-11-27" required></label>
        <label>Description <input type="text" name="desc" placeholder="e.g. Trader Joe's" required></label>
        <label>Type
          <select name="type">
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>
        <label>Category
          <select name="category">
            ${envelopeOptions(state.envelopes)}
            <option value="Income">Income</option>
          </select>
        </label>
        <label>Amount ($) <input type="number" name="amount" step="0.01" min="0.01" placeholder="45.00" required></label>
        <button type="submit" class="btn btn-primary">Add Entry</button>
      </form>
    </section>
  `;
}

export function renderOverview(state) {
  const s = computeSummary(state);
  const safeToSpend = s.remaining - s.unpaidBills;
  const topEnvelopes = state.envelopes.slice(0, 4);
  const recentTx = [...state.transactions].slice(-5).reverse();

  const envRows = topEnvelopes
    .map((env) => {
      const spent = s.spentByCat[env.id] || 0;
      const pct = Math.min(100, Math.round((spent / Math.max(1, env.limit)) * 100));
      const cls = pct > 95 ? "bad" : pct > 80 ? "warn" : "";
      return `
        <div style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;font-size:13px;">
            <span>${esc(env.name)}</span>
            <span class="num"><strong>${fmtMoney(spent)}</strong> / ${fmtMoney(env.limit)}</span>
          </div>
          <div class="progress-track"><div class="progress-fill ${cls}" style="width:${pct}%"></div></div>
        </div>
      `;
    })
    .join("");

  const txRows = recentTx
    .map((t) => {
      const sign = t.type === "income" ? "+" : "-";
      const cls = t.type === "income" ? "good" : "";
      return `
        <tr>
          <td>${esc(t.date)}</td>
          <td>${esc(t.desc)}</td>
          <td class="text-right num ${cls}">${sign}${fmtMoney(t.amount)}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <section class="grid-4" aria-label="Monthly summary">
      <div class="card">
        <div class="kpi-label">Monthly Income</div>
        <div class="kpi-value num">${fmtMoney(s.income)}</div>
        <div class="kpi-note">2 household earners</div>
      </div>
      <div class="card">
        <div class="kpi-label">Spent So Far</div>
        <div class="kpi-value num">${fmtMoney(s.spent)}</div>
        <div class="kpi-note">of ${fmtMoney(s.totalBudgeted)} budgeted</div>
      </div>
      <div class="card">
        <div class="kpi-label">Safe to Spend</div>
        <div class="kpi-value num ${safeToSpend >= 0 ? "good" : "bad"}">${fmtMoney(safeToSpend)}</div>
        <div class="kpi-note">After ${fmtMoney(s.unpaidBills)} unpaid bills</div>
      </div>
      <div class="card">
        <div class="kpi-label">Savings Rate</div>
        <div class="kpi-value num good">${s.savingsRate.toFixed(1)}%</div>
        <div class="kpi-note">Target: 20.0%</div>
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">50 / 30 / 20 Allocation</h2>
          <span class="badge badge-good">On Track</span>
        </div>
        ${renderAllocationRing(s.needsSpent, s.wantsSpent, s.remaining)}
      </div>
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">6-Month Cashflow</h2>
          <span class="badge">Jun – Nov 2026</span>
        </div>
        ${renderCashflowBars(state.history, s.income, s.spent)}
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Key Envelopes</h2>
          <a href="#envelopes" class="btn btn-ghost btn-sm">View all</a>
        </div>
        ${envRows}
      </div>
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Recent Activity</h2>
          <a href="#transactions" class="btn btn-ghost btn-sm">Full ledger</a>
        </div>
        <table>
          <thead><tr><th>Date</th><th>Description</th><th class="text-right">Amount</th></tr></thead>
          <tbody>${txRows}</tbody>
        </table>
      </div>
    </section>
  `;
}

export function renderEnvelopes(state) {
  const s = computeSummary(state);
  const cards = state.envelopes
    .map((env) => {
      const spent = s.spentByCat[env.id] || 0;
      const left = env.limit - spent;
      const pct = Math.min(100, Math.round((spent / Math.max(1, env.limit)) * 100));
      const cls = left < 0 ? "bad" : pct > 80 ? "warn" : "";
      return `
        <div class="card">
          <div class="card-head">
            <div>
              <h3 class="card-title">${esc(env.name)}</h3>
              <span class="badge">${esc(env.group)}</span>
            </div>
            <span class="num ${left < 0 ? "bad" : "good"}" style="font-weight:700;">
              ${left >= 0 ? `${fmtMoney(left)} left` : `${fmtMoney(Math.abs(left))} over`}
            </span>
          </div>
          <div class="progress-track"><div class="progress-fill ${cls}" style="width:${pct}%"></div></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;color:var(--muted);">
            <span class="num">Spent: ${fmtMoney(spent)} (${pct}%)</span>
            <label style="flex-direction:row;align-items:center;gap:6px;">
              Limit $
              <input type="number" min="10" step="10" value="${env.limit}" data-action="edit-limit" data-id="${esc(env.id)}" style="width:84px;padding:4px 6px;">
            </label>
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <section class="card">
      <div class="card-head">
        <h2 class="card-title">Add Budget Envelope</h2>
        <span class="num" style="font-size:13px;color:var(--muted);">Total Budgeted: <strong>${fmtMoney(s.totalBudgeted)}</strong></span>
      </div>
      <form id="env-form" class="form-row">
        <label>Envelope Name <input type="text" name="name" placeholder="e.g. Pets & Vet" required></label>
        <label>Group
          <select name="group">
            <option value="Needs">Needs</option>
            <option value="Wants">Wants</option>
          </select>
        </label>
        <label>Monthly Limit ($) <input type="number" name="limit" min="10" step="10" placeholder="150" required></label>
        <button type="submit" class="btn btn-primary">+ Add Envelope</button>
      </form>
    </section>
    <section class="grid-2">${cards}</section>
  `;
}

export function renderTransactions(state, filters) {
  const q = (filters.query || "").toLowerCase();
  const cat = filters.category || "all";
  const type = filters.type || "all";

  const filtered = [...state.transactions]
    .reverse()
    .filter((t) => {
      if (type !== "all" && t.type !== type) return false;
      if (cat !== "all" && t.category !== cat) return false;
      if (q && !t.desc.toLowerCase().includes(q)) return false;
      return true;
    });

  const envMap = Object.fromEntries(state.envelopes.map((e) => [e.id, e.name]));

  const rows = filtered
    .map((t) => {
      const sign = t.type === "income" ? "+" : "-";
      const cls = t.type === "income" ? "good" : "";
      const catName = t.category === "Income" ? "Income" : envMap[t.category] || t.category;
      return `
        <tr>
          <td>${esc(t.date)}</td>
          <td>${esc(t.desc)}</td>
          <td><span class="badge">${esc(catName)}</span></td>
          <td class="text-right num ${cls}"><strong>${sign}${fmtMoney(t.amount)}</strong></td>
          <td class="text-right">
            <button type="button" class="btn btn-ghost btn-sm" data-action="delete-tx" data-id="${esc(t.id)}" aria-label="Delete ${esc(t.desc)}">Remove</button>
          </td>
        </tr>
      `;
    })
    .join("");

  return `
    <section class="card">
      <div class="form-row">
        <label>Search
          <input type="search" id="tx-search" value="${esc(filters.query || "")}" placeholder="Filter by merchant or note...">
        </label>
        <label>Type
          <select id="tx-type-filter">
            <option value="all" ${type === "all" ? "selected" : ""}>All Types</option>
            <option value="expense" ${type === "expense" ? "selected" : ""}>Expenses</option>
            <option value="income" ${type === "income" ? "selected" : ""}>Income</option>
          </select>
        </label>
        <label>Category
          <select id="tx-cat-filter">
            <option value="all" ${cat === "all" ? "selected" : ""}>All Categories</option>
            ${envelopeOptions(state.envelopes, cat)}
            <option value="Income" ${cat === "Income" ? "selected" : ""}>Income</option>
          </select>
        </label>
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <h2 class="card-title">Ledger (${filtered.length} entries)</h2>
        <button type="button" class="btn btn-secondary btn-sm" data-action="export-csv">Export CSV</button>
      </div>
      <table>
        <thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="text-right">Amount</th><th class="text-right">Action</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="5" style="text-align:center;color:var(--muted);">No matching transactions.</td></tr>`}</tbody>
      </table>
    </section>
  `;
}

export function renderBills(state) {
  const total = state.bills.reduce((s, b) => s + b.amount, 0);
  const unpaid = state.bills.filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0);

  const rows = state.bills
    .map((b) => `
      <tr>
        <td>${esc(b.due)}</td>
        <td><strong>${esc(b.name)}</strong></td>
        <td>${b.autopay ? `<span class="badge badge-good">Auto-Pay</span>` : `<span class="badge">Manual</span>`}</td>
        <td>${b.paid ? `<span class="badge badge-good">Paid</span>` : `<span class="badge badge-warn">Due</span>`}</td>
        <td class="text-right num"><strong>${fmtMoney(b.amount)}</strong></td>
        <td class="text-right">
          <button type="button" class="btn ${b.paid ? "btn-ghost" : "btn-primary"} btn-sm" data-action="toggle-bill" data-id="${esc(b.id)}">
            ${b.paid ? "Mark Unpaid" : "Mark Paid"}
          </button>
        </td>
      </tr>
    `)
    .join("");

  return `
    <section class="grid-2">
      <div class="card">
        <div class="kpi-label">Total Monthly Bills</div>
        <div class="kpi-value num">${fmtMoney(total)}</div>
        <div class="kpi-note">${state.bills.length} recurring household bills</div>
      </div>
      <div class="card">
        <div class="kpi-label">Remaining Due This Month</div>
        <div class="kpi-value num ${unpaid > 0 ? "warn" : "good"}">${fmtMoney(unpaid)}</div>
        <div class="kpi-note">${state.bills.filter((b) => !b.paid).length} bills awaiting payment</div>
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <h2 class="card-title">Recurring Bills Checklist</h2>
      </div>
      <table>
        <thead><tr><th>Due</th><th>Bill</th><th>Method</th><th>Status</th><th class="text-right">Amount</th><th class="text-right">Action</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;
}

export function renderGoals(state) {
  const cards = state.goals
    .map((g) => {
      const pct = Math.min(100, Math.round((g.saved / Math.max(1, g.target)) * 100));
      return `
        <div class="card">
          <div class="card-head">
            <div>
              <h3 class="card-title">${esc(g.name)}</h3>
              <span class="badge">Target: ${esc(g.targetDate)}</span>
            </div>
            <span class="num good" style="font-weight:700;">${pct}%</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:13px;">
            <span class="num"><strong>${fmtMoney(g.saved)}</strong> of ${fmtMoney(g.target)}</span>
            <button type="button" class="btn btn-secondary btn-sm" data-action="contribute-goal" data-id="${esc(g.id)}">
              + Add ${fmtMoney(g.monthly)}
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  return `<section class="grid-2">${cards}</section>`;
}
