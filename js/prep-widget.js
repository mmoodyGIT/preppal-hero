// =============================================================================
// Prep chat widget: floating button + side panel on every page (in the game it
// opens beside the map so play state is kept), and a full-page version.
// Includes the interactive in-chat ORDER CARD with Hero Pass redemption.
// =============================================================================

import { CONFIG } from "./config.js";
import { getState } from "./state.js";
import { prepFace } from "./brand-art.js";
import { icon } from "./icons.js";
import { track } from "./metrics.js";
import { MENU, mealById } from "./data/menu.js";
import { emptyBox, priceBox, boxItems, planById } from "./pricing.js";
import { placeOrder, orderItems } from "./box.js";
import { validateCode, redeemHeroPass } from "./nft.js";
import { shortHash } from "./chain.js";
import { detectAction, redeemProblem, recommendBox, askAI, offlineReply, sensitive, nudge, GOALS, goalFromText } from "./prep-engine.js";
import * as engine from "./prep-engine.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => `$${(Math.round(n * 100) / 100).toFixed(2)}`;
/** Escape, then allow **bold** and line breaks (AI + scripted replies). */
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");

let panel, fab, floatingChat;

function panelHTML({ embedded = false } = {}) {
  const sfx = embedded ? "-page" : "";
  return `
    <div class="prep-head">
      <span class="avatar">${prepFace({ title: "" })}</span>
      <div class="who"><b>Meet ${CONFIG.brand.assistantName}</b><span><span class="status-dot" data-dot aria-hidden="true"></span><span data-mode>${CONFIG.brand.assistantDescriptor}</span></span></div>
      ${embedded ? "" : `<button type="button" class="prep-close" aria-label="Close chat">${icon("close")}</button>`}
    </div>
    <div class="prep-log" role="log" aria-live="polite" aria-label="Conversation with Prep"></div>
    <div class="prep-chips" aria-label="Suggested questions">
      ${CONFIG.prep.quickReplies.map((q) => `<button type="button" class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join("")}
    </div>
    <form class="prep-form">
      <label class="visually-hidden" for="prep-input${sfx}">Message Prep</label>
      <input id="prep-input${sfx}" type="text" autocomplete="off" maxlength="${CONFIG.prep.maxMessageChars}" placeholder="Ask about meals, plans, or your rewards…" />
      <button type="submit" aria-label="Send">${icon("send")}</button>
    </form>
    <p class="prep-foot">Chats aren't stored on PrepPal's server. Please don't share personal info. Prep can make mistakes. Orders are SIMULATED.</p>`;
}

