// Menu & Build Your Box: pick a plan → fill meal slots → extras → place a SIMULATED order.
import { CONFIG } from "../config.js";
import { mountShell, hydrate, esc, money, sim, $, $$, openModal } from "../ui.js";
import { getState, onState, streakDays } from "../state.js";
import { MENU, MEAL_TAGS, mealById, tagsFor } from "../data/menu.js";
import { priceBox, boxItems, boxMacros, planById, extraById } from "../pricing.js";
import { setPlan, setZone, changeMeal, setProteinAddOn, setExtra, fillRest, clearBox, placeOrder } from "../box.js";
import { mealArtCircle } from "../meal-art.js";
import { icon } from "../icons.js";
import { showUnlockModal } from "../unlock.js";

mountShell("menu");

const slot = (n) => $(`[data-slot="${n}"]`);
const s$ = (n) => $(`[data-s="${n}"]`);
let filter = "All";

// ---------------------------------------------------------------------------
// One-time renders
// ---------------------------------------------------------------------------
slot("cutoff").textContent = `Order by ${CONFIG.delivery.cutoff} for ${CONFIG.delivery.day} delivery, ${CONFIG.delivery.window}.`;
slot("nutrition-note").textContent = CONFIG.labels.nutritionDisclaimer;
slot("allergen-note").textContent = CONFIG.labels.allergenDisclaimer;

slot("plans").innerHTML = CONFIG.plans
  .map((p) => `<label class="plan-option">
    <input type="radio" name="plan" value="${p.id}">
    <span class="plan-card">
      <span><span class="plan-name">${p.name}${p.featured ? ' <span class="pill plan-flag">Most popular</span>' : ""}</span>
      <span class="plan-blurb" style="display:block">${p.blurb} · ${money(p.pricePerWeek / p.meals)}/meal</span></span>
      <span class="plan-price"><strong>$${p.pricePerWeek}</strong><span>/ week</span></span>
    </span>
  </label>`)
  .join("");

slot("zone").innerHTML = CONFIG.delivery.zones
  .map((z) => `<option value="${z.id}">${z.name}${z.example ? ` (e.g., ${z.example})` : ""}</option>`)
  .join("");

slot("filters").innerHTML = ["All", ...MEAL_TAGS]
  .map((t) => `<button type="button" class="chip" data-filter="${t}" aria-pressed="${t === filter}">${t}</button>`)
  .join("");

slot("meals").innerHTML = MENU.map((m) => {
  const opts = m.proteinAddOn;
  return `<article class="meal-card" data-meal="${m.id}" aria-labelledby="mt-${m.id}">
    ${mealArtCircle(m)}
    <h3 id="mt-${m.id}">${esc(m.name)}</h3>
    <div class="tags" data-tags></div>
    <p class="desc">${esc(m.description)}</p>
    <div class="macros" aria-label="Illustrative nutrition per meal">
      <div><b>${m.macros.kcal}</b><span>kcal</span></div>
      <div><b>${m.macros.protein}g</b><span>protein</span></div>
      <div><b>${m.macros.carbs}g</b><span>carbs</span></div>
      <div><b>${m.macros.fat}g</b><span>fat</span></div>
    </div>
    <div class="meal-foot">
      <div class="meal-price" data-price></div>
      <div class="stepper" role="group" aria-label="${esc(m.name)} quantity">
        <button type="button" data-act="dec" aria-label="Remove one ${esc(m.name)}">${icon("minus")}</button>
        <output aria-live="polite" aria-label="${esc(m.name)} in box">0</output>
        <button type="button" data-act="inc" aria-label="Add one ${esc(m.name)}">${icon("plus")}</button>
      </div>
    </div>
    <div class="addon" hidden>
      <label><input type="checkbox" data-act="addon"> Extra ${opts.length > 1 ? "protein" : esc(opts[0].label)} <span class="x-price" style="color:var(--pp-orange-text);font-weight:700">+$${extraById("protein").price} each</span></label>
      ${opts.length > 1
        ? `<select data-act="addon-choice" aria-label="Protein for ${esc(m.name)}">${opts.map((o) => `<option value="${o.id}">${esc(o.label)}</option>`).join("")}</select>`
        : ""}
    </div>
  </article>`;
}).join("");

const shakeX = extraById("shake");
slot("extras").innerHTML = [
  ...shakeX.flavors.map((fl) => ({ id: "shake", flavor: fl, name: `${fl} shake`, detail: "Protein shake", price: shakeX.price })),
  { id: "guac", name: extraById("guac").label, detail: extraById("guac").detail, price: extraById("guac").price },
  { id: "sauce", name: extraById("sauce").label, detail: extraById("sauce").detail, price: extraById("sauce").price },
]
  .map((x) => `<div class="extra-row" data-extra="${x.id}" ${x.flavor ? `data-flavor="${x.flavor}"` : ""}>
    <div><div class="x-name">${esc(x.name)}</div><div class="x-detail">${esc(x.detail)} · <span class="x-price">+$${x.price}</span></div></div>
    <div class="stepper" role="group" aria-label="${esc(x.name)} quantity">
      <button type="button" data-act="x-dec" aria-label="Remove one ${esc(x.name)}">${icon("minus")}</button>
      <output aria-live="polite">0</output>
      <button type="button" data-act="x-inc" aria-label="Add one ${esc(x.name)}">${icon("plus")}</button>
    </div>
  </div>`)
  .join("");

