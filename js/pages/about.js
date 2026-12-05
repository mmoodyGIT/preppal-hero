// How It Works (for instructor): journey, demo path, simulated features, rules, odds, rationale, Prep, credits.
import { CONFIG } from "../config.js";
import { mountShell, esc, $ } from "../ui.js";
import { icon } from "../icons.js";
import { maxPossibleScore } from "../rules.js";

mountShell("about");
const slot = (n) => $(`[data-slot="${n}"]`);
const li = (t, i = "check") => `<li>${icon(i)}<span>${t}</span></li>`;
const q = CONFIG.quiz;
const r = CONFIG.rewards;

slot("journey").innerHTML = [
  ["Discover PrepPal", "The home page sells the core promise, \"Your week, prepped.\", and introduces PrepPal Hero."],
  ["Build a weekly box", "Pick Lite, Standard, or Athlete, fill your meals, add extras, and place a sample order."],
  ["Keep a 14-day streak", "Each order adds a streak day. The demo starts at 9/14 with pre-filled history."],
  ["Unlock PrepPal Hero", "Day 14 unlocks the game and mints an access pass on PrepPal Chain (ACCESS_PASS_MINT)."],
  ["Play the Fuel Quiz", "Walk PrepPal Campus to the arena. Correct answers power your avatar up through 5 stages."],
  ["Spin for wearable NFTs", `A run of ${r.spinThreshold}+ earns a Prize Wheel spin. Each spin mints a clothing NFT (MINT_CLOTHING).`],
  ["Earn the Hero Pass", `A run of ${r.heroThreshold.toLocaleString()}+ mints a 15%-off discount NFT (MINT_DISCOUNT).`],
  ["Redeem with Prep", "Prep validates the pass on-chain, builds an order, applies 15%, and writes a REDEEM block."],
  ["Come back for more", "The order adds a streak day, and Prep nudges you to beat your best score."],
].map(([h, p]) => `<li><div><h3>${h}</h3><p>${p}</p></div></li>`).join("");

slot("demo-path").innerHTML = [
  ["Home: point out the Hero loop and the SIMULATED labels", "5s"],
  ["My Orders: ⏩ Skip to Day 14, then the unlock modal", "8s"],
  ["Play: walk to the Fuel Quiz Arena and answer a few questions", "12s"],
  ["Demo tools: set score to 1,000 and watch the avatar hit PrepPal Hero", "8s"],
  ["Prize Wheel: force Legendary (Presenter mode) and reveal the Golden Spatula Cape", "10s"],
  ["Locker: Redeem with Prep, confirm the 15%-off order", "10s"],
  ["PrepPal Chain: Verify Integrity, then run the Tamper Demo", "7s"],
].map(([t, s]) => `<li>${t}<span>~${s}</span></li>`).join("");

slot("simulated").innerHTML = [
  "Orders, prices, payments, and delivery. Nothing is charged, cooked, or delivered",
  "The 14-day order streak, including the pre-filled demo history",
  "Your PrepPal Wallet: a random address with no keys or seed phrase",
  "PrepPal Chain: a real SHA-256 hash-linked ledger, but stored only in your browser",
  "All NFTs (clothing and Hero Pass), edition numbers, and max supplies",
  "The Hero Pass discount and the Legendary cape's real-world perk",
  "Leaderboard and metrics: data from this device only",
].map((t) => li(t, "info")).join("");

slot("rules").innerHTML = [
  `A run is <b>${q.questionsPerRun} questions</b> drawn from a bank of 45+ nutrition and healthy-habit questions`,
  `Each question has a <b>${q.secondsPerQuestion}-second</b> timer. Number keys 1–4 answer`,
  `Correct: <b>+${q.pointsCorrect}</b> plus a speed bonus up to <b>+${q.maxSpeedBonus}</b>`,
  `Streaks: 3 in a row = <b>×1.5</b>, 5 in a row = <b>×2</b>. A miss or timeout resets the streak`,
  `Max score is <b>${maxPossibleScore().toLocaleString()}</b>, so ${r.heroThreshold.toLocaleString()} is hard but reachable`,
  `<b>${r.spinThreshold}+</b> earns 1 Prize Wheel spin. <b>${r.heroThreshold.toLocaleString()}+</b> earns the Hero Pass (first time, or when you beat your best; one active at a time)`,
  "Questions test knowledge only. They never ask about your weight, body, diet history, or health",
].map((t) => li(t)).join("");

slot("stages").innerHTML = `<thead><tr><th>Stage</th><th>Points</th></tr></thead><tbody>${CONFIG.stages
  .map((s, i) => {
    const next = CONFIG.stages[i + 1];
    return `<tr><td>${s.id}. ${esc(s.name)}</td><td>${s.min.toLocaleString()}${next ? `–${(next.min - 1).toLocaleString()}` : "+"}</td></tr>`;
  })
  .join("")}</tbody>`;

slot("odds").innerHTML = `<thead><tr><th>Rarity</th><th>Odds</th><th>Max supply / item</th></tr></thead><tbody>${CONFIG.rarities
  .map((x) => `<tr><td>${x.name}</td><td>${Math.round(x.odds * 100)}%</td><td>${x.maxSupply.toLocaleString()}</td></tr>`)
  .join("")}</tbody>`;

slot("why").innerHTML = [
  "<b>Provable rarity:</b> published odds and max supply, and every mint is on the ledger with an edition number",
  "<b>Verified ownership:</b> anyone can check which wallet owns a token",
  "<b>One-time redemption:</b> a redeemed Hero Pass is marked on-chain, so it can't be reused or copied",
  "<b>Tamper-evident:</b> change one old record and every hash after it breaks. The Tamper Demo on PrepPal Chain shows this live",
  "<b>Marketing value:</b> collectible threads give students a reason to come back, and the Hero Pass turns play into a real order",
].map((t) => li(t, "shield")).join("");

slot("prep-can").innerHTML = CONFIG.prep.can.map((t) => li(esc(t))).join("");
slot("prep-limits").innerHTML = CONFIG.prep.limits.map((t) => li(esc(t), "close")).join("");

const fb = slot("feedback-card");
if (CONFIG.feedbackFormUrl) {
  fb.innerHTML = `<h2 style="font-size:1.4rem">Helping us test?</h2><p class="muted">Tell us what worked and what didn't. It takes about 2 minutes.</p>
    <a class="btn btn-primary" href="${esc(CONFIG.feedbackFormUrl)}" target="_blank" rel="noopener">Give feedback ${icon("external")}</a>`;
} else {
  fb.hidden = true;
}

slot("team").innerHTML = CONFIG.team.map((m) => li(`<b>${esc(m.name)}</b>, ${esc(m.role)}`)).join("");
slot("ai-tools").innerHTML = CONFIG.aiToolsUsed.map((t) => li(`<b>${esc(t.tool)}</b>: ${esc(t.use)}`, "sparkle")).join("");

const rows = CONFIG.improvementsFromTesting;
slot("improvements").innerHTML = `<thead><tr><th>Issue / feedback</th><th>Improvement made</th><th>Outcome / retest</th></tr></thead><tbody>${
  rows.length
    ? rows.map((x) => `<tr><td>${esc(x.issue)}</td><td>${esc(x.improvement)}</td><td>${esc(x.outcome)}</td></tr>`).join("")
    : `<tr><td colspan="3" class="muted">Add rows after testing in <code>js/config.js</code> → <code>improvementsFromTesting</code>.</td></tr>`
}</tbody>`;
