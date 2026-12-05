// =============================================================================
// The PrepPal Hero avatar: a parametric, layered, comic-style SVG.
// Body numbers (shoulder width, arm thickness, chest, posture, head tilt, eye
// openness, aura) change with the 5 ENERGY stages, and every clothing layer is
// drawn from the same numbers so it fits at every stage.
// Stage changes tween over 600 ms (instant with reduced motion).
// =============================================================================

import { CONFIG } from "./config.js";
import { WARDROBE, BASE, emblem } from "./wardrobe.js";

const f = (n) => Number(n).toFixed(1);
let uidN = 0;

// ---------------------------------------------------------------------------
// Free customization (always available)
// ---------------------------------------------------------------------------
export const LOOK_OPTIONS = {
  skin: ["#f6d7c3", "#eac0a0", "#d9a27e", "#b97c56", "#8d5a3b", "#5e3a26", "#3f271a"],
  hairStyle: ["Short crop", "Curls", "Long", "Spiky"],
  hairColor: ["#2b2321", "#5a3a24", "#d9b26a", "#a5482a", "#2f7d74"],
  hairColorNames: ["Black", "Brown", "Blonde", "Red", "Teal"],
  outfit: ["#3c6249", "#f4944e", "#3b6ea8", "#7b5ea7", "#efe6d2"],
  outfitNames: ["PrepPal green", "Citrus", "Blue", "Purple", "Cream"],
};

// ---------------------------------------------------------------------------
// Stage parameters (energy framing; no body-shape words anywhere)
// ---------------------------------------------------------------------------
export const STAGE_PARAMS = {
  1: { shoulder: 27, arm: 7.5, chest: 0, slouch: 1, headTilt: 7, eyes: 0.28, smile: -0.25, bags: 1, aura: 0, muscle: 0, sparks: 0, hero: 0, armOut: 3, sat: 0.55 },
  2: { shoulder: 30, arm: 8.5, chest: 0.2, slouch: 0.45, headTilt: 3, eyes: 0.85, smile: 0.35, bags: 0.3, aura: 0, muscle: 0.1, sparks: 0, hero: 0, armOut: 6, sat: 0.85 },
  3: { shoulder: 34, arm: 10.5, chest: 0.45, slouch: 0, headTilt: 0, eyes: 1, smile: 0.72, bags: 0, aura: 0.12, muscle: 0.45, sparks: 0, hero: 0, armOut: 8, sat: 1 },
  4: { shoulder: 39, arm: 13.5, chest: 0.75, slouch: -0.2, headTilt: 0, eyes: 1, smile: 0.92, bags: 0, aura: 0.45, muscle: 0.8, sparks: 1, hero: 0, armOut: 12, sat: 1 },
  5: { shoulder: 44, arm: 16, chest: 1, slouch: -0.35, headTilt: -2, eyes: 1, smile: 1, bags: 0, aura: 1, muscle: 1, sparks: 1, hero: 1, armOut: 16, sat: 1 },
};

const lerp = (a, b, t) => a + (b - a) * t;
const lerpPt = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

export function lerpParams(a, b, t) {
  const out = {};
  for (const k of Object.keys(b)) out[k] = lerp(a[k] ?? b[k], b[k], t);
  return out;
}

