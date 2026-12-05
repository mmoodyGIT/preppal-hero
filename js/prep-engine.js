// =============================================================================
// Prep's brain. Order building and Hero Pass redemption are handled HERE, in
// deterministic code, so they work identically online and offline. Everything
// else goes to Gemini via /api/chat when a key is set; if AI is off, slow (>8 s), or errors,
// a scripted intent engine answers instead. The live demo never depends on Wi-Fi.
// =============================================================================

import { CONFIG } from "./config.js";
import { getState } from "./state.js";
import { MENU } from "./data/menu.js";
import { planById, emptyBox } from "./pricing.js";
import { CODE_RE, validateCode, activeHeroPass, ownedNFTs, clothingNFTs } from "./nft.js";
import { shortHash } from "./chain.js";
import { stageForScore } from "./rules.js";

const money = (n) => `$${n.toFixed(2)}`;
const listMeals = (ids) => ids.map((id) => MENU.find((m) => m.id === id)?.name).filter(Boolean);

// ---------------------------------------------------------------------------
// Recommendations (deterministic)
// ---------------------------------------------------------------------------
export const GOALS = [
  { id: "protein", label: "High-protein" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "budget", label: "Budget" },
  { id: "variety", label: "Variety" },
];

export function goalFromText(t) {
  t = t.toLowerCase();
  if (/protein|gains|muscle|athlet|lift|gym/.test(t)) return "protein";
  if (/veg|plant|meatless|no meat/.test(t)) return "vegetarian";
  if (/budget|cheap|afford|save|least|lowest/.test(t)) return "budget";
  if (/variety|mix|everything|surprise|different/.test(t)) return "variety";
  return null;
}

/** Fill a box for a goal. Budget switches to Lite. */
export function recommendBox(goal, planId = "lite") {
  const plan = planById(goal === "budget" ? "lite" : planId);
  const box = emptyBox(plan.id);
  let order;
  if (goal === "protein") order = [...MENU].sort((a, b) => b.macros.protein - a.macros.protein).map((m) => m.id);
  else if (goal === "vegetarian") order = MENU.filter((m) => m.tags.includes("Vegetarian")).map((m) => m.id);
  else if (goal === "budget") order = ["bean-sweet-potato", "tofu-stir-fry", "burrito-bowl", "margherita-bake", "peanut-noodles"];
  else order = MENU.map((m) => m.id);
  for (let i = 0; i < plan.meals; i++) {
    const id = order[i % order.length];
    box.meals[id] = (box.meals[id] || 0) + 1;
  }
  return box;
}

