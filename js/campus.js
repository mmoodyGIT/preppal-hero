// =============================================================================
// PrepPal Campus: a top-down map you can walk around (WASD/arrows, click/tap to
// move, on-screen D-pad on touch). Walk up to a station and press E (or tap
// Enter) to open it. A "Go to" row offers the same stations as buttons.
// =============================================================================

import { CONFIG } from "./config.js";
import { getState, setState, onState } from "./state.js";
import { STATIONS } from "./data/stations.js";
import { avatarSVG, STAGE_PARAMS } from "./avatar.js";
import { equippedItems } from "./nft.js";
import { icon } from "./icons.js";

// Map positions (viewBox 0 0 1000 600). door = where you stand to enter.
const LAYOUT = {
  locker: { x: 165, y: 120, w: 170, h: 96, color: "#7b5ea7", roof: "#5d4385", emoji: "🧥" },
  quiz: { x: 500, y: 100, w: 240, h: 112, color: "#244b35", roof: "#1b3a28", emoji: "🧠" },
  wheel: { x: 835, y: 120, w: 170, h: 96, color: "#d9a521", roof: "#a37a0e", emoji: "🎡" },
  board: { x: 870, y: 330, w: 140, h: 86, color: "#3b6ea8", roof: "#2b5384", emoji: "📜" },
  vault: { x: 790, y: 500, w: 170, h: 90, color: "#5f675f", roof: "#3f4740", emoji: "🏆" },
  counter: { x: 500, y: 505, w: 200, h: 90, color: "#f4944e", roof: "#cc6619", emoji: "🛒" },
  help: { x: 170, y: 470, w: 170, h: 90, color: "#2f7d74", roof: "#1f5a53", emoji: "💬" },
};
for (const k of Object.keys(LAYOUT)) {
  const L = LAYOUT[k];
  L.door = { x: L.x, y: k === "counter" || k === "vault" || k === "help" ? L.y - L.h / 2 - 26 : L.y + L.h / 2 + 30 };
  if (k === "board") L.door = { x: L.x - L.w / 2 - 30, y: L.y };
}

const NEAR = 62;
const SPEED = 280; // map units per second
const BOUNDS = { x0: 30, x1: 970, y0: 70, y1: 585 };

function tree(x, y, r = 22) {
  return `<g><circle cx="${x + 3}" cy="${y + 5}" r="${r}" fill="rgba(0,0,0,.08)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#5f9a45"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.55}" fill="#78b05a"/></g>`;
}
function table(x, y) {
  return `<g><rect x="${x - 26}" y="${y - 12}" width="52" height="24" rx="5" fill="#c9a77a"/><rect x="${x - 30}" y="${y - 22}" width="60" height="6" rx="3" fill="#a9865a"/><rect x="${x - 30}" y="${y + 16}" width="60" height="6" rx="3" fill="#a9865a"/></g>`;
}
function stand(x, y, label, color) {
  return `<g><rect x="${x - 34}" y="${y - 18}" width="68" height="36" rx="5" fill="#fff8ec" stroke="#d9cdb4"/>
    <path d="M${x - 40} ${y - 18}h80l-6 -16h-68z" fill="${color}"/><path d="M${x - 40} ${y - 18}h80" stroke="#fff" stroke-width="2" stroke-dasharray="8 8"/>
    <text x="${x}" y="${y + 5}" text-anchor="middle" font-family="Fredoka, DM Sans, sans-serif" font-weight="700" font-size="12" fill="#2f4a35">${label}</text></g>`;
}

function stationSVG(st) {
  const L = LAYOUT[st.id];
  const x0 = L.x - L.w / 2, y0 = L.y - L.h / 2;
  return `<g class="station" data-station="${st.id}">
    <ellipse class="glow" cx="${L.door.x}" cy="${L.door.y}" rx="46" ry="16" fill="#ffd23f" opacity=".0"/>
    <g class="station-hit bldg" data-go="${st.id}">
      <rect x="${x0 + 6}" y="${y0 + 8}" width="${L.w}" height="${L.h}" rx="14" fill="rgba(0,0,0,.10)"/>
      <rect x="${x0}" y="${y0}" width="${L.w}" height="${L.h}" rx="14" fill="${L.color}"/>
      <rect x="${x0}" y="${y0}" width="${L.w}" height="22" rx="11" fill="${L.roof}"/>
      <text x="${L.x}" y="${L.y + 8}" text-anchor="middle" font-size="${st.id === "quiz" ? 34 : 28}">${L.emoji}</text>
      <rect x="${L.x - Math.min(L.w / 2 - 6, st.name.length * 4.6 + 12)}" y="${y0 + L.h - 26}" width="${Math.min(L.w - 12, st.name.length * 9.2 + 24)}" height="20" rx="10" fill="#fdf8ee"/>
      <text x="${L.x}" y="${y0 + L.h - 12}" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="12.5" fill="#1b3a28">${st.name}</text>
    </g>
    <rect x="${L.door.x - 14}" y="${L.door.y - 5}" width="28" height="10" rx="5" fill="#d8c9a6" opacity=".9"/>
  </g>`;
}