hydrate(document);

// ---------------------------------------------------------------------------
// Updates (called on every state change; keeps focus by updating in place)
// ---------------------------------------------------------------------------
function update() {
  const state = getState();
  const box = state.box;
  const p = priceBox(box);
  const plan = p.plan;
  const perMeal = money(plan.pricePerWeek / plan.meals);
  const days = streakDays(state);

  slot("streak-pill").innerHTML = `${icon("flame", { size: 14 })} Streak ${days}/${CONFIG.streak.daysToUnlock}`;

  $$('input[name="plan"]').forEach((r) => { r.checked = r.value === plan.id; });
  slot("zone").value = String(box.zone || 1);
  const fee = p.zone.fee[plan.id] || 0;
  slot("zone-hint").textContent = fee ? `${money(fee)} delivery on ${plan.name}. Free on Standard and Athlete.` : "Free delivery.";

  slot("count-inline").textContent = `${p.mealCount} of ${plan.meals} added`;

  // Meal cards
  $$(".meal-card").forEach((card) => {
    const meal = mealById(card.dataset.meal);
    const qty = box.meals[meal.id] || 0;
    const addOnId = box.protein[meal.id] || null;
    card.classList.toggle("in-box", qty > 0);
    card.hidden = filter !== "All" && !meal.tags.includes(filter);
    card.querySelector("output").textContent = qty;
    card.querySelector('[data-act="dec"]').disabled = qty === 0;
    card.querySelector('[data-act="inc"]').disabled = p.mealCount >= plan.meals;
    card.querySelector("[data-price]").innerHTML = `<b>${perMeal}</b> / meal<br>on ${plan.name}`;
    card.querySelector("[data-tags]").innerHTML = tagsFor(meal, addOnId).map((t) => `<span class="tag" data-tag="${t}">${t}</span>`).join("");
    const addon = card.querySelector(".addon");
    addon.hidden = qty === 0;
    const cb = addon.querySelector('[data-act="addon"]');
    cb.checked = !!addOnId;
    const sel = addon.querySelector('[data-act="addon-choice"]');
    if (sel) { if (addOnId) sel.value = addOnId; sel.disabled = !addOnId; }
  });

  // Extras
  $$(".extra-row").forEach((row) => {
    const id = row.dataset.extra;
    const v = id === "shake" ? box.shakes[row.dataset.flavor] || 0 : box[id] || 0;
    row.querySelector("output").textContent = v;
    row.querySelector('[data-act="x-dec"]').disabled = v === 0;
  });

  // Summary
  s$("plan-line").textContent = `${plan.name} plan · ${plan.meals} meals / week · ${money(plan.pricePerWeek)}`;
  s$("count").innerHTML = `<b>${p.mealCount}</b> of ${plan.meals} meals`;
  s$("count-hint").textContent = p.over ? `${p.over} too many` : p.full ? "Box full ✓" : `${p.remaining} to go`;
  const bar = s$("bar");
  bar.style.setProperty("--pct", `${Math.min(100, (p.mealCount / plan.meals) * 100)}%`);
  bar.setAttribute("aria-valuemax", plan.meals);
  bar.setAttribute("aria-valuenow", p.mealCount);

  const items = boxItems(box);
  s$("lines").innerHTML = items.length
    ? items.map((it) => `<li><span>${esc(it.name)}${it.addOn ? `<span class="sub">+ extra ${esc(it.addOn.label)}</span>` : ""}</span><span>× ${it.qty}</span></li>`).join("")
    : `<li class="empty">Your box is empty. Add meals in step 2.</li>`;

  s$("totals").innerHTML = `
    ${p.lines.map((l) => `<div><span>${esc(l.label)}${l.sub && l.id !== "plan" ? ` <span class="muted small">(${esc(l.sub)})</span>` : ""}</span><span>${money(l.cents / 100)}</span></div>`).join("")}
    <div><span>Delivery · ${esc(p.zone.name)}</span><span>${p.delivery ? money(p.delivery) : "Free"}</span></div>
    <div class="grand"><span>Total</span><span>${money(p.total)}</span></div>`;

  const place = $('[data-act="place"]');
  place.disabled = !p.full;
  place.innerHTML = p.full ? `Place sample order · ${money(p.total)}` : "Place sample order";
  s$("place-note").innerHTML = p.full
    ? `Counts as streak day ${Math.min(days + 1, CONFIG.streak.daysToUnlock)} of ${CONFIG.streak.daysToUnlock}. ${sim()}`
    : p.over
      ? `Remove ${p.over} ${p.over === 1 ? "meal" : "meals"} to fit the ${plan.name} plan.`
      : `Add ${p.remaining} more ${p.remaining === 1 ? "meal" : "meals"} to place your order.`;

  const mac = boxMacros(box);
  s$("macros").textContent = p.mealCount
    ? `Box estimate: ${mac.kcal.toLocaleString()} kcal · ${mac.protein}g protein across ${p.mealCount} meals. Illustrative only.`
    : "";

  s$("mb-info").innerHTML = `<b>${p.mealCount}/${plan.meals}</b> meals · ${money(p.total)}<br><span style="opacity:.85">${p.full ? "Ready to order" : `${p.remaining} to go`}</span>`;
  document.body.classList.add("has-minibar");
}