// ---------------------------------------------------------------------------
// Geometry: every layer reads from this
// ---------------------------------------------------------------------------
export function geometry(p) {
  const cx = 100;
  const headR = 23;
  const headY = 60 + p.slouch * 9;
  const headX = cx + p.headTilt * 0.35;
  const shoulderY = 98 + p.slouch * 7;
  const sh = p.shoulder;
  const hipY = 170;
  const waist = 19 + p.chest * 4;
  const chestOut = p.chest * 5;
  const legW = 12 + p.muscle * 3;
  const legGap = 3 + p.hero * 5;
  const footY = 236;
  const armT = p.arm;

  const torso = `M${f(cx - sh)} ${f(shoulderY + armT * 0.3)}C${f(cx - sh - chestOut)} ${f(shoulderY + 24)} ${f(cx - waist - 2)} ${f(hipY - 28)} ${f(cx - waist)} ${f(hipY)}L${f(cx + waist)} ${f(hipY)}C${f(cx + waist + 2)} ${f(hipY - 28)} ${f(cx + sh + chestOut)} ${f(shoulderY + 24)} ${f(cx + sh)} ${f(shoulderY + armT * 0.3)}Q${f(cx + sh - 2)} ${f(shoulderY - 6)} ${f(cx + sh - 12)} ${f(shoulderY - 6)}L${f(cx - sh + 12)} ${f(shoulderY - 6)}Q${f(cx - sh + 2)} ${f(shoulderY - 6)} ${f(cx - sh)} ${f(shoulderY + armT * 0.3)}Z`;

  const arm = (side) => {
    const joint = { x: cx + side * (sh - armT * 0.55), y: shoulderY + armT * 0.6 };
    const straightHand = { x: cx + side * (sh + p.armOut * 0.45), y: shoulderY + 74 };
    const heroHand = { x: cx + side * (waist + 4), y: hipY - 10 };
    const straightElbow = { x: (joint.x + straightHand.x) / 2 + side * 2.5, y: (joint.y + straightHand.y) / 2 };
    const heroElbow = { x: cx + side * (sh + 17 + armT * 0.5), y: shoulderY + 40 };
    return { side, joint, elbow: lerpPt(straightElbow, heroElbow, p.hero), hand: lerpPt(straightHand, heroHand, p.hero) };
  };

  return {
    cx, headR, headY, headX, shoulderY, sh, hipY, waist, legW, footY, armT, torso,
    lLegX: cx - legGap - legW,
    rLegX: cx + legGap,
    lArm: arm(-1),
    rArm: arm(1),
  };
}

