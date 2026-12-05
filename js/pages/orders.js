// My Orders: streak summary, 14-day calendar, order history.
import { CONFIG } from "../config.js";
import { mountShell, hydrate, esc, money, fmtDate, fmtDateTime, sim, $ } from "../ui.js";
import { getState, onState, streakDays, streakComplete as isUnlocked } from "../state.js";
import { orderItems } from "../box.js";
import { icon } from "../icons.js";
import { skipButtonHTML } from "../unlock.js";

mountShell("orders");
const slot = (n) => $(`[data-slot="${n}"]`);

const SOURCE_LABEL = { seed: "Pre-filled demo", menu: "Menu", prep: "Ordered with Prep", skip: "Demo skip" };

function render() {
  const s = getState();
  const need = CONFIG.streak.daysToUnlock;
  const days = streakDays(s);
  const unlocked = isUnlocked(s);

  slot("streak-big").innerHTML = `${days}<small>/${need} days</small>`;
  slot("streak-text").innerHTML = unlocked
    ? `<strong>Streak complete.</strong> PrepPal Hero is unlocked. Keep ordering to keep earning.`
    : `<strong>${need - days} more ${need - days === 1 ? "order" : "orders"}</strong> to unlock PrepPal Hero.`;
  const bar = slot("streak-bar");
  bar.style.setProperty("--pct", `${Math.round((days / need) * 100)}%`);
  bar.setAttribute("aria-valuenow", days);
  slot("streak-actions").innerHTML = `
    <a class="btn btn-primary" href="${unlocked ? "play.html" : "menu.html#build"}">${unlocked ? `${icon("gamepad")} Play PrepPal Hero` : `Place a sample order ${icon("arrowRight")}`}</a>
    ${skipButtonHTML(unlocked ? "⏩ Skip to Day 14 (done)" : "⏩ Skip to Day 14 (Demo)")}`;

  // Calendar: one slot per streak day
  const cells = [];
  for (let i = 0; i < need; i++) {
    const o = s.orders[i];
    if (o) {
      cells.push(`<li class="cal-day done ${o.source === "seed" || o.source === "skip" ? "seed" : ""}" aria-label="Day ${i + 1}: order ${o.id} on ${fmtDate(o.createdAt)}">
        ${icon("check")}<b>${i + 1}</b><span class="cal-date">${fmtDate(o.createdAt)}</span></li>`);
    } else {
      const next = i === s.orders.length;
      cells.push(`<li class="cal-day ${next ? "next" : ""}" aria-label="Day ${i + 1}: ${next ? "next order" : "not yet"}"><b>${i + 1}</b><span class="cal-date">${next ? "Next" : ""}</span></li>`);
    }
  }
  slot("calendar").innerHTML = cells.join("");

  // History, newest first
  const orders = [...s.orders].reverse();
  slot("orders").innerHTML = orders.length
    ? orders.map((o) => {
        const items = orderItems(o);
        const meals = items.reduce((n, i) => n + i.qty, 0);
        const extras = [
          ...Object.entries(o.shakes || {}).filter(([, n]) => n > 0).map(([f, n]) => `${n} ${f.toLowerCase()} shake${n > 1 ? "s" : ""}`),
          o.guac ? `${o.guac} guac` : "",
          o.sauce ? `${o.sauce} sauce` : "",
        ].filter(Boolean);
        return `<article class="card order-card">
          <div>
            <div class="oid">${o.id} <span class="pill" style="margin-left:6px">${SOURCE_LABEL[o.source] || o.source}</span></div>
            <div class="meta">${fmtDateTime(o.createdAt)} · ${esc(o.planName)} plan · ${meals} meals</div>
          </div>
          <div class="total">${money(o.total)}${o.discount ? `<small>Hero Pass −${money(o.discount.amount)} (${esc(o.discount.code)})</small>` : ""}</div>
          <p class="items">${items.map((i) => `${esc(i.name)} × ${i.qty}${i.addOn ? ` (+${esc(i.addOn)})` : ""}`).join(" · ")}${extras.length ? ` · <span class="muted">${extras.join(", ")}</span>` : ""}</p>
        </article>`;
      }).join("")
    : `<div class="card card-dashed">No orders yet. <a href="menu.html#build">Build your first box</a>.</div>`;

  hydrate(document);
}

render();
onState(render);