// ---------------------------------------------------------------------------
// Sensitive-info screen (never sent to the AI)
// ---------------------------------------------------------------------------
export function sensitive(text) {
  return (
    /\b\d{3}[-.\s]?\d{2}[-.\s]?\d{4}\b/.test(text) || // SSN-like
    /\b(?:\d[ -]?){13,16}\b/.test(text) ||            // card-like
    /[\w.+-]+@[\w-]+\.[\w.]+/.test(text) ||           // email
    /\b\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/.test(text) || // phone
    /\b(i weigh|my weight is|my bmi|i('| a)m diagnosed|my diagnosis|my password)\b/i.test(text)
  );
}

// ---------------------------------------------------------------------------
// Deterministic intents that produce actions (checked BEFORE the AI)
// ---------------------------------------------------------------------------
/**
 * @returns {null | {type: "redeem", check} | {type: "redeem-none"} | {type: "order", goal}}
 */
export function detectAction(text) {
  const m = text.match(CODE_RE);
  if (m) return { type: "redeem", check: validateCode(m[0]) };
  const t = text.toLowerCase();
  if (/\b(redeem|use)\b.*\b(hero ?pass|pass|code|discount|nft)\b|\bhero ?pass\b.*\b(redeem|use|apply)\b|apply (my )?(discount|code)/.test(t)) {
    const pass = activeHeroPass();
    return pass ? { type: "redeem", check: validateCode(pass.code) } : { type: "redeem-none" };
  }
  if (/\b(build|make|start|place|create)\b.*\b(order|box)\b|\brecommend\b.*\bbox\b|\border (for|with) me\b|\bi want to order\b/.test(t)) {
    return { type: "order", goal: goalFromText(t) };
  }
  return null;
}

/** Text for a code that can't be used. */
export function redeemProblem(check) {
  const c = check.code;
  if (check.reason === "redeemed") {
    const tx = check.nft.redeemedTx;
    return `This Hero Pass was already redeemed on PrepPal Chain in tx <a href="chain.html#${tx}"><code>${shortHash(tx)}</code></a> (order ${check.nft.redeemedOrder}). Each pass works once, and that's what the chain guarantees. 🔒`;
  }
  if (check.reason === "expired") return `<code>${c}</code> expired on ${new Date(check.nft.expires).toLocaleDateString()}. Hero Passes last ${CONFIG.heroPass.validDays} days. Score 1,000+ again to earn a new one!`;
  if (check.reason === "not-owner") return `<code>${c}</code> exists on PrepPal Chain, but it isn't owned by your wallet, so I can't apply it.`;
  return `I couldn't find <code>${c}</code> on PrepPal Chain. Double-check the code in <a href="locker.html">My Locker</a>.`;
}

// ---------------------------------------------------------------------------
// Context sent to the AI (no personal info, ever)
// ---------------------------------------------------------------------------
export function buildContext() {
  const s = getState();
  const stage = stageForScore(s.game.bestScore || 0);
  return {
    menu: MENU.map((m) => ({ name: m.name, description: m.description, macros: m.macros, tags: m.tags, proteinAddOn: m.proteinAddOn.map((a) => a.label) })),
    plans: CONFIG.plans.map((p) => ({ name: p.name, meals: p.meals, pricePerWeek: p.pricePerWeek })),
    extras: CONFIG.extras.map((x) => ({ name: x.label, price: x.price })),
    delivery: CONFIG.delivery,
    game: { rules: CONFIG.quiz, rewards: CONFIG.rewards, stages: CONFIG.stages.map((x) => ({ name: x.name, min: x.min })), odds: CONFIG.rarities.map((r) => ({ name: r.name, odds: r.odds })) },
    player: {
      bestScore: s.game.bestScore || 0,
      bestStage: `${stage.id} · ${stage.name}`,
      spins: s.game.spins || 0,
      nftsOwned: clothingNFTs().map((n) => `${n.name} (${n.rarity})`),
      activeHeroPassCodes: ownedNFTs().filter((n) => n.kind === "discount" && n.status === "active").map((n) => n.code),
      streakDays: Math.min(s.orders.length, CONFIG.streak.daysToUnlock),
    },
  };
}

// ---------------------------------------------------------------------------
// AI call with an 8-second timeout. Returns reply text, or null → offline.
// ---------------------------------------------------------------------------
let offlineUntil = 0;
let scriptedOnly = false; // server has no AI key → scripted engine for this session
export let lastMode = "unknown";

export async function askAI(history) {
  if (scriptedOnly) { lastMode = "scripted"; return null; }
  if (Date.now() < offlineUntil || location.protocol === "file:") { lastMode = "offline"; return null; }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), CONFIG.prep.timeoutMs);
  try {
    const res = await fetch(CONFIG.prep.apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history.slice(-CONFIG.prep.historyMessages), context: buildContext() }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.mode === "scripted") { scriptedOnly = true; lastMode = "scripted"; return null; }
    if (!data.reply) throw new Error("empty");
    lastMode = "online";
    return data.reply;
  } catch {
    lastMode = "offline";
    offlineUntil = Date.now() + 60000; // don't keep waiting on a dead connection
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Scripted replies (offline mode). Short, friendly, max one emoji.
// ---------------------------------------------------------------------------
export function offlineReply(text) {
  const t = text.toLowerCase();
  const s = getState();
  const has = (re) => re.test(t);

  if (has(/lose weight|weight ?loss|cut weight|diet plan|calorie deficit|diabet|cholesterol meds|medical|my doctor|pregnan|eating disorder|how (many|much) calories should i/))
    return "I can't give medical, diet-therapy, or weight-loss advice. A doctor or registered dietitian is the right person for that. I'm happy to share general info about PrepPal meals, like protein or fiber estimates!";
  if (has(/allerg|gluten|celiac|nut free|peanut|dairy|lactose|shellfish/))
    return "Allergen details aren't verified in this demo, and cross-contact is possible, so I can't promise any meal is allergen-free. The Peanut Chicken Noodles clearly contain peanuts. For allergies, please check official PrepPal info or ask a professional.";
  if (has(/privacy|private|my data|personal data|stored|tracking|track me|cookies/))
    return "Your chats aren't stored on PrepPal's server, and rewards and orders live in your browser. If AI mode is switched on, messages go to Google's Gemini API to get a reply (Google may use free-tier data to improve its products), so never share personal info with me. 🔒";
  if (has(/^(hi|hey|hello|yo|sup|howdy)\b|good (morning|afternoon|evening)/))
    return "Hey! I'm Prep. I can recommend meals, compare plans, explain PrepPal Hero, or redeem your Hero Pass. What sounds good?";
  if (has(/thank|thx|appreciate/)) return "Anytime! Your week, prepped. 💚";

  const goal = goalFromText(t);
  if (goal && has(/recommend|suggest|what should|best for|pick|good for|meal|box|options?/)) {
    const box = recommendBox(goal);
    const names = Object.entries(box.meals).map(([id, n]) => `${listMeals([id])[0]}${n > 1 ? ` ×${n}` : ""}`);
    return `For ${GOALS.find((g) => g.id === goal).label.toLowerCase()}, I'd go with: ${names.join(", ")}. Want me to build that box? Say “build my box.”`;
  }
  if (has(/\$\s?8\d|80 ?(a|per) ?week|10 meals|ten meals/))
    return "I'd suggest **Standard**: 10 meals for $79 a week, with free delivery.";
  if (has(/plan|price|cost|how much|lite|standard|athlete|per meal|cheapest|\$/))
    return `Three plans: **Lite** 5 meals for $42, **Standard** 10 for $79, **Athlete** 14 for $109 a week. ${CONFIG.pricingNote} No contract, so skip anytime before the ${CONFIG.delivery.cutoff} cutoff.`;
  if (has(/menu|meals|what('| i)s on|what do you (have|serve)|food|dishes|options/))
    return `This week's 8 favorites: ${MENU.map((m) => m.name).join(", ")}. Want a recommendation by goal, like high-protein or vegetarian?`;
  if (has(/deliver|pickup|pick up|when do|sunday|zone|cutoff|where/))
    return `Meals are delivered to campus every ${CONFIG.delivery.day}, ${CONFIG.delivery.window}, to ${CONFIG.delivery.area}. Order by ${CONFIG.delivery.cutoff}. Zone 1 is free; Zone 2 is $3 on Lite.`;
  if (has(/odds|wheel|spin|chance|legendary|epic|rare|rarity/))
    return `The Prize Wheel's published odds are Common 60%, Rare 30%, Epic 9%, Legendary 1%, and the wedges are sized to match. Score ${CONFIG.rewards.spinThreshold}+ in a quiz run to earn a spin. Spins are never sold.`;
  if (has(/chain|blockchain|ledger|hash|crypto|wallet/))
    return "PrepPal Chain is a simulated, hash-linked ledger. Every NFT mint and redemption is a block with a SHA-256 hash, which proves ownership, rarity, and that a Hero Pass is used only once. Try the Tamper Demo on the PrepPal Chain page!";
  if (has(/nft|locker|threads|clothing|cape|hoodie|beanie|equip/))
    return `You own ${clothingNFTs().length} PrepPal Hero Threads NFTs. Equip them in My Locker or the Locker Room on campus, and they scale with your hero at every stage.`;
  if (has(/my (score|stage|best|stats|progress|rewards)|how am i doing/)) {
    const st = stageForScore(s.game.bestScore || 0);
    return `Your best score is ${(s.game.bestScore || 0).toLocaleString()} (stage ${st.id}, ${st.name}). You have ${s.game.spins || 0} spins and ${ownedNFTs().length} tokens.${activeHeroPass() ? ` Active Hero Pass: ${activeHeroPass().code}.` : ""}`;
  }
  if (has(/play|game|hero|how do i|quiz|stage|points|level|score/))
    return `Walk PrepPal Campus to the Fuel Quiz Arena: 10 questions, 15 seconds each, +50 plus a speed bonus, and streak multipliers. Your hero powers up at 200, 400, 700, and 1,000 points. ${CONFIG.rewards.spinThreshold}+ earns a wheel spin; 1,000+ earns a 15%-off Hero Pass.`;
  if (has(/streak|day 14|unlock|order history|my orders/))
    return `You're at ${Math.min(s.orders.length, CONFIG.streak.daysToUnlock)}/${CONFIG.streak.daysToUnlock} streak days. Each sample order adds one, and PrepPal Hero unlocks at 14.`;
  if (has(/protein|fiber|carb|fat|calorie|macro|healthy|nutrition/))
    return `Every PrepPal meal lists illustrative macros. The protein leaders are the Chicken Burrito Bowl (~50 g) and Peanut Chicken Noodles (~49 g). For fiber, the Black Bean & Sweet Potato Bowl has ~17 g. These are estimates, not official nutrition facts.`;
  return CONFIG.prep.offTopicReply;
}

export function nudge() {
  const s = getState();
  const best = s.game.bestScore || 0;
  if (best >= CONFIG.rewards.heroThreshold) return `Keep your streak going, and try to beat your best of ${best.toLocaleString()} for another Hero Pass! ⚡`;
  return `Keep your streak going: you're ${(CONFIG.rewards.heroThreshold - best).toLocaleString()} points from PrepPal Hero! ⚡`;
}

export { money };
