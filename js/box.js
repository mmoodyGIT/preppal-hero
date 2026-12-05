// =============================================================================
// Box + orders: the one place an order gets placed, whether it comes from the
// Menu page or from Prep's in-chat order card. Each order = one streak day.
// =============================================================================

import { CONFIG } from "./config.js";
import { getState, setState, buildOrder, streakDays } from "./state.js";
import { mintAccessPass } from "./nft.js";
import { MENU } from "./data/menu.js";
import { emptyBox, priceBox, mealCount, planById } from "./pricing.js";
import { mealById } from "./data/menu.js";
import { track } from "./metrics.js";

// Hooks later phases plug into (Phase 2: unlock → ACCESS_PASS_MINT on PrepPal Chain).
const afterOrderHooks = [];
export const onOrderPlaced = (fn) => afterOrderHooks.push(fn);

// ---------------------------------------------------------------------------
// Draft box edits (Menu page)
// ---------------------------------------------------------------------------
export const getBox = () => getState().box;

export function setPlan(planId) {
  setState((s) => { s.box.planId = planById(planId).id; });
}

export function setZone(zone) {
  setState((s) => { s.box.zone = Number(zone) || 1; });
}

export function changeMeal(mealId, delta) {
  setState((s) => {
    const box = s.box;
    const plan = planById(box.planId);
    const current = box.meals[mealId] || 0;
    const next = Math.max(0, current + delta);
    if (delta > 0 && mealCount(box) >= plan.meals) return; // box is full
    if (next === 0) {
      delete box.meals[mealId];
      delete box.protein[mealId];
    } else {
      box.meals[mealId] = next;
    }
  });
}

export function setProteinAddOn(mealId, addOnId) {
  setState((s) => {
    if (addOnId) s.box.protein[mealId] = addOnId;
    else delete s.box.protein[mealId];
  });
}

export function setExtra(id, value, flavor) {
  setState((s) => {
    const v = Math.max(0, Math.min(20, Number(value) || 0));
    if (id === "shake") s.box.shakes[flavor] = v;
    else s.box[id] = v;
  });
}

/** Fill remaining slots with meals (optionally from a filtered list). */
export function fillRest(mealIds) {
  setState((s) => {
    const plan = planById(s.box.planId);
    const pool = [...mealIds];
    // Prefer meals not in the box yet, then repeat.
    pool.sort((a, b) => (s.box.meals[a] || 0) - (s.box.meals[b] || 0) || Math.random() - 0.5);
    let i = 0;
    while (mealCount(s.box) < plan.meals && pool.length) {
      const id = pool[i % pool.length];
      s.box.meals[id] = (s.box.meals[id] || 0) + 1;
      i++;
    }
  });
}

export function clearBox() {
  setState((s) => { s.box = { ...emptyBox(s.box.planId), zone: s.box.zone || 1 }; });
}

// ---------------------------------------------------------------------------
// Placing an order (SIMULATED)
// ---------------------------------------------------------------------------
/**
 * @param {object} box
 * @param {{source?: "menu"|"prep"|"skip", discount?: {code, percent, tokenId}}} opts
 * @returns {Promise<{order, streak, justUnlocked}>}
 */
export async function placeOrder(box, { source = "menu", discount = null } = {}) {
  const pricing = priceBox(box);
  if (!pricing.full) throw new Error(`Box needs exactly ${pricing.slots} meals (has ${pricing.mealCount}).`);

  let order;
  let justUnlocked = false;
  setState((s) => {
    order = buildOrder(box, { orders: s.orders, source, discount });
    s.orders.push(order);
    if (box === s.box) s.box = { ...emptyBox(s.box.planId), zone: s.box.zone }; // Menu draft → start fresh
    if (!s.game.unlocked && s.orders.length >= CONFIG.streak.daysToUnlock) {
      s.game.unlocked = true;
      s.game.unlockedAt = new Date().toISOString();
      justUnlocked = true;
    }
  });

  const streak = streakDays();
  track("streak_day_added", { day: streak, source });
  track("order_confirmed", { discounted: !!discount, source, total: order.total });
  if (justUnlocked) {
    track("game_unlocked", { via: source });
    await mintAccessPass(); // ACCESS_PASS_MINT on PrepPal Chain
  }

  for (const fn of afterOrderHooks) {
    try { await fn({ order, streak, justUnlocked }); } catch (e) { console.warn("order hook failed", e); }
  }
  return { order, streak, justUnlocked };
}

/** Readable item list for an order (history, receipts, Prep). */
export function orderItems(order) {
  return order.meals.map((m) => {
    const meal = mealById(m.id);
    const addOn = m.addOn && meal ? meal.proteinAddOn.find((a) => a.id === m.addOn) : null;
    return { name: meal ? meal.name : m.id, qty: m.qty, addOn: addOn ? addOn.label : null };
  });
}

// ---------------------------------------------------------------------------
// Demo: ⏩ Skip to Day 14 (SIMULATED). Fills the remaining streak days with
// labeled "Demo skip" orders, unlocks the game, and mints the access pass.
// ---------------------------------------------------------------------------
export async function skipToDay14() {
  const need = CONFIG.streak.daysToUnlock;
  let added = 0;
  let justUnlocked = false;
  setState((s) => {
    const lite = planById("lite");
    while (s.orders.length < need) {
      const box = emptyBox(lite.id);
      for (let k = 0; k < lite.meals; k++) {
        const id = MENU[(s.orders.length + k) % MENU.length].id;
        box.meals[id] = (box.meals[id] || 0) + 1;
      }
      s.orders.push(buildOrder(box, { orders: s.orders, source: "skip" }));
      added++;
    }
    if (!s.game.unlocked) {
      s.game.unlocked = true;
      s.game.unlockedAt = new Date().toISOString();
      justUnlocked = true;
    }
  });
  if (added) track("streak_day_added", { day: streakDays(), source: "skip", added });
  if (justUnlocked) track("game_unlocked", { via: "skip" });
  const pass = await mintAccessPass();
  return { added, justUnlocked: justUnlocked || !!pass, accessPass: pass };
}
