// Play PrepPal Hero: campus map + HUD + the 7 station panels.
import { CONFIG } from "../config.js";
import { mountShell, hydrate, esc, fmtDate, $ } from "../ui.js";
import { getState, onState, streakDays, streakComplete, isUnlocked } from "../state.js";
import { STATIONS } from "../data/stations.js";
import { mountCampus } from "../campus.js";
import { openQuiz } from "../quiz.js";
import { openWheel } from "../wheel.js";
import { openPanel } from "../dialogs.js";
import { mountCustomizer, nftGridHTML, wireGrid } from "../locker-ui.js";
import { openPrep } from "../prep-widget.js";
import { avatarSVG, STAGE_PARAMS } from "../avatar.js";
import { equippedItems, activeHeroPass, clothingNFTs, ownedNFTs } from "../nft.js";
import { leaderboard } from "../game-state.js";
import { skipButtonHTML } from "../unlock.js";
import { icon } from "../icons.js";

mountShell("play");
const slot = (n) => $(`[data-slot="${n}"]`);

// ---------------------------------------------------------------------------
// HUD + access note
// ---------------------------------------------------------------------------
function renderHUD() {
  const s = getState();
  const stage = CONFIG.stages.find((x) => x.id === (s.game.bestStage || 1));
  const days = streakDays(s);
  slot("hud").innerHTML = `
    <span class="hud-av" aria-hidden="true">${avatarSVG(STAGE_PARAMS[stage.id], s.avatar, equippedItems(), stage.id)}</span>
    <div class="hud-stage"><small>Stage ${stage.id}</small><b>${stage.name}</b><span class="hud-battery" aria-hidden="true"><i style="width:${Math.max(4, stage.battery * 0.6)}px;background:${stage.battery < 25 ? "#d9452a" : stage.battery < 60 ? "#f4944e" : "#3c9a5a"}"></i></span></div>
    <div class="hud-stat"><span>Best</span><b>${(s.game.bestScore || 0).toLocaleString()}</b></div>
    <div class="hud-stat"><span>NFTs</span><b>${ownedNFTs().length}</b></div>
    <div class="hud-stat"><span>Spins</span><b>${s.game.spins || 0}</b></div>
    <button class="btn btn-secondary btn-sm" type="button" data-hud="prep">${icon("chat")} Ask Prep</button>
    <button class="icon-btn" type="button" data-hud="help" aria-label="How to play" title="How to play">?</button>`;
  slot("access-note").innerHTML = streakComplete(s)
    ? `Unlocked by your 14-day streak ✓ · Best stage is shown on the map`
    : `Normally unlocks after a 14-day order streak (you're at ${days}/${CONFIG.streak.daysToUnlock}). Open anytime for this demo. ${skipButtonHTML().replace("btn btn-ghost", "link-btn small")}`;
}

// ---------------------------------------------------------------------------
// Stations
// ---------------------------------------------------------------------------
let campus;

function openLockerRoom() {
  const { body } = openPanel({ label: "Locker Room" });
  body.innerHTML = `<span class="eyebrow">Locker Room</span><h2>Suit up your hero</h2><div data-lr></div>
    <p style="margin:14px 0 0"><a href="locker.html">Open the full Locker</a> for edition numbers and NFT details.</p>`;
  mountCustomizer(body.querySelector("[data-lr]"));
}

function openVault() {
  const { body } = openPanel({ label: "Rewards Vault" });
  const list = [...ownedNFTs()].reverse();
  body.innerHTML = `<span class="eyebrow">Rewards Vault</span><h2>Everything you've earned</h2>
    <p class="muted">${list.length} tokens in your wallet on PrepPal Chain. <span class="sim-badge">SIMULATED</span></p>
    <div class="nft-grid" data-vault>${list.length ? nftGridHTML(list) : "<p>Nothing yet. Try the Fuel Quiz!</p>"}</div>
    <div class="row" style="margin-top:16px"><a class="btn btn-secondary" href="locker.html">My Locker</a><a class="btn btn-ghost" href="chain.html">PrepPal Chain</a></div>`;
  wireGrid(body.querySelector("[data-vault]"));
}

