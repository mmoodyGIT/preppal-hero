// Metrics: KPI tiles computed from local events. Charts, sample data, and CSV export arrive in Phase 6.
import { mountShell, $ } from "../ui.js";
import { events } from "../metrics.js";

mountShell("metrics");

const ev = events();
const count = (name, pred = () => true) => ev.filter((e) => e.name === name && pred(e.props || {})).length;
const rate = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "—");

const kpis = [
  ["Game completion rate", rate(count("quiz_completed"), count("game_started")), "quiz_completed ÷ game_started"],
  ["Reward unlock rate", rate(count("quiz_completed", (p) => p.score >= 500), count("quiz_completed")), "runs ≥ 500 ÷ quiz_completed"],
  ["NFT redemption rate", rate(count("code_redeemed"), count("discount_earned")), "code_redeemed ÷ discount_earned"],
  ["Prep task completion", rate(count("order_confirmed", (p) => p.source === "prep"), count("prep_task_started")), "Prep orders ÷ prep_task_started"],
  ["Real-world conversion", rate(count("order_confirmed", (p) => p.discounted), count("discount_earned")), "discounted orders ÷ Hero Passes issued"],
  ["Orders placed", String(count("order_confirmed")), "order_confirmed events"],
];

$('[data-slot="kpis"]').innerHTML = kpis
  .map(([label, value, formula]) => `<div class="card kpi"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-formula">${formula}</div></div>`)
  .join("");
$('[data-slot="event-count"]').textContent = `${ev.length} events tracked on this device.`;