function mapSVG() {
  return `<svg class="campus-svg" viewBox="0 0 1000 600" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><pattern id="grass" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#dfe9d4"/><path d="M8 12l2 -5 2 5M28 30l2 -5 2 5" stroke="#c6d8b6" stroke-width="1.4" fill="none"/></pattern></defs>
    <rect width="1000" height="600" fill="url(#grass)"/>
    <g fill="none" stroke="#efe6d2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M165 200 Q 300 330 500 330 T 835 200" stroke-width="44"/>
      <path d="M500 170 V 460" stroke-width="44"/>
      <path d="M170 420 Q 300 330 500 330 T 790 450" stroke-width="44"/>
      <path d="M500 330 H 830" stroke-width="40"/>
    </g>
    <circle cx="500" cy="330" r="74" fill="#efe6d2"/>
    <circle cx="500" cy="330" r="46" fill="#cfe3ef" stroke="#b5cdb0" stroke-width="6"/>
    <circle cx="500" cy="330" r="16" fill="#e8f3fa"/>
    <text x="500" y="408" text-anchor="middle" font-family="Fredoka, DM Sans, sans-serif" font-weight="700" font-size="15" fill="#2f4a35">Prep<tspan fill="#d6794d">Pal</tspan> Plaza</text>
    ${tree(60, 300)}${tree(95, 250, 18)}${tree(330, 230, 18)}${tree(670, 230, 18)}${tree(940, 470, 20)}${tree(330, 520, 16)}${tree(655, 560, 18)}${tree(955, 230, 16)}${tree(50, 560, 18)}
    ${table(330, 420)}${table(670, 420)}
    ${stand(305, 300, "PrepPal", "#244b35")}${stand(695, 300, "Fresh Bowls", "#f4944e")}
    ${STATIONS.map(stationSVG).join("")}
    <g class="me" data-me></g>
  </svg>`;
}

/**
 * Mount the campus.
 * @param {HTMLElement} host
 * @param {{ open: (stationId: string) => void }} handlers
 */
