// =============================================================================
// Fuel Quiz Arena: 10 questions, 15-second timer, +50 and a speed bonus up to
// +25, streak multipliers (×1.5 at 3, ×2 at 5). The avatar powers up live as
// the run score crosses 200 / 400 / 700 / 1,000. Keys 1–4 answer, Enter skips.
// =============================================================================

import { CONFIG } from "./config.js";
import { getState, setState } from "./state.js";
import { QUESTIONS, byDifficulty } from "./data/questions.js";
import { scoreAnswer, stageForScore, multiplierFor, heroPassDecision, spinsForRun, sample, secureRandom } from "./rules.js";
import { createAvatar, stageBurst, avatarSVG, STAGE_PARAMS } from "./avatar.js";
import { equippedItems, activeHeroPass, heroPasses, mintHeroPass } from "./nft.js";
import { addSpins, recordRun } from "./game-state.js";
import { openPanel } from "./dialogs.js";
import { shortHash } from "./chain.js";
import { burst } from "./confetti.js";
import { track } from "./metrics.js";
import { icon } from "./icons.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const Q = CONFIG.quiz;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Draw a run: mix by difficulty (40/40/20), easy first, options shuffled. */
export function drawRun(n = Q.questionsPerRun) {
  const counts = { easy: Math.round(n * Q.difficultyMix.easy), medium: Math.round(n * Q.difficultyMix.medium) };
  counts.hard = n - counts.easy - counts.medium;
  const picked = [
    ...sample(byDifficulty("easy"), counts.easy),
    ...sample(byDifficulty("medium"), counts.medium),
    ...sample(byDifficulty("hard"), counts.hard),
  ];
  return picked.map((q) => {
    const order = sample([0, 1, 2, 3], 4);
    return { ...q, options: order.map((i) => q.options[i]), answerIndex: order.indexOf(q.answerIndex) };
  });
}

/**
 * Open the Fuel Quiz Arena.
 * @param {{onDone?: Function, openWheel?: Function}} hooks
 */
