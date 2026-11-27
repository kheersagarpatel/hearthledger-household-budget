import { fmtMoney } from "/state.js";

export function renderAllocationRing(needs, wants, saved) {
  const total = Math.max(1, needs + wants + Math.max(0, saved));
  const r = 46;
  const c = 2 * Math.PI * r;
  const pNeeds = (needs / total) * c;
  const pWants = (wants / total) * c;
  const pSaved = (Math.max(0, saved) / total) * c;

  return `
    <div class="chart-wrap">
      <svg width="124" height="124" viewBox="0 0 124 124" role="img" aria-label="Monthly allocation ring">
        <circle cx="62" cy="62" r="${r}" fill="none" stroke="#f4f0e8" stroke-width="14"/>
        <circle cx="62" cy="62" r="${r}" fill="none" stroke="#182622" stroke-width="14"
          stroke-dasharray="${pNeeds} ${c}" transform="rotate(-90 62 62)"/>
        <circle cx="62" cy="62" r="${r}" fill="none" stroke="#c85a32" stroke-width="14"
          stroke-dasharray="${pWants} ${c}" stroke-dashoffset="${-pNeeds}" transform="rotate(-90 62 62)"/>
        <circle cx="62" cy="62" r="${r}" fill="none" stroke="#1f7a5a" stroke-width="14"
          stroke-dasharray="${pSaved} ${c}" stroke-dashoffset="${-(pNeeds + pWants)}" transform="rotate(-90 62 62)"/>
        <text x="62" y="59" text-anchor="middle" font-size="13" font-weight="700" fill="#182622">${Math.round((Math.max(0, saved) / total) * 100)}%</text>
        <text x="62" y="74" text-anchor="middle" font-size="10" fill="#52635d">Saved</text>
      </svg>
      <div class="legend">
        <div class="legend-item"><span><i class="dot" style="background:#182622"></i>Needs</span><strong class="num">${fmtMoney(needs)}</strong></div>
        <div class="legend-item"><span><i class="dot" style="background:#c85a32"></i>Wants</span><strong class="num">${fmtMoney(wants)}</strong></div>
        <div class="legend-item"><span><i class="dot" style="background:#1f7a5a"></i>Remaining / Saved</span><strong class="num">${fmtMoney(Math.max(0, saved))}</strong></div>
      </div>
    </div>
  `;
}

export function renderCashflowBars(history, currentIncome, currentSpent) {
  const series = [...history, { month: "Nov", income: currentIncome, spent: currentSpent }];
  const maxVal = Math.max(...series.flatMap((d) => [d.income, d.spent]), 1000);
  const w = 360;
  const h = 150;
  const barW = 16;
  const step = w / series.length;

  const bars = series
    .map((d, i) => {
      const x = i * step + 12;
      const ih = Math.round((d.income / maxVal) * (h - 32));
      const sh = Math.round((d.spent / maxVal) * (h - 32));
      return `
        <rect x="${x}" y="${h - 20 - ih}" width="${barW}" height="${ih}" rx="3" fill="#1f7a5a" opacity="0.85"/>
        <rect x="${x + barW + 3}" y="${h - 20 - sh}" width="${barW}" height="${sh}" rx="3" fill="#c85a32" opacity="0.9"/>
        <text x="${x + barW + 1}" y="${h - 4}" text-anchor="middle" font-size="10" fill="#52635d">${d.month}</text>
      `;
    })
    .join("");

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="150" role="img" aria-label="6-month income versus spending">
      <line x1="0" y1="${h - 20}" x2="${w}" y2="${h - 20}" stroke="#e4dfd5" stroke-width="1"/>
      ${bars}
    </svg>
    <div style="display:flex;gap:16px;font-size:12px;color:#52635d;margin-top:4px;">
      <span><i class="dot" style="background:#1f7a5a"></i>Income</span>
      <span><i class="dot" style="background:#c85a32"></i>Spending</span>
    </div>
  `;
}