function openCounter() {
  const { body, close } = openPanel({ label: "Order Counter" });
  const pass = activeHeroPass();
  body.innerHTML = `<span class="eyebrow">Order Counter · the real-world bridge</span><h2>Turn rewards into real meals</h2>
    <p class="lead">This is where the game meets your week. Build a box, or redeem your Hero Pass with Prep for ${CONFIG.heroPass.percent}% off. <span class="sim-badge">SIMULATED</span></p>
    <div class="grid grid-3">
      <div class="card ${pass ? "card-feature" : ""}"><h3>${icon("ticket")} Redeem Hero Pass</h3>
        <p class="small muted">${pass ? `You have an active pass: <code><b>${esc(pass.code)}</b></code>` : `No active pass yet. Score ${CONFIG.rewards.heroThreshold.toLocaleString()}+ in the Fuel Quiz to earn one.`}</p>
        <button class="btn btn-primary btn-sm" type="button" data-oc="redeem" ${pass ? "" : "disabled"}>Redeem with Prep</button></div>
      <div class="card"><h3>${icon("chat")} Order with Prep</h3><p class="small muted">Tell Prep your goal and get a recommended box, right in the chat.</p>
        <button class="btn btn-secondary btn-sm" type="button" data-oc="order">Build a box with Prep</button></div>
      <div class="card"><h3>${icon("bag")} Full menu</h3><p class="small muted">Pick a plan and all your meals yourself.</p>
        <a class="btn btn-ghost btn-sm" href="menu.html#build">Open the menu</a></div>
    </div>`;
  body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-oc]");
    if (!b) return;
    close();
    if (b.dataset.oc === "redeem") openPrep({ prefill: `I want to use my code ${pass.code}`, send: true });
    if (b.dataset.oc === "order") openPrep({ prefill: "Recommend a box for me", send: true });
  });
}

function openBoard() {
  const { body } = openPanel({ label: "Leaderboard" });
  const s = getState();
  const rows = leaderboard();
  const stage = CONFIG.stages.find((x) => x.id === (s.game.bestStage || 1));
  body.innerHTML = `<span class="eyebrow">Leaderboard · this device only</span><h2>Your best runs</h2>
    <div class="results-grid">
      <div class="result-tile"><span>Personal best</span><b>${(s.game.bestScore || 0).toLocaleString()}</b></div>
      <div class="result-tile"><span>Hero stage</span><b>${stage.id} · ${stage.name}</b></div>
      <div class="result-tile"><span>Runs played</span><b>${s.game.runs.length}</b></div>
    </div>
    <div class="table-wrap"><table class="data"><thead><tr><th>#</th><th>Score</th><th>Correct</th><th>Best streak</th><th>Stage</th><th>Date</th></tr></thead><tbody>
      ${rows.length ? rows.map((r, i) => `<tr><td>${i + 1}</td><td><b>${r.score.toLocaleString()}</b>${r.boosted ? ' <span class="pill">demo</span>' : ""}</td><td>${r.correct}/${r.total}</td><td>${r.bestStreak}</td><td>${r.stage}</td><td>${fmtDate(r.date)}</td></tr>`).join("") : `<tr><td colspan="6" class="muted">No runs yet. Head to the Fuel Quiz Arena!</td></tr>`}
    </tbody></table></div>
    <p class="small muted" style="margin-top:10px">Scores are stored on this device only. No accounts, no personal data.</p>`;
}

function openStation(id) {
  if (id === "quiz") return openQuiz({ openWheel: () => openWheel({ openQuiz: () => openStation("quiz") }) });
  if (id === "wheel") return openWheel({ openQuiz: () => openStation("quiz") });
  if (id === "locker") return openLockerRoom();
  if (id === "vault") return openVault();
  if (id === "help") return openPrep();
  if (id === "counter") return openCounter();
  if (id === "board") return openBoard();
}

// ---------------------------------------------------------------------------
// Mount
// ---------------------------------------------------------------------------
function renderGame() {
  const s = getState();
  if (isUnlocked(s)) {
    if (!campus) campus = mountCampus(slot("game"), { open: openStation });
  } else {
    const need = CONFIG.streak.daysToUnlock, days = streakDays(s);
    slot("game").innerHTML = `<div class="card locked-card"><div class="lock-badge">${icon("lock")}</div><h2>PrepPal Hero is locked</h2>
      <p class="muted">Order for 2 weeks to unlock PrepPal Campus.</p>
      <div class="progress orange" role="progressbar" aria-label="Order streak" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${days}" style="--pct:${Math.round((days / need) * 100)}%"><span></span></div>
      <p><strong>${days}/${need} days</strong> — keep ordering to unlock</p>
      <div class="row" style="justify-content:center"><a class="btn btn-primary" href="menu.html#build">Place a sample order</a>${skipButtonHTML()}</div></div>`;
  }
}

slot("stations").innerHTML = STATIONS.map((st) => `
  <button type="button" class="card station" data-open="${st.id}" style="text-align:left;font:inherit;cursor:pointer">
    <span class="card-icon">${icon(st.icon)}</span>
    <span><h3>${esc(st.name)}</h3><p>${esc(st.text)}</p></span>
  </button>`).join("");
slot("stations").addEventListener("click", (e) => {
  const b = e.target.closest("[data-open]");
  if (b && isUnlocked()) openStation(b.dataset.open);
});
slot("hud").addEventListener("click", (e) => {
  const b = e.target.closest("[data-hud]");
  if (!b) return;
  if (b.dataset.hud === "prep") openPrep();
  if (b.dataset.hud === "help") campus?.showOnboarding();
});

renderHUD();
renderGame();
hydrate(document);
onState(() => { renderHUD(); renderGame(); });
