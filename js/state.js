// =============================================================================
// State: everything lives in localStorage under ONE key (CONFIG.storageKey).
// Every read/write is wrapped in try/catch, so private mode / blocked storage
// falls back to in-memory state and the site keeps working.
//
// Usage:
//   getState()            -> the current state object (cached)
//   setState(fn, opts)    -> run fn(state) to mutate, save, notify listeners
//   onState(fn)           -> fn(state) after any change (this tab or another tab)
//   resetDemo()           -> back to the pre-filled demo state
// =============================================================================

import { CONFIG } from "./config.js";
import { MENU } from "./data/menu.js";
import { emptyBox, priceBox, planById } from "./pricing.js";
import { clothingRecord } from "./nft-records.js";

const KEY = CONFIG.storageKey;
export const STATE_VERSION = 2; // bump when the seed changes so old demo data is replaced

let cache = null;
let memoryCopy = null;
let storageOK = true;

function readRaw() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    storageOK = false;
    return memoryCopy;
  }
}

function writeRaw(str) {
  memoryCopy = str;
  try {
    localStorage.setItem(KEY, str);
  } catch {
    storageOK = false;
  }
}

export const storageAvailable = () => storageOK;

export function freshState() {
  return {
    version: STATE_VERSION,
    createdAt: new Date().toISOString(),
    orders: [],
    box: emptyBox(),
    game: {
      unlocked: false,
      unlockedAt: null,
      bestScore: 0,
      bestStage: 1,
      currentStage: 1,
      spins: 0,
      runs: [],
      onboardingDone: false,
    },
    avatar: { skin: 2, hairStyle: 0, hairColor: 0, outfit: 0, equipped: {} },
    wallet: null,      // Phase 2: { address, createdAt }
    chain: [],         // Phase 2: hash-linked blocks
    nfts: [],          // Phase 3/4: owned tokens
    presenter: { on: false, forceRarity: null, nextRunScore: null },
    settings: { sound: CONFIG.wheel.soundDefaultOn },
    metrics: { events: [] },
  };
}

// ---------------------------------------------------------------------------
// Order numbers: PP-24xxxx (unique within this device)
// ---------------------------------------------------------------------------
export function newOrderId(existing = []) {
  const used = new Set(existing.map((o) => o.id));
  let id;
  do {
    const n = 1000 + Math.floor(Math.random() * 9000);
    id = `${CONFIG.orderNumberPrefix}${n}`;
  } while (used.has(id));
  return id;
}

/** Turn a box into an order record (does not save). */
export function buildOrder(box, { orders = [], source = "menu", discount = null, createdAt = new Date() } = {}) {
  const pricing = priceBox(box, { discountPercent: discount ? discount.percent : 0 });
  return {
    id: newOrderId(orders),
    createdAt: new Date(createdAt).toISOString(),
    source, // "menu" | "prep" | "seed" | "skip"
    planId: pricing.plan.id,
    planName: pricing.plan.name,
    zone: pricing.zone.id,
    meals: Object.entries(box.meals).filter(([, q]) => q > 0).map(([id, qty]) => ({ id, qty, addOn: box.protein?.[id] || null })),
    shakes: { ...(box.shakes || {}) },
    guac: box.guac || 0,
    sauce: box.sauce || 0,
    lines: pricing.lines.map((l) => ({ label: l.label, sub: l.sub, amount: l.cents / 100 })),
    subtotal: pricing.subtotal,
    discount: discount ? { code: discount.code, percent: discount.percent, amount: pricing.discount, tokenId: discount.tokenId || null } : null,
    delivery: pricing.delivery,
    total: pricing.total,
    txHash: null,
    simulated: true,
  };
}