// ---------------------------------------------------------------------------
// One chat instance (floating panel or full page)
// ---------------------------------------------------------------------------
function createChat(root) {
  const log = root.querySelector(".prep-log");
  const input = root.querySelector(".prep-form input");
  const history = []; // { role: "user" | "model", text }

  const scroll = () => { log.scrollTop = log.scrollHeight; };
  function add(who, html, { raw = false } = {}) {
    const m = document.createElement("div");
    m.className = `msg ${who}${raw ? " wide" : ""}`;
    m.innerHTML = html;
    log.appendChild(m);
    scroll();
    return m;
  }
  const bot = (text) => { history.push({ role: "model", text: text.replace(/<[^>]+>/g, "") }); return add("bot", `<p>${text}</p>`); };

  function setMode(mode) {
    const dot = root.querySelector("[data-dot]");
    const label = root.querySelector("[data-mode]");
    const suffix = { offline: "offline mode", scripted: "scripted mode" }[mode];
    dot.classList.toggle("offline", mode === "offline");
    dot.classList.toggle("scripted", mode === "scripted");
    label.textContent = suffix ? `${CONFIG.brand.assistantDescriptor} · ${suffix}` : CONFIG.brand.assistantDescriptor;
  }

  function typing() {
    const t = add("bot", `<p class="typing" aria-label="Prep is typing"><span></span><span></span><span></span></p>`);
    return () => t.remove();
  }

  // ---------------- Order card ----------------
  function orderCard({ goal = null, discount = null } = {}) {
    track("prep_task_started", { discounted: !!discount });
    let box = goal ? recommendBox(goal) : emptyBox("lite");
    let editing = !goal;
    let done = false;
    const card = add("bot", "", { raw: true });
    card.classList.add("order-msg");

    function render() {
      const p = priceBox(box, { discountPercent: discount ? discount.percent : 0 });
      const items = boxItems(box);
      card.innerHTML = `
        <div class="ocard">
          <div class="ocard-head"><b>Your box</b>${discount ? `<span class="pill pass-pill">${icon("ticket")} Hero Pass −${discount.percent}%</span>` : ""}<span class="sim-badge">SIMULATED</span></div>
          <div class="seg ocard-plans" role="radiogroup" aria-label="Plan">${CONFIG.plans.map((pl) => `<label><input type="radio" name="oc-plan-${card.dataset.id}" value="${pl.id}" ${pl.id === box.planId ? "checked" : ""} ${done ? "disabled" : ""}><span>${pl.name} · ${pl.meals}</span></label>`).join("")}</div>
          ${done ? "" : `<div class="ocard-goals"><span class="small muted">Recommend a box for me:</span>${GOALS.map((g) => `<button type="button" class="chip" data-goal="${g.id}">${g.label}</button>`).join("")}</div>`}
          ${editing && !done ? `<ul class="ocard-meals">${MENU.map((m) => {
            const q = box.meals[m.id] || 0;
            return `<li><span>${esc(m.name)}</span><span class="stepper sm"><button type="button" data-m="${m.id}" data-d="-1" aria-label="Remove ${esc(m.name)}" ${q ? "" : "disabled"}>${icon("minus")}</button><output>${q}</output><button type="button" data-m="${m.id}" data-d="1" aria-label="Add ${esc(m.name)}" ${p.mealCount >= p.slots ? "disabled" : ""}>${icon("plus")}</button></span></li>`;
          }).join("")}</ul>`
          : `<ul class="ocard-lines">${items.length ? items.map((it) => `<li><span>${esc(it.name)}</span><span>× ${it.qty}</span></li>`).join("") : '<li class="muted">No meals yet</li>'}</ul>`}
          <div class="ocard-count small">${p.mealCount} of ${p.slots} meals${p.full ? " ✓" : ` · add ${p.remaining} more`}</div>
          <div class="totals">
            <div><span>${esc(p.plan.name)} plan</span><span>${money(p.plan.pricePerWeek)}</span></div>
            <div><span>Subtotal</span><span>${money(p.subtotal)}</span></div>
            ${discount ? `<div class="discount"><span>Hero Pass −${discount.percent}%</span><span>−${money(p.discount)}</span></div>` : ""}
            <div><span>Delivery</span><span>${p.delivery ? money(p.delivery) : "Free"}</span></div>
            <div class="grand"><span>Total</span><span>${money(p.total)}</span></div>
          </div>
          ${done ? "" : `<div class="row"><button type="button" class="btn btn-primary btn-sm" data-act="confirm" ${p.full ? "" : "disabled"}>Confirm order (SIMULATED)</button><button type="button" class="btn btn-ghost btn-sm" data-act="edit">${editing ? "Done editing" : "Edit"}</button></div>`}
        </div>`;
      scroll();
    }
    card.dataset.id = Math.random().toString(36).slice(2, 7);
    render();

    card.addEventListener("change", (e) => {
      if (e.target.name?.startsWith("oc-plan")) {
        const meals = box.meals;
        box = { ...emptyBox(e.target.value), meals };
        const plan = planById(e.target.value);
        // Trim if the new plan has fewer slots
        let count = Object.values(box.meals).reduce((a, b) => a + b, 0);
        for (const id of Object.keys(box.meals).reverse()) {
          while (count > plan.meals && box.meals[id] > 0) { box.meals[id]--; count--; }
          if (!box.meals[id]) delete box.meals[id];
        }
        render();
      }
    });
    card.addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b || done) return;
      if (b.dataset.goal) { box = recommendBox(b.dataset.goal, b.dataset.goal === "budget" ? "lite" : box.planId); editing = false; render(); return; }
      if (b.dataset.m) {
        const n = (box.meals[b.dataset.m] || 0) + Number(b.dataset.d);
        if (n <= 0) delete box.meals[b.dataset.m]; else box.meals[b.dataset.m] = n;
        render();
        card.querySelector(`[data-m="${b.dataset.m}"][data-d="${b.dataset.d}"]`)?.focus();
        return;
      }
      if (b.dataset.act === "edit") { editing = !editing; render(); return; }
      if (b.dataset.act === "confirm") {
        b.disabled = true;
        await confirm();
      }
    });

    async function confirm() {
      // Re-check the pass right before using it (it may have been used elsewhere).
      if (discount) {
        const v = validateCode(discount.code);
        if (!v.ok) { done = true; render(); bot(redeemProblem(v)); return; }
      }
      const res = await placeOrder(box, { source: "prep", discount });
      let tx = null;
      if (discount) tx = await redeemHeroPass(discount.code, res.order);
      done = true;
      render();
      const o = getState().orders.find((x) => x.id === res.order.id) || res.order;
      const items = orderItems(o);
      add("bot", `
        <div class="ocard confirm">
          <div class="ocard-head"><b>Order confirmed ✓</b><span class="sim-badge">SIMULATED</span></div>
          <div class="receipt"><dl>
            <dt>Order</dt><dd>${o.id}</dd>
            <dt>Items</dt><dd>${items.map((i) => `${esc(i.name)} ×${i.qty}`).join("<br>")}</dd>
            ${o.discount ? `<dt>Hero Pass</dt><dd>−${money(o.discount.amount)} (${esc(o.discount.code)})</dd>` : ""}
            <dt>Total</dt><dd><b>${money(o.total)}</b></dd>
            <dt>Delivery</dt><dd>${esc(CONFIG.delivery.confirmationLine)}</dd>
            ${tx ? `<dt>Redeem tx</dt><dd><a href="chain.html#${tx.hash}"><code>${shortHash(tx.hash)}</code></a></dd>` : ""}
          </dl></div>
          <p class="small" style="margin:8px 0 0">Streak: day ${Math.min(res.streak, CONFIG.streak.daysToUnlock)} of ${CONFIG.streak.daysToUnlock} · <a href="orders.html">My Orders</a>${tx ? ' · <a href="locker.html">Pass now shows REDEEMED</a>' : ""}</p>
        </div>`, { raw: true });
      bot(nudge());
    }
  }

  // ---------------- Main pipeline ----------------
  async function handle(text) {
    const t = text.trim().slice(0, CONFIG.prep.maxMessageChars);
    if (!t) return;
    add("user", `<p>${esc(t)}</p>`);

    if (sensitive(t)) {
      bot("Thanks, but I don't need personal details like that, so please don't share them here. I'll keep things to meals, plans, and your PrepPal rewards. 🔒");
      return;
    }
    history.push({ role: "user", text: t });

    const action = detectAction(t);
    if (action?.type === "redeem") {
      const c = action.check;
      if (!c.ok) { bot(redeemProblem(c)); return; }
      bot(`Your Hero Pass <code>${esc(c.code)}</code> is valid on PrepPal Chain ✅ (token ${esc(c.nft.tokenId)}, owned by your wallet, 1 use left). Let's build your next box! Pick a goal for a quick recommendation, or add meals yourself.`);
      orderCard({ discount: { code: c.code, percent: c.nft.percent, tokenId: c.nft.tokenId } });
      return;
    }
    if (action?.type === "redeem-none") {
      bot(`You don't have an active Hero Pass yet. Score <b>${CONFIG.rewards.heroThreshold.toLocaleString()}+</b> in the Fuel Quiz to earn 15% off, or paste a code like <code>PREP-15-XXXX</code>. Want to build a regular box instead?`);
      return;
    }
    if (action?.type === "order") {
      bot(action.goal ? `Here's a ${GOALS.find((g) => g.id === action.goal).label.toLowerCase()} box. Tweak it with Edit, then confirm.` : "Let's build a box! Pick a goal for a quick recommendation, or add meals yourself.");
      orderCard({ goal: action.goal });
      return;
    }

    const stop = typing();
    const reply = await askAI(history);
    stop();
    setMode(engine.lastMode);
    const answer = reply || offlineReply(t);
    history.push({ role: "model", text: answer });
    add("bot", `<p>${md(answer)}</p>`);
  }

  root.querySelector(".prep-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = "";
    handle(v);
  });
  root.querySelector(".prep-chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-q]");
    if (b) handle(b.dataset.q);
  });

  add("bot", `<p>Hi! I'm ${CONFIG.brand.assistantName}, ${CONFIG.brand.assistantDescriptor}. 👋</p><p>I can compare plans, recommend meals, explain PrepPal Hero, and redeem your Hero Pass into a sample order.</p>`);
  return { handle, input };
}

