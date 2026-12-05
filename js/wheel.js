// =============================================================================
// Prize Wheel (NFT #1: wearable clothing). Honest wheel: wedge sizes match the
// published odds, the rarity is picked BEFORE the spin with crypto RNG, then
// the wheel animates to a random point inside that rarity's wedge.
// Presenter mode can force the next rarity (demo only; off by default).
// =============================================================================

import { CONFIG } from "./config.js";
import { getState, setState } from "./state.js";
import { weightedPick, secureRandom } from "./rules.js";
import { itemsByRarity } from "./data/items.js";
import { mintClothing, countOwned, equip } from "./nft.js";
import { useSpin } from "./game-state.js";
import { openPanel, toast } from "./dialogs.js";
import { nftCardHTML } from "./cards.js";
import { shortHash } from "./chain.js";
import { burst } from "./confetti.js";
import { track } from "./metrics.js";
import { icon } from "./icons.js";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLORS = { common: "#b9c1c6", rare: "#2f6fd6", epic: "#7b3fc4", legendary: "#d9a521" };
// Visual order around the wheel (sizes still come from the odds)
const ORDER = ["common", "epic", "rare", "legendary"];

export function wedges() {
  let a = 0;
  return ORDER.map((id) => {
    const r = CONFIG.rarities.find((x) => x.id === id);
    const w = { id, name: r.name, odds: r.odds, start: a, end: a + r.odds * 360 };
    a = w.end;
    return w;
  });
}

const polar = (deg, r) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [200 + r * Math.cos(rad), 200 + r * Math.sin(rad)];
};
const arc = (a0, a1, r) => {
  const [x0, y0] = polar(a0, r), [x1, y1] = polar(a1, r);
  return `M200 200L${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z`;
};

function wheelSVG() {
  const W = wedges();
  let s = "";
  for (const w of W) {
    s += `<path d="${arc(w.start, w.end, 180)}" fill="${COLORS[w.id]}" ${w.id === "legendary" ? 'class="legend-wedge"' : ""} stroke="#fff" stroke-width="2"/>`;
    const mid = (w.start + w.end) / 2;
    if (w.odds >= 0.05) {
      const [tx, ty] = polar(mid, w.odds > 0.2 ? 118 : 140);
      const rot = mid > 180 ? mid + 90 : mid - 90;
      s += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${rot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})" fill="${w.id === "common" ? "#1f2a22" : "#fff"}" font-family="DM Sans, sans-serif" font-weight="700" font-size="${w.odds > 0.2 ? 17 : 12}">${w.name.toUpperCase()} ${Math.round(w.odds * 100)}%</text>`;
    }
  }
  // Pegs every 15°
  for (let a = 0; a < 360; a += 15) {
    const [x, y] = polar(a, 172);
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#fff" opacity=".85"/>`;
  }
  const leg = W.find((w) => w.id === "legendary");
  const [lx, ly] = polar((leg.start + leg.end) / 2, 192);
  return `<svg class="wheel-svg" viewBox="-10 -24 420 444" role="img" aria-label="Prize Wheel. Common 60%, Rare 30%, Epic 9%, Legendary 1%. Wedge sizes match the odds.">
    <circle cx="200" cy="200" r="194" fill="#1b3a28"/>
    <g class="wheel-rot" style="transform-origin:200px 200px">${s}
      <g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)})"><path d="M0 -9l2.6 5.6 6.2.7-4.6 4.2 1.3 6.1L0 14.5l-5.5 3.1 1.3-6.1-4.6-4.2 6.2-.7z" fill="#ffe08a" stroke="#8a6400" stroke-width="1"/></g>
    </g>
    <circle cx="200" cy="200" r="38" fill="#f6f4ec" stroke="#1b3a28" stroke-width="4"/>
    <text x="200" y="196" text-anchor="middle" font-family="Fredoka, DM Sans, sans-serif" font-weight="700" font-size="15" fill="#2f4a35">Prep<tspan fill="#d6794d">Pal</tspan></text>
    <text x="200" y="213" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="8" fill="#5f675f" letter-spacing="1">HERO THREADS</text>
    <path d="M200 6l-16 -26h32z" fill="#f4944e" stroke="#1b3a28" stroke-width="3" stroke-linejoin="round"/>
  </svg>`;
}