update();
onState(update);

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
slot("plans").addEventListener("change", (e) => { if (e.target.name === "plan") setPlan(e.target.value); });
slot("zone").addEventListener("change", (e) => setZone(e.target.value));

slot("filters").addEventListener("click", (e) => {
  const b = e.target.closest("[data-filter]");
  if (!b) return;
  filter = b.dataset.filter;
  $$("[data-filter]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  update();
});

slot("meals").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const id = btn.closest(".meal-card").dataset.meal;
  if (btn.dataset.act === "inc") changeMeal(id, 1);
  if (btn.dataset.act === "dec") changeMeal(id, -1);
});

slot("meals").addEventListener("change", (e) => {
  const card = e.target.closest(".meal-card");
  if (!card) return;
  const meal = mealById(card.dataset.meal);
  const sel = card.querySelector('[data-act="addon-choice"]');
  if (e.target.dataset.act === "addon") {
    setProteinAddOn(meal.id, e.target.checked ? (sel ? sel.value : meal.proteinAddOn[0].id) : null);
  }
  if (e.target.dataset.act === "addon-choice") setProteinAddOn(meal.id, e.target.value);
});

slot("extras").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const row = btn.closest(".extra-row");
  const id = row.dataset.extra;
  const box = getState().box;
  const cur = id === "shake" ? box.shakes[row.dataset.flavor] || 0 : box[id] || 0;
  setExtra(id, cur + (btn.dataset.act === "x-inc" ? 1 : -1), row.dataset.flavor);
});

$('[data-act="fill"]').addEventListener("click", () => {
  const ids = MENU.filter((m) => filter === "All" || m.tags.includes(filter)).map((m) => m.id);
  fillRest(ids);
});

$('[data-act="clear"]').addEventListener("click", () => clearBox());

$('[data-act="place"]').addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  if (btn.disabled) return;
  btn.disabled = true;
  try {
    const { order, streak, justUnlocked } = await placeOrder(getState().box, { source: "menu" });
    if (justUnlocked) showUnlockModal();
    else showConfirmation(order, streak, justUnlocked);
  } catch (err) {
    console.warn(err);
  } finally {
    update();
  }
});

function showConfirmation(order, streak, justUnlocked) {
  const need = CONFIG.streak.daysToUnlock;
  const meals = order.meals.reduce((n, m) => n + m.qty, 0);
  openModal({
    title: justUnlocked ? "You've unlocked PrepPal Hero! 🎉" : "Order placed ✓",
    html: `
      <p>${justUnlocked
        ? "That's 14 days of PrepPal. PrepPal Campus is open, so go fuel your hero."
        : "Nice. Your week just got easier."} ${sim()}</p>
      <div class="receipt">
        <dl>
          <dt>Order</dt><dd>${order.id}</dd>
          <dt>Plan</dt><dd>${esc(order.planName)} · ${meals} meals</dd>
          <dt>Total</dt><dd>${money(order.total)}</dd>
          <dt>Delivery</dt><dd>${esc(CONFIG.delivery.confirmationLine)}</dd>
        </dl>
      </div>
      <div style="margin-top:16px">
        <div class="progress-label"><span><b>Streak:</b> ${streak}/${need} days</span><span>${streak >= need ? "Unlocked!" : `${need - streak} to go`}</span></div>
        <div class="progress orange" role="progressbar" aria-label="Order streak" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${streak}" style="--pct:${Math.round((streak / need) * 100)}%"><span></span></div>
      </div>`,
    actions: justUnlocked || streak >= need
      ? [{ label: `${icon("gamepad")} Play PrepPal Hero`, cls: "btn-primary", href: "play.html" }, { label: "View My Orders", href: "orders.html" }]
      : [{ label: "View My Orders", cls: "btn-secondary", href: "orders.html" }, { label: "Build another box" }],
  });
}
