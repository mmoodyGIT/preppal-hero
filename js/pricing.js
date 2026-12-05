// =============================================================================
// Box pricing: pure functions, no storage. Used by the box builder, order
// history, the demo seed, and Prep's in-chat order card, so totals always match.
// Money is computed in cents to avoid floating-point drift.
// =============================================================================

import { CONFIG } from "./config.js";
import { mealById } from "./data/menu.js";

export const planById = (id) => CONFIG.plans.find((p) => p.id === id) || CONFIG.plans.find((p) => p.featured) || CONFIG.plans[0];
export const extraById = (id) => CONFIG.extras.find((x) => x.id === id);
const cents = (dollars) => Math.round(dollars * 100);

export function emptyBox(planId = "standard") {
  return { planId, zone: 1, meals: {}, protein: {}, shakes: {}, guac: 0, sauce: 0 };
}

export function mealCount(box) {
  return Object.values(box.meals || {}).reduce((a, b) => a + (b || 0), 0);
}

/** Line items for display: [{ mealId, name, qty, addOn: {id,label}|null }] */
export function boxItems(box) {
  return Object.entries(box.meals || {})
    .filter(([, qty]) => qty > 0)
    .map(([mealId, qty]) => {
      const meal = mealById(mealId);
      const addOnId = box.protein?.[mealId] || null;
      const addOn = addOnId ? meal?.proteinAddOn.find((a) => a.id === addOnId) || null : null;
      return { mealId, name: meal ? meal.name : mealId, qty, addOn };
    });
}

/**
 * Price a box.
 * @param {object} box
 * @param {{discountPercent?: number}} opts  Hero Pass % off the subtotal (not delivery)
 */
export function priceBox(box, { discountPercent = 0 } = {}) {
  const plan = planById(box.planId);
  const count = mealCount(box);
  const lines = [];

  let subtotal = cents(plan.pricePerWeek);
  lines.push({ id: "plan", label: `${plan.name} plan`, sub: `${plan.meals} meals / week`, cents: cents(plan.pricePerWeek) });

  const proteinCount = boxItems(box).reduce((n, item) => n + (item.addOn ? item.qty : 0), 0);
  if (proteinCount) {
    const c = cents(extraById("protein").price) * proteinCount;
    subtotal += c;
    lines.push({ id: "protein", label: "Extra protein", sub: `${proteinCount} × $${extraById("protein").price}`, cents: c });
  }

  const shakeCount = Object.values(box.shakes || {}).reduce((a, b) => a + (b || 0), 0);
  if (shakeCount) {
    const c = cents(extraById("shake").price) * shakeCount;
    subtotal += c;
    const flavors = Object.entries(box.shakes).filter(([, n]) => n > 0).map(([f, n]) => `${n} ${f.toLowerCase()}`).join(", ");
    lines.push({ id: "shake", label: "Protein shakes", sub: flavors, cents: c });
  }

  for (const id of ["guac", "sauce"]) {
    const n = box[id] || 0;
    if (n) {
      const x = extraById(id);
      const c = cents(x.price) * n;
      subtotal += c;
      lines.push({ id, label: x.label, sub: `${n} × $${x.price}`, cents: c });
    }
  }

  const pct = Math.max(0, Math.min(100, discountPercent || 0));
  const discount = Math.round((subtotal * pct) / 100);
  const zone = CONFIG.delivery.zones.find((z) => z.id === Number(box.zone)) || CONFIG.delivery.zones[0];
  const delivery = cents(zone.fee[plan.id] || 0);
  const total = subtotal - discount + delivery;

  return {
    plan,
    zone,
    mealCount: count,
    slots: plan.meals,
    full: count === plan.meals,
    over: Math.max(0, count - plan.meals),
    remaining: Math.max(0, plan.meals - count),
    lines,
    discountPercent: pct,
    subtotal: subtotal / 100,
    discount: discount / 100,
    delivery: delivery / 100,
    total: total / 100,
  };
}

/** Nutrition totals for a box (illustrative; includes protein add-ons, excludes sauces/guac/shakes). */
export function boxMacros(box) {
  const sum = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const item of boxItems(box)) {
    const meal = mealById(item.mealId);
    if (!meal) continue;
    for (const k of Object.keys(sum)) {
      sum[k] += (meal.macros[k] + (item.addOn ? item.addOn[k] : 0)) * item.qty;
    }
  }
  for (const k of Object.keys(sum)) sum[k] = Math.round(sum[k]);
  return sum;
}