// ---------------------------------------------------------------------------
// Floating panel
// ---------------------------------------------------------------------------
export function mountPrep() {
  if (document.getElementById("prep-panel")) return;
  fab = document.createElement("button");
  fab.type = "button";
  fab.className = "prep-fab";
  fab.setAttribute("aria-controls", "prep-panel");
  fab.setAttribute("aria-expanded", "false");
  fab.setAttribute("aria-label", "Ask Prep, PrepPal's AI helper");
  fab.innerHTML = `<span class="avatar">${prepFace({ title: "" })}</span><span class="fab-label">Ask Prep</span>`;

  panel = document.createElement("section");
  panel.className = "prep-panel";
  panel.id = "prep-panel";
  panel.setAttribute("aria-label", "Chat with Prep");
  panel.innerHTML = panelHTML();
  document.body.append(fab, panel);
  floatingChat = createChat(panel);

  fab.addEventListener("click", () => openPrep());
  panel.querySelector(".prep-close").addEventListener("click", closePrep);
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); closePrep(); } });
}

/**
 * @param {{prefill?: string, send?: boolean}} opts  send: submit the prefill immediately
 */
export function openPrep({ prefill = "", send = false } = {}) {
  if (!panel) mountPrep();
  document.querySelectorAll("dialog[open]").forEach((d) => d.close()); // keep the chat on top
  panel.classList.add("open");
  fab.setAttribute("aria-expanded", "true");
  track("prep_chat_opened", { page: document.body.dataset.page || "" });
  if (prefill && send) floatingChat.handle(prefill);
  else if (prefill) floatingChat.input.value = prefill;
  floatingChat.input.focus();
}

export function closePrep() {
  panel.classList.remove("open");
  fab.setAttribute("aria-expanded", "false");
  fab.focus();
}

/** Full-page chat (prep.html). */
export function mountEmbeddedPrep(host) {
  host.classList.add("prep-panel", "embedded");
  host.innerHTML = panelHTML({ embedded: true });
  return createChat(host);
}
