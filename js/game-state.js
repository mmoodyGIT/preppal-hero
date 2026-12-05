// =============================================================================
// Game progress helpers: spins, runs, best score, best stage, leaderboard.
// =============================================================================

import { getState, setState } from "./state.js";
import { stageForScore } from "./rules.js";

export const game = () => getState().game;

export function addSpins(n = 1) {
  setState((s) => { s.game.spins = Math.max(0, (s.game.spins || 0) + n); });
}

export function useSpin() {
  let ok = false;
  setState((s) => {
    if (s.game.spins > 0) { s.game.spins -= 1; ok = true; }
  });
  return ok;
}

/** Save a finished run. Returns { bestBefore, newBest }. */
export function recordRun(run) {
  let bestBefore = 0;
  let newBest = false;
  setState((s) => {
    const g = s.game;
    bestBefore = g.bestScore || 0;
    newBest = run.score > bestBefore;
    g.runs.push({ ...run, date: new Date().toISOString() });
    if (g.runs.length > 50) g.runs.splice(0, g.runs.length - 50);
    g.bestScore = Math.max(bestBefore, run.score);
    const st = stageForScore(run.score).id;
    g.bestStage = Math.max(g.bestStage || 1, st);
    g.currentStage = st;
  });
  return { bestBefore, newBest };
}

export function setBestStage(stage) {
  setState((s) => { s.game.bestStage = stage; s.game.currentStage = stage; });
}

export const leaderboard = (n = 10) => [...game().runs].sort((a, b) => b.score - a.score).slice(0, n);