// Tiny tick sound (off by default; Demo tools → Sound)
let audioCtx = null;
function tickSound() {
  if (!getState().settings.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = 1700; g.gain.setValueAtTime(0.06, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.04);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.05);
  } catch { /* no audio */ }
}

/** Choose a rarity (forced only when Presenter mode is ON), then a landing angle inside its wedge. */
export function chooseOutcome() {
  const s = getState();
  let rarity;
  let forced = false;
  if (s.presenter.on && s.presenter.forceRarity) {
    rarity = s.presenter.forceRarity;
    forced = true;
    setState((st) => { st.presenter.forceRarity = null; });
  } else {
    rarity = weightedPick(CONFIG.rarities);
  }
  const w = wedges().find((x) => x.id === rarity);
  const margin = Math.min(0.8, (w.end - w.start) * 0.2);
  const angle = w.start + margin + secureRandom() * (w.end - w.start - margin * 2);
  return { rarity, angle, forced };
}

/**
 * @param {{openQuiz?: Function}} hooks
 */
export function openWheel({ openQuiz } = {}) {
  const { body, close } = openPanel({ label: "Prize Wheel", className: "wheel-dialog" });
  let rotation = 0;
  let spinning = false;

  function render() {
    const s = getState();
    const spins = s.game.spins || 0;
    body.innerHTML = `
      <span class="eyebrow">Prize Wheel · PrepPal Hero Threads</span>
      <h2>Spin for a wearable NFT</h2>
      <div class="wheel-wrap">
        <div class="wheel-stage">
          <div data-w="svg">${wheelSVG()}</div>
          ${spins ? "" : `<div class="wheel-lock">${icon("lock")}<div><b>Locked</b><p class="small" style="margin:4px 0 10px">Score ${CONFIG.rewards.spinThreshold}+ in the Fuel Quiz to earn a spin.</p><button class="btn btn-secondary btn-sm" type="button" data-w="quiz">Go to Fuel Quiz</button></div></div>`}
        </div>
        <div>
          <div class="row" style="align-items:baseline"><span class="spins-left" data-w="spins">${spins}</span><span>${spins === 1 ? "spin" : "spins"} available</span></div>
          <button class="btn btn-primary btn-lg" type="button" data-w="spin" ${spins ? "" : "disabled"} style="margin:12px 0">${icon("wheel")} Spin the wheel</button>
          <h3 style="font-size:1.05rem;margin-top:8px">Published odds</h3>
          <div class="table-wrap wheel-legend"><table class="data"><thead><tr><th>Rarity</th><th>Odds</th><th>Frame</th></tr></thead><tbody>
            ${CONFIG.rarities.map((r) => `<tr><td>${r.name}</td><td>${Math.round(r.odds * 100)}%</td><td><span class="lg" style="background:${COLORS[r.id]}"></span>${{ common: "Silver", rare: "Blue", epic: "Purple", legendary: "Gold, shimmer" }[r.id]}</td></tr>`).join("")}
          </tbody></table></div>
          <p class="small muted" style="margin-top:10px">${CONFIG.labels.earnedNotBought}</p>
          ${s.presenter.on && s.presenter.forceRarity ? `<div class="notice" style="margin-top:8px">${icon("info")}<p><b>Presenter mode:</b> next spin is forced to <b>${s.presenter.forceRarity}</b> (demo only).</p></div>` : ""}
        </div>
      </div>
      <div data-w="reveal" aria-live="polite" style="margin-top:20px"></div>`;
    body.querySelector(".wheel-rot").style.transform = `rotate(${rotation}deg)`;
  }

  async function spin() {
    if (spinning) return;
    if (!useSpin()) { toast("No spins left. Score 500+ in the Fuel Quiz."); return; }
    spinning = true;
    const outcome = chooseOutcome();
    track("wheel_spin", { forced: outcome.forced });
    const btn = body.querySelector('[data-w="spin"]');
    btn.disabled = true;
    body.querySelector('[data-w="spins"]').textContent = getState().game.spins;

    const rot = body.querySelector(".wheel-rot");
    const start = rotation;
    const current = ((start % 360) + 360) % 360;
    const target = (360 - outcome.angle) % 360;
    const delta = ((target - current) % 360 + 360) % 360 + CONFIG.wheel.minRotations * 360;
    const end = start + delta;
    const dur = reduced() ? 300 : CONFIG.wheel.spinMs;
    await new Promise((resolve) => {
      const t0 = performance.now();
      let lastPeg = Math.floor(start / 15);
      const frame = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - k, 4);
        rotation = start + delta * e;
        rot.style.transform = `rotate(${rotation}deg)`;
        const peg = Math.floor(rotation / 15);
        if (peg !== lastPeg) { lastPeg = peg; tickSound(); }
        if (k < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
    rotation = end;

    // Pick the item uniformly within the tier, then reveal + mint
    const pool = itemsByRarity(outcome.rarity);
    const item = pool[Math.floor(secureRandom() * pool.length)];
    await reveal(item, outcome);
    spinning = false;
  }

  async function reveal(item, outcome) {
    const host = body.querySelector('[data-w="reveal"]');
    const preview = { name: item.name, rarity: item.rarity, itemId: item.id, kind: "clothing", tokenId: "" };
    host.innerHTML = `
      <div class="grid grid-2" style="align-items:center">
        <div class="flip" data-w="flip"><div class="flip-inner">
          <div class="flip-face flip-front">?</div>
          <div class="flip-face flip-back">${nftCardHTML(preview, { button: false })}</div>
        </div></div>
        <div data-w="mint">
          <p class="eyebrow" style="margin-bottom:6px">${outcome.rarity.toUpperCase()}${outcome.forced ? " · forced (Presenter mode)" : ""}</p>
          <h3 style="font-size:1.6rem">${item.name}</h3>
          <div class="minting"><span class="spinner"></span> Minting to PrepPal Chain…</div>
        </div>
      </div>`;
    requestAnimationFrame(() => setTimeout(() => host.querySelector('[data-w="flip"]').classList.add("flipped"), 80));
    if (outcome.rarity === "epic") burst({ kind: "epic" });
    if (outcome.rarity === "legendary") burst({ kind: "legendary", count: 220, ms: 3200 });

    const [nft] = await Promise.all([mintClothing(item.id, { source: "wheel" }), new Promise((r) => setTimeout(r, reduced() ? 300 : CONFIG.wheel.mintingMs))]);
    host.querySelector(".flip-back").innerHTML = nftCardHTML(nft, { button: false });
    const owned = countOwned(item.id);
    host.querySelector('[data-w="mint"]').innerHTML = `
      <p class="eyebrow" style="margin-bottom:6px">${outcome.rarity.toUpperCase()} · Minted ✓</p>
      <h3 style="font-size:1.6rem">${item.name}</h3>
      <p>${owned > 1 ? `You now own <b>${owned}× ${item.name}</b>.` : "Added to your Locker."} Edition <b>#${String(nft.edition).padStart(4, "0")} of ${nft.maxSupply.toLocaleString()}</b>.</p>
      ${item.perk ? `<div class="notice" style="margin-bottom:10px">${icon("sparkle")}<p><b>${item.perk}</b></p></div>` : ""}
      <div class="receipt"><dl><dt>Token ID</dt><dd><code>${nft.tokenId}</code></dd><dt>Tx hash</dt><dd><a href="chain.html#${nft.txHash}"><code>${shortHash(nft.txHash)}</code></a></dd><dt>Block</dt><dd><code>MINT_CLOTHING</code></dd></dl></div>
      <div class="row" style="margin-top:12px">
        <button class="btn btn-primary" type="button" data-w="equip" data-token="${nft.tokenId}">${icon("hanger")} Equip now</button>
        <a class="btn btn-ghost" href="locker.html#${nft.tokenId}">View in Locker</a>
        <a class="btn btn-ghost" href="chain.html#${nft.txHash}">View on PrepPal Chain</a>
      </div>
      ${getState().game.spins ? `<button class="btn btn-secondary" type="button" data-w="again" style="margin-top:10px">${icon("wheel")} Spin again (${getState().game.spins} left)</button>` : ""}`;
    body.querySelector('[data-w="spins"]').textContent = getState().game.spins;
    const btn = body.querySelector('[data-w="spin"]');
    btn.disabled = !getState().game.spins;
  }

  body.addEventListener("click", (e) => {
    const t = e.target.closest("[data-w]");
    if (!t) return;
    const k = t.dataset.w;
    if (k === "spin" || k === "again") spin();
    if (k === "quiz") { close(); openQuiz?.(); }
    if (k === "equip") { equip(t.dataset.token); toast("Equipped ✓ Check your hero!"); t.textContent = "Equipped ✓"; t.disabled = true; }
  });

  render();
  return { close };
}
