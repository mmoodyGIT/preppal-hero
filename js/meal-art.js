// =============================================================================
// Meal art: flat, top-down bowls in the old PrepPal site style. Each bowl is
// split into pie wedges (rice, beans, salsa, chicken...) with simple textures,
// on a white plate. Drawn in code, so every meal is original and tiny (~3 KB).
//
// mealArt(meal) -> SVG string. Deterministic: the same meal always looks the same.
// =============================================================================

let uid = 0;
const C = 50;   // center of the 100×100 viewBox
const R = 38;   // food radius

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function seeded(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return mulberry32(h >>> 0);
}

const f = (x) => x.toFixed(1);
const polar = (a, r) => [C + r * Math.sin(a), C - r * Math.cos(a)];

function wedgePath(a0, a1) {
  if (a1 - a0 >= Math.PI * 2 - 1e-6) return `M${C - R} ${C}a${R} ${R} 0 1 0 ${R * 2} 0a${R} ${R} 0 1 0 ${-R * 2} 0Z`;
  const [x0, y0] = polar(a0, R + 2);
  const [x1, y1] = polar(a1, R + 2);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${C} ${C}L${f(x0)} ${f(y0)}A${R + 2} ${R + 2} 0 ${large} 1 ${f(x1)} ${f(y1)}Z`;
}

/** Random point inside a wedge (polar sampling), with a little edge margin. */
function sampler(rand, a0, a1) {
  return (margin = 2) => {
    const a = a0 + rand() * (a1 - a0);
    const r = Math.sqrt(0.02 + rand() * 0.98) * (R - margin);
    return polar(a, r);
  };
}

function scatter(count, pt, draw) {
  let out = "";
  for (let i = 0; i < count; i++) out += draw(pt(), i);
  return out;
}

// Each texture: (rand, pt, share) -> SVG for that wedge (clipped by caller)
const TEX = {
  rice: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#fbfaf3"/>` +
    scatter(Math.round(70 * k), pt, ([x, y]) =>
      `<ellipse cx="${f(x)}" cy="${f(y)}" rx="1.7" ry=".8" transform="rotate(${Math.round(rand() * 180)} ${f(x)} ${f(y)})" fill="#e6e0cd"/>`),

  "brown-rice": (rand, pt, k) =>
    `<rect width="100" height="100" fill="#e3cda1"/>` +
    scatter(Math.round(70 * k), pt, ([x, y], i) =>
      `<ellipse cx="${f(x)}" cy="${f(y)}" rx="1.7" ry=".8" transform="rotate(${Math.round(rand() * 180)} ${f(x)} ${f(y)})" fill="${i % 2 ? "#c6a46d" : "#f1e1bd"}"/>`),

  beans: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#352e2b"/>` +
    scatter(Math.round(48 * k), pt, ([x, y]) =>
      `<ellipse cx="${f(x)}" cy="${f(y)}" rx="2.4" ry="1.6" transform="rotate(${Math.round(rand() * 180)} ${f(x)} ${f(y)})" fill="#4a3f3a"/><circle cx="${f(x - 0.7)}" cy="${f(y - 0.5)}" r=".45" fill="#7a6b62"/>`),

  salsa: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#d4492a"/>` +
    scatter(Math.round(46 * k), pt, ([x, y], i) => {
      const c = ["#a9311a", "#f2b33d", "#6aa84f", "#ef7a4a"][i % 4];
      return `<rect x="${f(x - 1.2)}" y="${f(y - 1.2)}" width="2.4" height="2.4" rx=".5" transform="rotate(${Math.round(rand() * 90)} ${f(x)} ${f(y)})" fill="${c}"/>`;
    }),

  chicken: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#caa265"/>` +
    scatter(Math.round(10 * k + 3), () => pt(5), ([x, y]) => {
      const rot = Math.round(rand() * 180);
      return `<g transform="rotate(${rot} ${f(x)} ${f(y)})"><rect x="${f(x - 5.5)}" y="${f(y - 3.5)}" width="11" height="7" rx="2.6" fill="#e4c38a"/><path d="M${f(x - 3)} ${f(y - 3.2)}l-1.4 6.4M${f(x + 0.5)} ${f(y - 3.2)}l-1.4 6.4M${f(x + 4)} ${f(y - 3.2)}l-1.4 6.4" stroke="#8f6534" stroke-width=".9" stroke-linecap="round"/></g>`;
    }),

  salmon: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#de7451"/>` +
    scatter(Math.round(5 * k + 2), () => pt(7), ([x, y]) => {
      const rot = Math.round(rand() * 180);
      return `<g transform="rotate(${rot} ${f(x)} ${f(y)})"><rect x="${f(x - 7.5)}" y="${f(y - 5)}" width="15" height="10" rx="3.5" fill="#f08c66"/><path d="M${f(x - 4)} ${f(y - 4.5)}q2 4.5 0 9M${f(x)} ${f(y - 4.5)}q2 4.5 0 9M${f(x + 4)} ${f(y - 4.5)}q2 4.5 0 9" stroke="#fac7ac" stroke-width="1.1" fill="none"/><path d="M${f(x - 6)} ${f(y - 1)}h12" stroke="#7a3d22" stroke-width="1.3" stroke-linecap="round" opacity=".7"/></g>`;
    }),

  greens: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#3f7a32"/>` +
    scatter(Math.round(12 * k + 3), () => pt(3), ([x, y]) => {
      const rot = Math.round(rand() * 180);
      return `<g transform="rotate(${rot} ${f(x)} ${f(y)})"><ellipse cx="${f(x)}" cy="${f(y)}" rx="4.5" ry="2.4" fill="#6aa84f"/><path d="M${f(x - 4)} ${f(y)}h8" stroke="#3f7a32" stroke-width=".6"/></g>`;
    }),

  noodles: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#e3c07c"/>` +
    scatter(Math.round(22 * k + 4), () => pt(4), ([x, y], i) => {
      const rot = Math.round(rand() * 180);
      return `<path d="M${f(x - 8)} ${f(y)}q2 -3 4 0t4 0t4 0t4 0" transform="rotate(${rot} ${f(x)} ${f(y)})" stroke="${i % 3 ? "#f2d79c" : "#c99b4f"}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    }),

  meatballs: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#c13f26"/>` +
    scatter(Math.round(16 * k), pt, ([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r=".9" fill="#e2683f"/>`) +
    scatter(Math.round(5 * k + 2), () => pt(6), ([x, y]) =>
      `<circle cx="${f(x)}" cy="${f(y)}" r="5.3" fill="#744330"/><circle cx="${f(x - 1.5)}" cy="${f(y - 1.6)}" r="2" fill="#93593f"/><circle cx="${f(x + 2.2)}" cy="${f(y + 1.8)}" r="1.4" fill="#f6e3a1"/>`),

  tofu: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#e9d39a"/>` +
    scatter(Math.round(12 * k + 3), () => pt(4), ([x, y]) => {
      const rot = Math.round(rand() * 60);
      return `<rect x="${f(x - 3.2)}" y="${f(y - 3.2)}" width="6.4" height="6.4" rx="1.2" transform="rotate(${rot} ${f(x)} ${f(y)})" fill="#fbf1d3" stroke="#d9bb73" stroke-width=".7"/>`;
    }),

  broccoli: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#4c8237"/>` +
    scatter(Math.round(9 * k + 3), () => pt(4), ([x, y]) =>
      `<path d="M${f(x)} ${f(y + 1)}l0 4" stroke="#8fbf6a" stroke-width="2" stroke-linecap="round"/><circle cx="${f(x - 2)}" cy="${f(y)}" r="2.5" fill="#6aa84f"/><circle cx="${f(x + 2)}" cy="${f(y - 0.5)}" r="2.6" fill="#78b05a"/><circle cx="${f(x)}" cy="${f(y - 2.4)}" r="2.4" fill="#5d9a44"/>`),

  "veg-mix": (rand, pt, k) =>
    `<rect width="100" height="100" fill="#ee9a45"/>` +
    scatter(Math.round(30 * k + 4), pt, ([x, y], i) => {
      const c = ["#d9452a", "#f6b04a", "#e8762e", "#ffd27a"][i % 4];
      return `<rect x="${f(x - 3.5)}" y="${f(y - 1)}" width="7" height="2" rx="1" transform="rotate(${Math.round(rand() * 180)} ${f(x)} ${f(y)})" fill="${c}"/>`;
    }),

  "sweet-potato": (rand, pt, k) =>
    `<rect width="100" height="100" fill="#e98a3a"/>` +
    scatter(Math.round(18 * k + 4), () => pt(3), ([x, y]) =>
      `<rect x="${f(x - 2.6)}" y="${f(y - 2.6)}" width="5.2" height="5.2" rx="1.3" transform="rotate(${Math.round(rand() * 90)} ${f(x)} ${f(y)})" fill="#f6ad66"/>`),

  beef: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#5a3322"/>` +
    scatter(Math.round(12 * k + 3), () => pt(5), ([x, y]) => {
      const rot = Math.round(rand() * 180);
      return `<g transform="rotate(${rot} ${f(x)} ${f(y)})"><rect x="${f(x - 5.5)}" y="${f(y - 1.9)}" width="11" height="3.8" rx="1.9" fill="#8a5436"/><path d="M${f(x - 4)} ${f(y - 0.6)}h7" stroke="#b0744f" stroke-width=".8" stroke-linecap="round"/></g>`;
    }),

  "pasta-bake": (rand, pt, k) =>
    `<rect width="100" height="100" fill="#cf5530"/>` +
    scatter(22, () => pt(4), ([x, y]) =>
      `<rect x="${f(x - 3.5)}" y="${f(y - 1.4)}" width="7" height="2.8" rx="1.4" transform="rotate(${Math.round(rand() * 180)} ${f(x)} ${f(y)})" fill="#f0c36d"/>`) +
    scatter(11, () => pt(6), ([x, y]) =>
      `<circle cx="${f(x)}" cy="${f(y)}" r="${f(3 + rand() * 2.5)}" fill="#f8e7ad"/><circle cx="${f(x + 1)}" cy="${f(y + 0.6)}" r="1" fill="#e2b25d" opacity=".7"/>`) +
    scatter(7, () => pt(6), ([x, y]) =>
      `<ellipse cx="${f(x)}" cy="${f(y)}" rx="2.6" ry="1.4" transform="rotate(${Math.round(rand() * 180)} ${f(x)} ${f(y)})" fill="#3f7a32"/>`),

  slaw: (rand, pt, k) =>
    `<rect width="100" height="100" fill="#8e4f9e"/>` +
    scatter(Math.round(34 * k + 4), pt, ([x, y], i) => {
      const c = ["#f39c35", "#c78bd6", "#f7f2e6", "#e8762e"][i % 4];
      return `<rect x="${f(x - 3.5)}" y="${f(y - 0.7)}" width="7" height="1.4" rx=".7" transform="rotate(${Math.round(rand() * 180)} ${f(x)} ${f(y)})" fill="${c}"/>`;
    }),
};

/**
 * @param {object} meal  item from js/data/menu.js
 * @param {{label?: string}} opts  label: accessible name; omit for decorative
 */
export function mealArt(meal, { label = null } = {}) {
  const id = `ma${++uid}`;
  const rand = seeded(meal.id);
  let a = -0.5 + rand() * 1.0; // start angle
  let wedges = "";
  let seams = "";
  meal.art.forEach(([tex, share], i) => {
    const a0 = a;
    const a1 = a + share * Math.PI * 2;
    const clip = `${id}c${i}`;
    const pt = sampler(rand, a0, a1);
    const draw = (TEX[tex] || TEX.rice)(rand, pt, share);
    wedges += `<clipPath id="${clip}"><path d="${wedgePath(a0, a1)}"/></clipPath><g clip-path="url(#${clip})">${draw}</g>`;
    if (meal.art.length > 1) {
      const [x, y] = polar(a0, R);
      seams += `<path d="M${C} ${C}L${f(x)} ${f(y)}" stroke="rgba(255,255,255,.35)" stroke-width=".7"/>`;
    }
    a = a1;
  });
  let sesame = "";
  if (meal.sesame) {
    const pt = sampler(rand, 0, Math.PI * 2);
    sesame = scatter(16, () => pt(3), ([x, y]) =>
      `<ellipse cx="${f(x)}" cy="${f(y)}" rx=".9" ry=".5" transform="rotate(${Math.round(rand() * 180)} ${f(x)} ${f(y)})" fill="#fff7e0" stroke="#c9b07a" stroke-width=".25"/>`);
  }
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="meal-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" ${a11y}>
  <defs><clipPath id="${id}bowl"><circle cx="${C}" cy="${C}" r="${R}"/></clipPath></defs>
  <circle cx="${C + 1}" cy="${C + 3}" r="47" fill="rgba(40,52,32,.12)"/>
  <circle cx="${C}" cy="${C}" r="47" fill="#fff" stroke="#ebe7dc" stroke-width=".8"/>
  <circle cx="${C}" cy="${C}" r="41.5" fill="#f3f0e6"/>
  <g clip-path="url(#${id}bowl)">${wedges}${seams}${sesame}</g>
  <circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="rgba(0,0,0,.06)" stroke-width="1"/>
</svg>`;
}

/** Bowl inside a soft tinted circle (sage or peach), like the old site. */
export function mealArtCircle(meal, opts = {}) {
  return `<div class="tint-circle ${meal.backdrop === "peach" ? "peach" : ""} meal-art">${mealArt(meal, opts)}</div>`;
}