export function mountCampus(host, { open }) {
  host.innerHTML = `
    <div class="campus" tabindex="0" role="application" aria-label="PrepPal Campus map. Use the arrow keys or W A S D to walk. Press E to enter a station. Or use the Go to buttons below.">
      ${mapSVG()}
      <div class="campus-prompt" hidden aria-live="polite"><span data-c="prompt-text"></span><button class="btn btn-primary" type="button" data-c="enter">Enter</button></div>
      <div class="dpad" aria-label="Movement pad">
        <button type="button" data-dir="up" aria-label="Walk up">${icon("arrowRight").replace("<svg", '<svg style="transform:rotate(-90deg)"')}</button>
        <button type="button" data-dir="left" aria-label="Walk left">${icon("arrowLeft")}</button>
        <button type="button" data-dir="right" aria-label="Walk right">${icon("arrowRight")}</button>
        <button type="button" data-dir="down" aria-label="Walk down">${icon("arrowRight").replace("<svg", '<svg style="transform:rotate(90deg)"')}</button>
      </div>
      <div class="onboard" hidden data-c="onboard"></div>
    </div>
    <div class="travel" role="group" aria-label="Go to a station"><span class="muted">Go to:</span>
      ${STATIONS.map((s) => `<button type="button" class="chip" data-go="${s.id}">${LAYOUT[s.id].emoji} ${s.name}</button>`).join("")}
    </div>`;

  const root = host.querySelector(".campus");
  const svg = root.querySelector("svg");
  const me = svg.querySelector("[data-me]");
  const prompt = root.querySelector(".campus-prompt");
  const pos = { x: 500, y: 420 };
  const keys = new Set();
  let target = null;      // {x,y}
  let targetStation = null;
  let nearStation = null;
  let last = performance.now();
  let raf = 0;
  let paused = false;

  const drawMe = () => {
    const s = getState();
    const stage = s.game.bestStage || 1;
    me.innerHTML = `<g class="bob"><svg x="-32" y="-86" width="64" height="84" viewBox="0 0 200 260" overflow="visible">${avatarSVG(STAGE_PARAMS[stage], s.avatar, equippedItems(), stage).replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")}</svg></g>`;
  };
  drawMe();
  onState(drawMe);

  const place = () => me.setAttribute("transform", `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`);
  place();

  function updateNear() {
    let best = null, bestD = Infinity;
    for (const s of STATIONS) {
      const d = Math.hypot(LAYOUT[s.id].door.x - pos.x, LAYOUT[s.id].door.y - pos.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    const near = bestD < NEAR ? best : null;
    if (near?.id !== nearStation?.id) {
      nearStation = near;
      svg.querySelectorAll(".station").forEach((g) => g.classList.toggle("near", g.dataset.station === near?.id));
      prompt.hidden = !near;
      if (near) root.querySelector('[data-c="prompt-text"]').innerHTML = `${matchMedia("(pointer: coarse)").matches ? "Tap" : "Press <kbd>E</kbd> or tap"} to enter <b>${near.name}</b>`;
    }
  }

  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    let dx = 0, dy = 0;
    if (!paused) {
      if (keys.has("left")) dx -= 1;
      if (keys.has("right")) dx += 1;
      if (keys.has("up")) dy -= 1;
      if (keys.has("down")) dy += 1;
      if (dx || dy) { target = null; targetStation = null; }
      else if (target) {
        const tx = target.x - pos.x, ty = target.y - pos.y, d = Math.hypot(tx, ty);
        if (d < 4) {
          target = null;
          if (targetStation) { const id = targetStation; targetStation = null; updateNear(); open(id); }
        } else { dx = tx / d; dy = ty / d; }
      }
      const len = Math.hypot(dx, dy) || 1;
      if (dx || dy) {
        pos.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, pos.x + (dx / len) * SPEED * dt));
        pos.y = Math.max(BOUNDS.y0, Math.min(BOUNDS.y1, pos.y + (dy / len) * SPEED * dt));
        place();
        updateNear();
      }
    }
    me.classList.toggle("walking", !!(dx || dy));
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  const KEYMAP = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down" };
  const busy = (e) => document.querySelector("dialog[open]") || e.target.closest?.("input, textarea, select, .prep-panel");
  window.addEventListener("keydown", (e) => {
    if (busy(e) || paused) return;
    if (KEYMAP[e.key] && !e.shiftKey) { keys.add(KEYMAP[e.key]); e.preventDefault(); }
    if ((e.key === "e" || e.key === "E") && nearStation) { e.preventDefault(); open(nearStation.id); }
  });
  window.addEventListener("keyup", (e) => { if (KEYMAP[e.key]) keys.delete(KEYMAP[e.key]); });
  window.addEventListener("blur", () => keys.clear());

  // Click / tap to move (or walk to a station and enter)
  const toMap = (evt) => {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  };
  svg.addEventListener("click", (e) => {
    if (paused) return;
    const st = e.target.closest("[data-go]");
    if (st) goTo(st.dataset.go);
    else { const p = toMap(e); target = { x: Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, p.x)), y: Math.max(BOUNDS.y0, Math.min(BOUNDS.y1, p.y)) }; targetStation = null; }
    root.focus({ preventScroll: true });
  });
  function goTo(id) {
    const L = LAYOUT[id];
    target = { ...L.door };
    targetStation = id;
  }
  host.querySelector(".travel").addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) goTo(b.dataset.go);
  });
  root.querySelector('[data-c="enter"]').addEventListener("click", () => nearStation && open(nearStation.id));

  // D-pad: hold to walk
  root.querySelectorAll(".dpad [data-dir]").forEach((b) => {
    const dir = b.dataset.dir;
    const on = (e) => { e.preventDefault(); keys.add(dir); };
    const off = () => keys.delete(dir);
    b.addEventListener("pointerdown", on);
    b.addEventListener("pointerup", off);
    b.addEventListener("pointerleave", off);
    b.addEventListener("pointercancel", off);
  });

  // ---- Onboarding (3 steps, first visit) ----
  const steps = [
    { t: "Welcome to PrepPal Campus 👋", p: "Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys, click anywhere on the map, or use the pad on a phone." },
    { t: "Head to the Fuel Quiz Arena first", p: "It's the big green building at the top. Answer 10 quick nutrition questions and watch your hero power up." },
    { t: "Win wearable NFTs and 15% off", p: `Score <b>${CONFIG.rewards.spinThreshold}+</b> for a Prize Wheel spin and new threads. Hit <b>${CONFIG.rewards.heroThreshold.toLocaleString()}+</b> for a Hero Pass you can redeem with Prep. Everything is <span class="sim-badge">SIMULATED</span>` },
  ];
  const ob = root.querySelector('[data-c="onboard"]');
  function showOnboarding(i = 0) {
    paused = true;
    ob.hidden = false;
    const s = steps[i];
    ob.innerHTML = `<div class="onboard-card" role="dialog" aria-modal="true" aria-labelledby="ob-t"><span class="q-meta">Step ${i + 1} of 3 · about 30 seconds</span>
      <h2 id="ob-t">${s.t}</h2><p>${s.p}</p><div class="onboard-dots">${steps.map((_, j) => `<i class="${j === i ? "on" : ""}"></i>`).join("")}</div>
      <div class="row"><button class="btn btn-primary" type="button" data-ob="next">${i < 2 ? "Next" : "Let's play"}</button><button class="link-btn" type="button" data-ob="skip">Skip</button></div></div>`;
    ob.querySelector('[data-ob="next"]').focus();
    ob.onclick = (e) => {
      const b = e.target.closest("[data-ob]");
      if (!b) return;
      if (b.dataset.ob === "next" && i < 2) showOnboarding(i + 1);
      else endOnboarding();
    };
  }
  function endOnboarding() {
    ob.hidden = true;
    paused = false;
    setState((s) => { s.game.onboardingDone = true; });
    root.focus({ preventScroll: true });
  }
  if (!getState().game.onboardingDone) showOnboarding(0);

  return {
    showOnboarding: () => showOnboarding(0),
    pause: (v) => { paused = v; keys.clear(); },
    destroy: () => cancelAnimationFrame(raf),
  };
}