// ---------------------------------------------------------------------------
// Demo seed: "Pre-filled demo history (SIMULATED)"
// ---------------------------------------------------------------------------
function seedDemo(state) {
  const days = CONFIG.streak.prefilledDemoDays;
  const now = new Date();
  const ids = MENU.map((m) => m.id);
  for (let i = 0; i < days; i++) {
    const when = new Date(now);
    when.setDate(now.getDate() - (days - i));
    when.setHours(11 + ((i * 3) % 8), (i * 17) % 60, 0, 0);
    const plan = planById(i % 3 === 2 ? "standard" : "lite");
    const box = emptyBox(plan.id);
    for (let k = 0; k < plan.meals; k++) {
      const id = ids[(i * 3 + k) % ids.length];
      box.meals[id] = (box.meals[id] || 0) + 1;
    }
    if (i % 2 === 0) box.shakes = { Chocolate: 1 };
    if (i % 4 === 1) box.protein = { [ids[(i * 3) % ids.length]]: MENU[(i * 3) % ids.length].proteinAddOn[0].id };
    state.orders.push(buildOrder(box, { orders: state.orders, source: "seed", createdAt: when }));
  }
  // Demo: a few clothing NFTs already in the Locker (mint blocks are written by chain.js).
  for (const itemId of CONFIG.demo.startingItems) {
    state.nfts.push(clothingRecord(state.nfts, itemId, { source: "demo-seed" }));
  }
  for (const itemId of CONFIG.demo.startingEquipped) {
    const nft = state.nfts.find((n) => n.itemId === itemId);
    if (nft) for (const slot of nft.slots) state.avatar.equipped[slot] = nft.tokenId;
  }
  state.seededAt = now.toISOString();
  return state;
}

// Fill keys added in later phases without wiping existing progress.
function fillDefaults(target, defaults) {
  for (const [k, v] of Object.entries(defaults)) {
    if (!(k in target)) target[k] = v;
    else if (v && typeof v === "object" && !Array.isArray(v) && target[k] && typeof target[k] === "object") {
      fillDefaults(target[k], v);
    }
  }
  return target;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export function getState() {
  if (cache) return cache;
  let s = null;
  const raw = readRaw();
  if (raw) {
    try { s = JSON.parse(raw); } catch { s = null; }
  }
  if (!s || !(s.version >= STATE_VERSION)) { // older or missing → fresh demo seed
    s = seedDemo(freshState());
    writeRaw(JSON.stringify(s));
  }
  cache = fillDefaults(s, freshState());
  return cache;
}

/**
 * Mutate state and save.
 * @param {(s: object) => void} mutator
 * @param {{silent?: boolean}} opts  silent: save without notifying listeners (used by metrics)
 */
export function setState(mutator, { silent = false } = {}) {
  const s = getState();
  mutator(s);
  writeRaw(JSON.stringify(s));
  if (!silent) window.dispatchEvent(new CustomEvent("pp:state", { detail: s }));
  return s;
}

export function onState(fn) {
  window.addEventListener("pp:state", (e) => fn(e.detail));
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY || !e.newValue) return;
    // Another tab changed the demo. Adopt it only if it's the same data version,
    // and never write back from here (prevents two tabs fighting over a reseed).
    try {
      const next = JSON.parse(e.newValue);
      if (next.version !== STATE_VERSION) return;
      cache = fillDefaults(next, freshState());
      memoryCopy = e.newValue;
      fn(cache);
    } catch { /* ignore malformed */ }
  });
}

/** Back to the pre-filled demo state. Metrics are kept unless keepMetrics is false. */
export function resetDemo({ keepMetrics = true } = {}) {
  const old = getState();
  const s = seedDemo(freshState());
  if (keepMetrics) s.metrics = old.metrics;
  cache = s;
  writeRaw(JSON.stringify(s));
  window.dispatchEvent(new CustomEvent("pp:reset", { detail: s }));
  window.dispatchEvent(new CustomEvent("pp:state", { detail: s }));
  return s;
}

// Convenience selectors
export const streakDays = (s = getState()) => Math.min(s.orders.length, CONFIG.streak.daysToUnlock);
export const streakComplete = (s = getState()) => s.game.unlocked || s.orders.length >= CONFIG.streak.daysToUnlock;
/** Can the game be played? (Always, when CONFIG.demo.gameAlwaysOpen is on.) */
export const isUnlocked = (s = getState()) => CONFIG.demo.gameAlwaysOpen || streakComplete(s);
