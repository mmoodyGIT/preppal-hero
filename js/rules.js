// =============================================================================
// Game rules as pure functions, so they can be unit-tested (tests/index.html).
// Scoring, stages, streak multipliers, weighted odds, Hero Pass eligibility.
// =============================================================================

import { CONFIG } from "./config.js";

/** Stage object for a score (CONFIG.stages). */
export function stageForScore(score) {
  let st = CONFIG.stages[0];
  for (const s of CONFIG.stages) if (score >= s.min) st = s;
  return st;
}

/** Multiplier for the current correct-answer streak (including this answer). */
export function multiplierFor(streak) {
  for (const row of CONFIG.quiz.streakMultipliers) if (streak >= row.streak) return row.multiplier;
  return 1;
}

/**
 * Points for one answer.
 * @param {{correct: boolean, timeLeft: number, streak: number}} a  streak = correct answers in a row INCLUDING this one
 */
export function scoreAnswer({ correct, timeLeft, streak }) {
  if (!correct) return { points: 0, base: 0, speed: 0, multiplier: 1 };
  const q = CONFIG.quiz;
  const t = Math.max(0, Math.min(q.secondsPerQuestion, timeLeft));
  const speed = Math.round((q.maxSpeedBonus * t) / q.secondsPerQuestion);
  const multiplier = multiplierFor(streak);
  const base = q.pointsCorrect + speed;
  return { points: Math.round(base * multiplier), base: q.pointsCorrect, speed, multiplier };
}

/** Highest possible run score (all correct, instant answers). */
export function maxPossibleScore() {
  let total = 0;
  for (let i = 1; i <= CONFIG.quiz.questionsPerRun; i++) {
    total += scoreAnswer({ correct: true, timeLeft: CONFIG.quiz.secondsPerQuestion, streak: i }).points;
  }
  return total;
}

/** Uniform [0,1) from the browser's cryptographic RNG. */
export function secureRandom() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}

/** Weighted pick over [{id, odds}] (odds sum to 1). */
export function weightedPick(table = CONFIG.rarities, rand = secureRandom) {
  const r = rand();
  let acc = 0;
  for (const row of table) {
    acc += row.odds;
    if (r < acc) return row.id;
  }
  return table[table.length - 1].id;
}

/** Run n weighted picks and return the share of each rarity (for the odds check). */
export function oddsCheck(n = 100000, table = CONFIG.rarities) {
  const counts = Object.fromEntries(table.map((r) => [r.id, 0]));
  for (let i = 0; i < n; i++) counts[weightedPick(table)]++;
  return table.map((r) => ({
    id: r.id,
    expected: r.odds,
    actual: counts[r.id] / n,
    withinHalfPoint: Math.abs(counts[r.id] / n - r.odds) <= 0.005,
  }));
}

/**
 * Hero Pass eligibility after a run.
 * - First run that reaches the threshold always earns it
 * - After that, only when the run beats the personal best (and is 1,000+)
 * - Never while another Hero Pass is still active
 */
export function heroPassDecision({ score, bestBefore, everEarned, hasActive }) {
  if (score < CONFIG.rewards.heroThreshold) return { earn: false, reason: "below" };
  if (hasActive) return { earn: false, reason: "active" };
  if (!everEarned) return { earn: true, reason: "first" };
  if (score > bestBefore) return { earn: true, reason: "beat-best" };
  return { earn: false, reason: "not-best" };
}

/** Spins earned by a run (one per qualifying run). */
export const spinsForRun = (score) => (score >= CONFIG.rewards.spinThreshold ? 1 : 0);

/** Pick n items from arr without replacement (Fisher–Yates on a copy). */
export function sample(arr, n, rand = secureRandom) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