export function openQuiz({ onDone, openWheel } = {}) {
  const { body, dialog, close } = openPanel({ label: "Fuel Quiz Arena", className: "quiz-dialog", onClose: () => { cancelAnimationFrame(timerRaf); clearTimeout(advanceT); onDone?.(); } });
  let run, av, timerRaf = 0, advanceT = 0, qStart = 0, locked = false;

  // ---------------- Start screen ----------------
  function start() {
    const s = getState();
    const boost = s.presenter.nextRunScore;
    body.innerHTML = `
      <span class="eyebrow">Fuel Quiz Arena</span>
      <h2>Fuel up your hero</h2>
      <div class="quiz">
        <div>
          <ul class="rules-list">
            <li><b>${Q.questionsPerRun} questions</b> on nutrition and healthy habits, from a bank of ${QUESTIONS.length}.</li>
            <li><b>${Q.secondsPerQuestion} seconds</b> each. Press <kbd>1</kbd>–<kbd>4</kbd> or tap an answer.</li>
            <li>Correct = <b>+${Q.pointsCorrect}</b> plus a speed bonus up to <b>+${Q.maxSpeedBonus}</b>.</li>
            <li>Streaks: <b>3 in a row ×1.5</b>, <b>5 in a row ×2</b>. A miss or timeout resets it.</li>
            <li><b>${CONFIG.rewards.spinThreshold}+</b> earns a Prize Wheel spin. <b>${CONFIG.rewards.heroThreshold.toLocaleString()}+</b> earns the 15%-off Hero Pass.</li>
          </ul>
          <p class="small muted">Questions test knowledge only. We never ask about you, your body, or your health.</p>
          ${boost ? `<div class="notice" style="margin-bottom:12px">${icon("sparkle")}<p><b>Demo boost on:</b> this run will finish at ${boost.toLocaleString()} points (Demo tools).</p></div>` : ""}
          <div class="row">
            <button class="btn btn-primary btn-lg" type="button" data-q="start">Start run ${icon("arrowRight")}</button>
            <span class="muted small">Personal best: <b>${(s.game.bestScore || 0).toLocaleString()}</b></span>
          </div>
        </div>
        <aside class="quiz-side"><div class="quiz-avatar" data-q="avatar"></div><div class="quiz-stage">Stage 1 · ${CONFIG.stages[0].name}</div></aside>
      </div>`;
    createAvatar(body.querySelector('[data-q="avatar"]'), { stage: 1, look: s.avatar, items: equippedItems() });
    body.querySelector('[data-q="start"]').focus();
  }

  // ---------------- Question screen ----------------
  function begin() {
    track("game_started", {});
    run = { questions: drawRun(), i: 0, score: 0, streak: 0, bestStreak: 0, correct: 0, stage: 1 };
    const s = getState();
    body.innerHTML = `
      <div class="quiz">
        <div class="quiz-main">
          <div class="quiz-top"><span data-q="count"></span><span>Score <b data-q="score">0</b></span><span class="q-streak" data-q="streak"></span></div>
          <div class="timer-row"><div class="timer" data-q="timer" role="progressbar" aria-label="Time left" aria-valuemin="0" aria-valuemax="${Q.secondsPerQuestion}"><span></span></div><span class="timer-num" data-q="tnum" aria-hidden="true"></span></div>
          <div class="q-meta" data-q="meta"></div>
          <h3 class="q-text" data-q="text" tabindex="-1"></h3>
          <div class="answers" data-q="answers"></div>
          <div class="reveal-box" data-q="reveal" aria-live="assertive"></div>
          ${s.presenter.on ? `<p style="margin:10px 0 0"><button class="link-btn small" type="button" data-q="skip">Demo tools: skip to results</button></p>` : ""}
        </div>
        <aside class="quiz-side" aria-live="polite">
          <div class="quiz-avatar" data-q="avatar"></div>
          <div class="quiz-stage" data-q="stage">Stage 1 · ${CONFIG.stages[0].name}</div>
          <div class="stage-meter" aria-hidden="true">${CONFIG.stages.map((st) => `<i data-stage="${st.id}" class="${st.id === 1 ? "on" : ""}"></i>`).join("")}</div>
          <p class="small muted" style="margin:8px 0 0">Next stage at <b data-q="next">${CONFIG.stages[1].min}</b></p>
        </aside>
      </div>`;
    av = createAvatar(body.querySelector('[data-q="avatar"]'), { stage: 1, look: s.avatar, items: equippedItems() });
    showQuestion();
  }

  const $q = (k) => body.querySelector(`[data-q="${k}"]`);

  function showQuestion() {
    const q = run.questions[run.i];
    locked = false;
    $q("count").innerHTML = `Question <b>${run.i + 1}</b> of ${run.questions.length}`;
    $q("meta").textContent = `${q.category} · ${q.difficulty}`;
    $q("text").textContent = q.question;
    $q("answers").innerHTML = q.options.map((o, i) => `<button type="button" class="answer" data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join("");
    $q("reveal").innerHTML = "";
    updateStreak();
    $q("text").focus({ preventScroll: true });
    qStart = performance.now();
    tick();
  }

  function tick() {
    cancelAnimationFrame(timerRaf);
    const loop = () => {
      const left = Math.max(0, Q.secondsPerQuestion - (performance.now() - qStart) / 1000);
      const bar = $q("timer");
      if (!bar) return;
      bar.firstElementChild.style.width = `${(left / Q.secondsPerQuestion) * 100}%`;
      bar.classList.toggle("low", left <= 5);
      bar.setAttribute("aria-valuenow", Math.ceil(left));
      $q("tnum").textContent = `${Math.ceil(left)}s`;
      if (left <= 0) answer(-1);
      else timerRaf = requestAnimationFrame(loop);
    };
    timerRaf = requestAnimationFrame(loop);
  }

  function updateStreak() {
    const m = multiplierFor(run.streak);
    $q("streak").textContent = run.streak >= 2 ? `🔥 ${run.streak} in a row${m > 1 ? ` · ×${m}` : ""}` : "";
  }

  function answer(i) {
    if (locked || !run) return;
    locked = true;
    cancelAnimationFrame(timerRaf);
    const q = run.questions[run.i];
    const timeLeft = Math.max(0, Q.secondsPerQuestion - (performance.now() - qStart) / 1000);
    const correct = i === q.answerIndex;
    run.streak = correct ? run.streak + 1 : 0;
    run.bestStreak = Math.max(run.bestStreak, run.streak);
    const pts = scoreAnswer({ correct, timeLeft, streak: run.streak });
    run.score += pts.points;
    if (correct) run.correct++;

    body.querySelectorAll(".answer").forEach((b) => {
      const bi = Number(b.dataset.i);
      b.disabled = true;
      if (bi === q.answerIndex) b.classList.add("correct");
      else if (bi === i) b.classList.add("wrong");
    });
    $q("score").textContent = run.score.toLocaleString();
    updateStreak();
    const right = q.options[q.answerIndex];
    $q("reveal").innerHTML = correct
      ? `<div class="notice green">${icon("check")}<p><span class="points-pop">+${pts.points}${pts.multiplier > 1 ? ` (×${pts.multiplier})` : ""}</span> Correct! ${esc(q.explanation)}</p></div>`
      : `<div class="notice">${icon("info")}<p><b>${i === -1 ? "Time's up!" : "Not quite."}</b> The answer is <b>${esc(right)}</b>. ${esc(q.explanation)}</p></div>`;
    $q("reveal").insertAdjacentHTML("beforeend", `<p class="small muted" style="margin:6px 0 0">Next question in 2s · press <kbd>Enter</kbd> to skip</p>`);

    // Live power-up
    const st = stageForScore(run.score);
    if (st.id > run.stage) {
      run.stage = st.id;
      av.setStage(st.id);
      stageBurst(body.querySelector(".quiz-side"), st.burst);
      track("stage_reached", { stage: st.id });
      $q("stage").textContent = `Stage ${st.id} · ${st.name}`;
      body.querySelectorAll(".stage-meter i").forEach((el) => el.classList.toggle("on", Number(el.dataset.stage) <= st.id));
    }
    const nxt = CONFIG.stages.find((x) => x.min > run.score);
    $q("next").textContent = nxt ? nxt.min.toLocaleString() : "MAX";
    advanceT = setTimeout(next, Q.revealMs);
  }

  function next() {
    clearTimeout(advanceT);
    if (!run || !locked) return;
    run.i++;
    if (run.i >= run.questions.length) finish();
    else showQuestion();
  }

  // ---------------- Results ----------------
  async function finish() {
    cancelAnimationFrame(timerRaf);
    clearTimeout(advanceT);
    const s = getState();
    const boost = s.presenter.nextRunScore || 0;
    const raw = run.score;
    const score = Math.max(raw, boost);
    if (boost) setState((st) => { st.presenter.nextRunScore = null; });
    const answered = Math.max(run.i + (locked ? 1 : 0), 1);
    const accuracy = Math.round((run.correct / Math.min(answered, run.questions.length)) * 100);
    const stage = stageForScore(score);
    const hadEverPass = heroPasses().length > 0;
    const active = !!activeHeroPass();
    const { bestBefore, newBest } = recordRun({ score, raw, correct: run.correct, total: run.questions.length, bestStreak: run.bestStreak, stage: stage.id, boosted: !!boost });
    const spins = spinsForRun(score);
    if (spins) addSpins(spins);
    const decision = heroPassDecision({ score, bestBefore, everEarned: hadEverPass, hasActive: active });
    track("quiz_completed", { score, correct: run.correct, boosted: !!boost });
    if (stage.id > run.stage) { av?.setStage(stage.id); track("stage_reached", { stage: stage.id }); }

    const rewards = [];
    if (spins) rewards.push(`${icon("wheel")} <span><b>+1 Prize Wheel spin</b> for scoring ${CONFIG.rewards.spinThreshold}+</span>`);
    else rewards.push(`${icon("info")} <span>Score ${CONFIG.rewards.spinThreshold}+ to earn a Prize Wheel spin. You were ${(CONFIG.rewards.spinThreshold - score).toLocaleString()} away.</span>`);
    const passMsg = {
      active: `${icon("ticket")} <span>You already have an active Hero Pass. Redeem it with Prep first!</span>`,
      "not-best": `${icon("ticket")} <span>1,000+ again! Beat your best (${bestBefore.toLocaleString()}) to earn another Hero Pass.</span>`,
    }[decision.reason];
    if (passMsg) rewards.push(passMsg);

    const nextStage = CONFIG.stages.find((x) => x.min > (s.game.bestScore || 0));
    body.innerHTML = `
      <div class="quiz">
        <div>
          <span class="eyebrow">Run complete</span>
          <h2>${score >= CONFIG.rewards.heroThreshold ? "PrepPal Hero! ⚡" : score >= CONFIG.rewards.spinThreshold ? "Fueled and rewarded." : "Nice warm-up."} ${newBest ? '<span class="pb-badge">New personal best!</span>' : ""}</h2>
          <div class="results-grid">
            <div class="result-tile"><span>Score</span><b>${score.toLocaleString()}</b></div>
            <div class="result-tile"><span>Accuracy</span><b>${accuracy}%</b></div>
            <div class="result-tile"><span>Best streak</span><b>${run.bestStreak}</b></div>
            <div class="result-tile"><span>Stage</span><b>${stage.id}</b></div>
          </div>
          ${boost && raw < boost ? `<p class="small muted">Your answers scored ${raw.toLocaleString()}; the Demo tools boost set the final score to ${boost.toLocaleString()}.</p>` : ""}
          <h3 style="font-size:1.1rem">Rewards this run</h3>
          <ul class="reward-list check-list" data-q="rewards">${rewards.map((r) => `<li>${r}</li>`).join("")}</ul>
          <div data-q="pass"></div>
          <div class="row" style="margin-top:16px">
            <button class="btn btn-secondary" type="button" data-q="again">Play again</button>
            ${getState().game.spins > 0 ? `<button class="btn btn-primary" type="button" data-q="wheel">${icon("wheel")} Spin the wheel (${getState().game.spins})</button>` : ""}
            <button class="btn btn-ghost" type="button" data-q="campus">Back to campus</button>
          </div>
          ${CONFIG.feedbackFormUrl ? `<div class="notice green" style="margin-top:14px">${icon("chat")}<p>Helping us test? <a href="${esc(CONFIG.feedbackFormUrl)}" target="_blank" rel="noopener">Give feedback (2 min)</a></p></div>` : ""}
        </div>
        <aside class="quiz-side"><div class="quiz-avatar" data-q="avatar"></div><div class="quiz-stage">Stage ${stage.id} · ${stage.name}</div>
          <p class="small muted" style="margin:8px 0 0">${nextStage ? `${(nextStage.min - (getState().game.bestScore || 0)).toLocaleString()} points to ${nextStage.name}` : "Max stage reached"}</p></aside>
      </div>`;
    av = createAvatar(body.querySelector('[data-q="avatar"]'), { stage: run.stage, look: s.avatar, items: equippedItems() });
    av.setStage(stage.id);
    run = null;
    body.querySelector('[data-q="again"]').focus();

    if (decision.earn) {
      const passHost = body.querySelector('[data-q="pass"]');
      passHost.innerHTML = `<div class="minting"><span class="spinner"></span> Minting your Hero Pass to PrepPal Chain…</div>`;
      const [nft] = await Promise.all([mintHeroPass({ score, source: "quiz" }), heroSplash()]);
      passHost.innerHTML = `<div class="notice green">${icon("ticket")}<p><b>Hero Pass earned!</b> Code <code><b>${esc(nft.code)}</b></code> · 15% off your next order · token ${esc(nft.tokenId)} · tx <a href="chain.html#${nft.txHash}"><code>${shortHash(nft.txHash)}</code></a><br>
        <button class="link-btn" type="button" data-redeem="${esc(nft.code)}">Redeem it with Prep →</button></p></div>`;
    }
  }

  function heroSplash() {
    return new Promise((resolve) => {
      const s = getState();
      const el = document.createElement("div");
      el.className = "hero-splash";
      el.setAttribute("role", "alertdialog");
      el.setAttribute("aria-label", "Hero unlocked");
      el.innerHTML = `<div><h2>HERO UNLOCKED!</h2>
        <div class="splash-av">${avatarSVG(STAGE_PARAMS[5], s.avatar, equippedItems(), 5, { label: "Your avatar at PrepPal Hero stage" })}</div>
        <p class="lead" style="color:#f6f4ec;margin:8px auto">You earned the <b>PrepPal Hero Pass — 15% off</b> your next order.</p>
        <div class="minting" style="color:#ffd23f"><span class="spinner"></span> Minting to PrepPal Chain…</div>
        <button class="btn btn-primary" type="button">Continue</button></div>`;
      dialog.appendChild(el);
      burst({ kind: "hero" });
      const done = () => { el.remove(); resolve(); };
      el.querySelector("button").addEventListener("click", done);
      el.querySelector("button").focus();
      setTimeout(done, reduced() ? 1500 : 3600);
    });
  }

  // ---------------- Events ----------------
  body.addEventListener("click", (e) => {
    const t = e.target.closest("[data-q], [data-i], [data-redeem]");
    if (!t) return;
    if (t.dataset.redeem) { close(); import("./prep-widget.js").then((m) => m.openPrep({ prefill: `I want to use my code ${t.dataset.redeem}` })); return; }
    if (t.dataset.i !== undefined && t.classList.contains("answer")) return answer(Number(t.dataset.i));
    const k = t.dataset.q;
    if (k === "start" || k === "again") begin();
    if (k === "campus") close();
    if (k === "wheel") { close(); openWheel?.(); }
    if (k === "skip" && run) { locked = true; finish(); }
  });
  dialog.addEventListener("keydown", (e) => {
    if (!run) return;
    if (/^[1-4]$/.test(e.key) && !locked) { e.preventDefault(); answer(Number(e.key) - 1); }
    else if (e.key === "Enter" && locked) { e.preventDefault(); next(); }
  });

  start();
  return { close };
}