// ---------------------------------------------------------------------------
// Body parts
// ---------------------------------------------------------------------------
function arms(g, p, skin) {
  let s = "";
  for (const a of [g.lArm, g.rArm]) {
    s += `<path d="M${f(a.joint.x)} ${f(a.joint.y)}L${f(a.elbow.x)} ${f(a.elbow.y)}L${f(a.hand.x)} ${f(a.hand.y)}" stroke="${skin}" stroke-width="${f(g.armT * 2)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    if (p.muscle > 0.05) {
      // Comic biceps bulge
      const mx = lerp(a.joint.x, a.elbow.x, 0.5), my = lerp(a.joint.y, a.elbow.y, 0.5);
      const dx = a.elbow.x - a.joint.x, dy = a.elbow.y - a.joint.y, len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * a.side * -1, ny = (dx / len) * a.side * -1;
      const off = g.armT * 0.45 * p.muscle;
      s += `<circle cx="${f(mx + nx * off)}" cy="${f(my + ny * off)}" r="${f(g.armT * (0.8 + 0.42 * p.muscle))}" fill="${skin}"/>`;
    }
  }
  return s;
}

function hands(g, skin) {
  return [g.lArm, g.rArm].map((a) => `<circle cx="${f(a.hand.x)}" cy="${f(a.hand.y)}" r="${f(g.armT * 0.95 + 1)}" fill="${skin}"/>`).join("");
}

function hairBack(g, style, color) {
  if (style !== 2) return "";
  const { headX: x, headY: y, headR: r } = g;
  return `<path d="M${f(x - r - 3)} ${f(y - 4)}Q${f(x - r - 6)} ${f(y + 30)} ${f(x - r + 4)} ${f(y + 34)}H${f(x + r - 4)}Q${f(x + r + 6)} ${f(y + 30)} ${f(x + r + 3)} ${f(y - 4)}Z" fill="${color}"/>`;
}

function hairFront(g, style, color) {
  const { headX: x, headY: y, headR: r } = g;
  const cap = `<path d="M${f(x - r - 1)} ${f(y - 1)}Q${f(x - r - 2)} ${f(y - r - 6)} ${f(x)} ${f(y - r - 5)}Q${f(x + r + 2)} ${f(y - r - 6)} ${f(x + r + 1)} ${f(y - 1)}Q${f(x + r * 0.6)} ${f(y - 14)} ${f(x - 2)} ${f(y - 13)}Q${f(x - r * 0.7)} ${f(y - 12)} ${f(x - r - 1)} ${f(y - 1)}Z" fill="${color}"/>`;
  if (style === 1) {
    let c = "";
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (1.02 + (i / 8) * 0.96);
      c += `<circle cx="${f(x + Math.cos(a) * (r - 1))}" cy="${f(y - 2 + Math.sin(a) * (r - 1))}" r="8.5" fill="${color}"/>`;
    }
    return c + `<circle cx="${f(x - 6)}" cy="${f(y - r + 1)}" r="9" fill="${color}"/><circle cx="${f(x + 7)}" cy="${f(y - r + 2)}" r="9" fill="${color}"/>`;
  }
  if (style === 3) {
    let spikes = "";
    for (let i = -2; i <= 2; i++) spikes += `<path d="M${f(x + i * 8 - 6)} ${f(y - r + 4)}l${f(4 + i)} -13l8 13z" fill="${color}"/>`;
    return cap + spikes;
  }
  return cap;
}

function face(g, p) {
  const { headX: x, headY: y } = g;
  const ink = "#2b2321";
  let s = "";
  // Brows: droopy when tired, confident when fueled
  const browTilt = lerp(-3, 2.5, Math.min(1, Math.max(0, p.smile)));
  s += `<path d="M${f(x - 12)} ${f(y - 8 + browTilt * 0.4)}l7 ${f(-browTilt)}M${f(x + 12)} ${f(y - 8 + browTilt * 0.4)}l-7 ${f(-browTilt)}" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`;
  for (const side of [-1, 1]) {
    const ex = x + side * 8, ey = y + 1;
    const ry = Math.max(0.7, 3.6 * p.eyes);
    s += `<ellipse cx="${f(ex)}" cy="${f(ey)}" rx="3.1" ry="${f(ry)}" fill="${ink}"/>`;
    if (p.eyes > 0.65) s += `<circle cx="${f(ex + 1)}" cy="${f(ey - 1.2)}" r="1" fill="#fff"/>`;
    if (p.eyes < 0.6) s += `<path d="M${f(ex - 4)} ${f(ey - ry - 0.5)}h8" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`;
    if (p.bags > 0.05) s += `<path d="M${f(ex - 3.5)} ${f(ey + 4.2)}q3.5 2.6 7 0" stroke="rgba(110,70,90,${f(0.55 * p.bags)})" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  }
  const my = y + 11;
  if (p.smile > 0.82) {
    s += `<path d="M${f(x - 8)} ${f(my - 1)}Q${f(x)} ${f(my + 9)} ${f(x + 8)} ${f(my - 1)}Z" fill="#7a2e2e"/><path d="M${f(x - 7)} ${f(my - 0.6)}h14v2.2h-14z" fill="#fff"/>`;
  } else {
    s += `<path d="M${f(x - 6)} ${f(my)}Q${f(x)} ${f(my + p.smile * 7)} ${f(x + 6)} ${f(my)}" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  }
  if (p.smile > 0.3) s += `<circle cx="${f(x - 13)}" cy="${f(y + 7)}" r="3" fill="#f08c74" opacity="${f(0.35 * p.smile)}"/><circle cx="${f(x + 13)}" cy="${f(y + 7)}" r="3" fill="#f08c74" opacity="${f(0.35 * p.smile)}"/>`;
  return s;
}

function effectsBack(g, p, id) {
  if (p.aura < 0.02) return "";
  return `<defs><radialGradient id="${id}aura"><stop offset="0" stop-color="#9df0a8" stop-opacity=".95"/><stop offset=".55" stop-color="#5fd17a" stop-opacity=".45"/><stop offset="1" stop-color="#5fd17a" stop-opacity="0"/></radialGradient></defs>
    <ellipse class="aura" cx="100" cy="150" rx="${f(70 + p.aura * 22)}" ry="${f(98 + p.aura * 22)}" fill="url(#${id}aura)" opacity="${f(0.85 * p.aura)}"/>`;
}

function effectsFront(g, p, stageId) {
  let s = "";
  // Battery sits beside the head (top-right) so tall hats never cover it.
  const bx = g.headX + 30, by = g.headY - g.headR - 14;
  if (stageId < 5) {
    const level = CONFIG.stages.find((x) => x.id === stageId)?.battery ?? 50;
    const col = level < 25 ? "#d9452a" : level < 60 ? "#f4944e" : "#3c9a5a";
    s += `<g aria-hidden="true"><rect x="${f(bx)}" y="${f(by)}" width="26" height="12" rx="3" fill="#fff" stroke="#2b2321" stroke-width="1.6"/><rect x="${f(bx + 26)}" y="${f(by + 3.5)}" width="3" height="5" rx="1" fill="#2b2321"/>
      <rect x="${f(bx + 2)}" y="${f(by + 2)}" width="${f((22 * level) / 100)}" height="8" rx="1.5" fill="${col}"/></g>`;
    if (stageId === 1) s += `<text x="${f(g.headX - 44)}" y="${f(g.headY - 16)}" font-family="Fredoka, DM Sans, sans-serif" font-weight="700" font-size="12" fill="#7a8a99" class="zzz">z<tspan dx="2" dy="-6" font-size="9">z</tspan></text>`;
  } else {
    s += emblem(bx + 12, by + 6, 9);
  }
  if (p.sparks > 0.05) {
    const star = (x, y, r) => `<path class="spark" d="M${f(x)} ${f(y - r)}L${f(x + r * 0.3)} ${f(y - r * 0.3)}L${f(x + r)} ${f(y)}L${f(x + r * 0.3)} ${f(y + r * 0.3)}L${f(x)} ${f(y + r)}L${f(x - r * 0.3)} ${f(y + r * 0.3)}L${f(x - r)} ${f(y)}L${f(x - r * 0.3)} ${f(y - r * 0.3)}Z" fill="#ffd23f" opacity="${f(p.sparks)}"/>`;
    s += star(36, 110, 6) + star(166, 96, 5) + star(150, 200, 4) + star(46, 196, 5);
  }
  if (p.hero > 0.4) {
    const bolt = (x, flip) => `<path d="M${f(x)} 60l${flip * -10} 22h${flip * 8}l${flip * -8} 22" stroke="#ffd23f" stroke-width="3.2" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity="${f(p.hero)}"/>`;
    s += bolt(26, 1) + bolt(174, -1);
  }
  return s;
}

/**
 * Full avatar SVG.
 * @param {object} p        stage params (possibly mid-tween)
 * @param {object} look     { skin, hairStyle, hairColor, outfit } as option indexes
 * @param {object} items    slot → itemId (from nft.equippedItems())
 * @param {number} stageId  1–5 (for discrete things like the battery icon)
 */
export function avatarSVG(p, look = {}, items = {}, stageId = 1, { label = null, cls = "" } = {}) {
  const id = `av${++uidN}`;
  const ctx = { uid: (k) => `${id}${k}` };
  const g = geometry(p);
  const skin = LOOK_OPTIONS.skin[look.skin ?? 2];
  const hairC = LOOK_OPTIONS.hairColor[look.hairColor ?? 0];
  const outfit = LOOK_OPTIONS.outfit[look.outfit ?? 0];
  const style = look.hairStyle ?? 0;
  const layer = (slot, name) => {
    const it = items[slot] && WARDROBE[items[slot]];
    return it && it[name] ? it[name](g, ctx) : "";
  };
  const topItem = items.top && WARDROBE[items.top];
  const bottomItem = items.bottoms && WARDROBE[items.bottoms];
  const shoeItem = items.shoes && WARDROBE[items.shoes];
  const backItem = items.back && WARDROBE[items.back];

  const backLayer = (backItem?.back ? backItem.back(g, ctx) : p.hero > 0.05 ? BASE.heroCape(g, p.hero) : "") + (topItem?.back ? topItem.back(g, ctx) : "") + (shoeItem?.back ? shoeItem.back(g, ctx) : "");
  const top = topItem?.top ? topItem.top(g, ctx) : BASE.tee(g, outfit) + (topItem?.over ? topItem.over(g, ctx) : "");
  const sleeveLayer = topItem?.sleeves ? topItem.sleeves(g, ctx) : BASE.teeSleeves(g, outfit);
  const pecs = p.muscle > 0.55
    ? `<path d="M${f(g.cx - g.sh * 0.6)} ${f(g.shoulderY + 22)}q${f(g.sh * 0.3)} 7 ${f(g.sh * 0.56)} 0M${f(g.cx + g.sh * 0.6)} ${f(g.shoulderY + 22)}q${f(-g.sh * 0.3)} 7 ${f(-g.sh * 0.56)} 0" stroke="rgba(0,0,0,${f(0.22 * p.muscle)})" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
    : "";
  const chestEmblem = p.hero > 0.3 && !topItem?.over ? `<g opacity="${f(p.hero)}">${emblem(g.cx, g.shoulderY + 30, 8 + p.chest * 2)}</g>` : "";
  const neckTop = g.headY + g.headR - 6;

  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="avatar-svg ${cls}" viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg" ${a11y}>
  <defs><filter id="${id}sat"><feColorMatrix type="saturate" values="${f(p.sat)}"/></filter></defs>
  ${effectsBack(g, p, id)}
  <ellipse cx="100" cy="${f(g.footY + 13)}" rx="${f(28 + p.shoulder * 0.6)}" ry="5" fill="rgba(31,42,34,.15)"/>
  <g filter="url(#${id}sat)">
    ${backLayer}
    ${hairBack(g, style, hairC)}
    ${bottomItem?.bottoms ? bottomItem.bottoms(g, ctx) : BASE.pants(g)}
    ${shoeItem?.shoes ? shoeItem.shoes(g, ctx) : BASE.shoes(g)}
    ${arms(g, p, skin)}
    ${top}${pecs}${chestEmblem}
    ${sleeveLayer}
    ${hands(g, skin)}
    ${layer("accessory", "wrists")}
    <rect x="${f(g.headX - 7)}" y="${f(neckTop)}" width="14" height="${f(g.shoulderY - neckTop + 2)}" fill="${skin}"/>
    <rect x="${f(g.headX - 7)}" y="${f(g.shoulderY - 6)}" width="14" height="5" fill="rgba(0,0,0,.12)"/>
    <g transform="rotate(${f(p.headTilt)} ${f(g.headX)} ${f(g.headY + g.headR)})">
      <circle cx="${f(g.headX - g.headR)}" cy="${f(g.headY + 2)}" r="5" fill="${skin}"/><circle cx="${f(g.headX + g.headR)}" cy="${f(g.headY + 2)}" r="5" fill="${skin}"/>
      <circle cx="${f(g.headX)}" cy="${f(g.headY)}" r="${g.headR}" fill="${skin}"/>
      ${face(g, p)}
      ${hairFront(g, style, hairC)}
      ${layer("hat", "hat")}
      ${layer("accessory", "head")}
    </g>
    ${backItem?.front ? backItem.front(g, ctx) : ""}
  </g>
  ${effectsFront(g, p, stageId)}
</svg>`;
}

// ---------------------------------------------------------------------------
// Live controller with tweening
// ---------------------------------------------------------------------------
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/**
 * Mount a live avatar in `host`.
 * @returns {{ setStage(n, {animate}), setLook(look), setItems(items), stage: number }}
 */
export function createAvatar(host, { stage = 1, look = {}, items = {}, label = "Your PrepPal Hero avatar" } = {}) {
  let current = { ...STAGE_PARAMS[stage] };
  let stageId = stage;
  let raf = 0;
  const draw = () => {
    const name = CONFIG.stages.find((s) => s.id === stageId)?.name || "";
    host.innerHTML = avatarSVG(current, look, items, stageId, { label: `${label}, stage ${stageId}: ${name}` });
  };
  draw();
  return {
    get stage() { return stageId; },
    setLook(l) { look = { ...look, ...l }; draw(); },
    setItems(i) { items = { ...i }; draw(); },
    setStage(n, { animate = true } = {}) {
      n = Math.max(1, Math.min(5, n));
      cancelAnimationFrame(raf);
      const from = { ...current };
      const to = STAGE_PARAMS[n];
      stageId = n;
      if (!animate || reduced()) { current = { ...to }; draw(); return; }
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / CONFIG.stageTweenMs);
        current = lerpParams(from, to, easeOut(k));
        draw();
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    },
  };
}

/** Comic "STAGE UP!" burst over a host element. */
export function stageBurst(host, text) {
  if (!host) return;
  const el = document.createElement("div");
  el.className = "comic-burst";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<svg viewBox="0 0 200 120"><path d="M100 4l14 26 30-14-6 30 34 4-26 20 22 24-32-4 0 30-24-20-16 28-10-32-30 12 10-30-34-8 30-16-18-26 32 6z" fill="#ffd23f" stroke="#1b3a28" stroke-width="4" stroke-linejoin="round"/></svg><span>${text}</span>`;
  host.appendChild(el);
  setTimeout(() => el.remove(), reduced() ? 900 : 1400);
}
