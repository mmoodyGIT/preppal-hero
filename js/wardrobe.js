// =============================================================================
// "PrepPal Hero Threads" avatar layers. Every item is drawn FROM the avatar's
// body geometry (shoulder width, arm thickness, head position...), so clothing
// scales with the hero at all 5 stages. Original designs, no real brands.
//
// Each item maps layer names → (g, ctx) => SVG string.
//   back      behind the body          hat      over hair
//   bottoms   replaces default pants   head     headband etc.
//   shoes     replaces default shoes   wrists   over hands
//   top       replaces default tee     front    straps/clasps on top of all
//   over      drawn over the tee       sleeves  over arms
// =============================================================================

const f = (n) => Number(n).toFixed(1);
const GREEN = "#2f5a3d", GREEN2 = "#3c6249", CREAM = "#efe6d2", GOLD = "#d9a521", GOLD2 = "#ffe08a";

/** Path along an arm (joint → elbow → hand), cut off at fraction `to` of the forearm. */
export function armPath(arm, to = 1) {
  const hx = arm.elbow.x + (arm.hand.x - arm.elbow.x) * to;
  const hy = arm.elbow.y + (arm.hand.y - arm.elbow.y) * to;
  return `M${f(arm.joint.x)} ${f(arm.joint.y)}L${f(arm.elbow.x)} ${f(arm.elbow.y)}L${f(hx)} ${f(hy)}`;
}
export function upperArmPath(arm, to = 0.6) {
  const x = arm.joint.x + (arm.elbow.x - arm.joint.x) * to;
  const y = arm.joint.y + (arm.elbow.y - arm.joint.y) * to;
  return `M${f(arm.joint.x)} ${f(arm.joint.y)}L${f(x)} ${f(y)}`;
}

function sleeves(g, color, { full = true, stripe = null } = {}) {
  const w = g.armT * 2 + 3.5;
  let s = "";
  for (const arm of [g.lArm, g.rArm]) {
    s += `<path d="${full ? armPath(arm, 0.82) : upperArmPath(arm)}" stroke="${color}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    if (stripe) s += `<path d="${full ? armPath(arm, 0.82) : upperArmPath(arm)}" stroke="${stripe}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="7 3"/>`;
  }
  return s;
}

function legsPath(g) {
  const top = g.hipY - 8;
  const l = `M${f(g.lLegX)} ${f(top)}h${f(g.legW)}v${f(g.footY - top - 2)}h${f(-g.legW)}Z`;
  const r = `M${f(g.rLegX)} ${f(top)}h${f(g.legW)}v${f(g.footY - top - 2)}h${f(-g.legW)}Z`;
  const hip = `M${f(g.cx - g.waist - 1)} ${f(top)}h${f(g.waist * 2 + 2)}v14h${f(-g.waist * 2 - 2)}Z`;
  return { l, r, hip };
}

function shoe(g, x, { fill, sole = "#fff", stripe = null, high = false }) {
  const w = g.legW + 7;
  const y = g.footY - (high ? 9 : 3);
  let s = `<path d="M${f(x - 2)} ${f(g.footY + 8)}v${high ? -14 : -8}q0 -5 5 -5h${f(w - 9)}q6 0 6 6v${high ? 13 : 7}z" fill="${fill}"/>`;
  s += `<rect x="${f(x - 3)}" y="${f(g.footY + 6)}" width="${f(w + 2)}" height="4" rx="2" fill="${sole}"/>`;
  if (stripe) s += `<path d="M${f(x + 2)} ${f(y + 6)}q${f(w * 0.35)} 3 ${f(w * 0.7)} -2" stroke="${stripe}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  return s;
}

// Hero emblem (also used on the toque, chest, and Hero Pass)
export function emblem(x, y, r, { ring = GOLD, bg = GREEN } = {}) {
  return `<g><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${bg}" stroke="${ring}" stroke-width="${f(r * 0.18)}"/>
    <path d="M${f(x + r * 0.12)} ${f(y - r * 0.62)}l${f(-r * 0.42)} ${f(r * 0.7)}h${f(r * 0.32)}l${f(-r * 0.14)} ${f(r * 0.56)}l${f(r * 0.46)} ${f(-r * 0.74)}h${f(-r * 0.32)}z" fill="${GOLD2}"/></g>`;
}

function leaf(x, y, s, color = "#6aa84f") {
  return `<path d="M${f(x)} ${f(y)}q${f(s)} ${f(-s * 1.1)} ${f(s * 2)} 0q${f(-s)} ${f(s * 1.1)} ${f(-s * 2)} 0z" fill="${color}"/><path d="M${f(x)} ${f(y)}h${f(s * 1.6)}" stroke="#2f5a2a" stroke-width=".6"/>`;
}

export const WARDROBE = {
  // ---------------- Hats ----------------
  "leafy-beanie": {
    hat: (g) => {
      const { headX: x, headY: y, headR: r } = g;
      return `<path d="M${f(x - r - 1.5)} ${f(y - 3)}q0 ${f(-r * 1.35)} ${f(r + 1.5)} ${f(-r * 1.35)}q${f(r + 1.5)} 0 ${f(r + 1.5)} ${f(r * 1.35)}z" fill="${GREEN2}"/>
        <rect x="${f(x - r - 3)}" y="${f(y - 8)}" width="${f(r * 2 + 6)}" height="9" rx="4" fill="#4f7a5a"/>
        <path d="M${f(x - r + 2)} ${f(y - 4)}h${f(r * 2 - 4)}" stroke="#3c6249" stroke-width="1" stroke-dasharray="2 2"/>
        <circle cx="${f(x)}" cy="${f(y - r * 1.38)}" r="4.5" fill="#4f7a5a"/>
        ${leaf(x + r * 0.25, y - r * 0.62, 5)}`;
    },
  },
  "chef-toque": {
    hat: (g) => {
      const { headX: x, headY: y, headR: r } = g;
      return `<rect x="${f(x - r + 1)}" y="${f(y - r - 3)}" width="${f(r * 2 - 2)}" height="${f(r * 0.62)}" rx="3" fill="#fbfaf5" stroke="#d9d4c4"/>
        <g fill="#fff" stroke="#d9d4c4" stroke-width="1"><circle cx="${f(x - r * 0.55)}" cy="${f(y - r * 1.55)}" r="${f(r * 0.62)}"/><circle cx="${f(x + r * 0.55)}" cy="${f(y - r * 1.55)}" r="${f(r * 0.62)}"/><circle cx="${f(x)}" cy="${f(y - r * 1.9)}" r="${f(r * 0.72)}"/></g>
        <rect x="${f(x - r * 0.95)}" y="${f(y - r * 1.5)}" width="${f(r * 1.9)}" height="${f(r * 0.7)}" fill="#fff"/>
        ${emblem(x, y - r * 0.92, r * 0.26)}`;
    },
  },

  // ---------------- Tops ----------------
  "prep-apron": {
    over: (g) => {
      const top = g.shoulderY + 14, bot = g.hipY + 22, w = g.waist + 4;
      return `<path d="M${f(g.cx - 9)} ${f(top - 16)}L${f(g.cx - 12)} ${f(top)}M${f(g.cx + 9)} ${f(top - 16)}L${f(g.cx + 12)} ${f(top)}" stroke="#c9b98f" stroke-width="2.5"/>
        <path d="M${f(g.cx - 13)} ${f(top)}h26l${f(w - 13)} 26v${f(bot - top - 30)}q0 4 -4 4h${f(-(w * 2 - 8))}q-4 0 -4 -4v${f(-(bot - top - 30))}z" fill="#f3ead7" stroke="#c9b98f"/>
        <rect x="${f(g.cx - 10)}" y="${f(top + 30)}" width="20" height="14" rx="2.5" fill="${GREEN2}"/>
        <text x="${f(g.cx)}" y="${f(top + 40)}" text-anchor="middle" font-family="Fredoka, DM Sans, sans-serif" font-weight="700" font-size="6.2" fill="#fdf1dc">PP</text>
        <path d="M${f(g.cx - w + 1)} ${f(g.hipY - 4)}h${f(w * 2 - 2)}" stroke="#c9b98f" stroke-width="2"/>`;
    },
  },
  "avocado-hoodie": {
    back: (g) => `<path d="M${f(g.headX - 20)} ${f(g.shoulderY - 4)}q${f(20)} ${f(-26)} 40 0z" fill="#4c7a36"/>`,
    top: (g) => {
      let print = "";
      const pts = [[-0.45, 0.25], [0.35, 0.18], [-0.1, 0.55], [0.5, 0.62], [-0.55, 0.78], [0.1, 0.9]];
      for (const [px, py] of pts) {
        const x = g.cx + px * g.sh, y = g.shoulderY + py * (g.hipY - g.shoulderY);
        print += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="3.6" ry="4.6" fill="#2f5a22"/><ellipse cx="${f(x)}" cy="${f(y + 0.4)}" rx="2.4" ry="3.3" fill="#cfe39a"/><circle cx="${f(x)}" cy="${f(y + 1.2)}" r="1.4" fill="#8a5a2b"/>`;
      }
      return `<path d="${g.torso}" fill="#6a9a4a"/>${print}
        <path d="M${f(g.cx - 12)} ${f(g.shoulderY - 4)}q12 14 24 0" fill="none" stroke="#4c7a36" stroke-width="3"/>
        <path d="M${f(g.cx - 5)} ${f(g.shoulderY + 4)}v14M${f(g.cx + 5)} ${f(g.shoulderY + 4)}v12" stroke="${CREAM}" stroke-width="1.4" stroke-linecap="round"/>
        <rect x="${f(g.cx - g.waist + 4)}" y="${f(g.hipY - 26)}" width="${f(g.waist * 2 - 8)}" height="14" rx="5" fill="#5f8f42"/>
        <rect x="${f(g.cx - g.waist - 1)}" y="${f(g.hipY - 7)}" width="${f(g.waist * 2 + 2)}" height="8" rx="3" fill="#4c7a36"/>`;
    },
    sleeves: (g) => sleeves(g, "#6a9a4a"),
  },
  "hero-tracksuit": {
    top: (g) => `<path d="${g.torso}" fill="${GREEN}"/>
      <path d="M${f(g.cx - g.sh + 4)} ${f(g.shoulderY + 6)}C${f(g.cx - g.sh)} ${f(g.shoulderY + 40)} ${f(g.cx - g.waist - 2)} ${f(g.hipY - 30)} ${f(g.cx - g.waist)} ${f(g.hipY)}h8C${f(g.cx - g.waist + 6)} ${f(g.hipY - 30)} ${f(g.cx - g.sh + 10)} ${f(g.shoulderY + 40)} ${f(g.cx - g.sh + 12)} ${f(g.shoulderY + 6)}z" fill="${CREAM}"/>
      <path d="M${f(g.cx + g.sh - 4)} ${f(g.shoulderY + 6)}C${f(g.cx + g.sh)} ${f(g.shoulderY + 40)} ${f(g.cx + g.waist + 2)} ${f(g.hipY - 30)} ${f(g.cx + g.waist)} ${f(g.hipY)}h-8C${f(g.cx + g.waist - 6)} ${f(g.hipY - 30)} ${f(g.cx + g.sh - 10)} ${f(g.shoulderY + 40)} ${f(g.cx + g.sh - 12)} ${f(g.shoulderY + 6)}z" fill="${CREAM}"/>
      <path d="M${f(g.cx)} ${f(g.shoulderY - 4)}V${f(g.hipY)}" stroke="#a9c79a" stroke-width="1.2"/>
      <path d="M${f(g.cx - 9)} ${f(g.shoulderY - 6)}l9 8 9 -8" fill="none" stroke="${CREAM}" stroke-width="3"/>
      <path d="M${f(g.cx - g.sh * 0.55)} ${f(g.shoulderY + 22)}l6 -4 -3 9 7 -5" fill="none" stroke="${GOLD}" stroke-width="2.2" stroke-linejoin="round"/>`,
    sleeves: (g) => sleeves(g, GREEN, { stripe: GOLD }),
    bottoms: (g) => {
      const p = legsPath(g);
      return `<path d="${p.hip}" fill="${GREEN}"/><path d="${p.l}" fill="${GREEN}"/><path d="${p.r}" fill="${GREEN}"/>
        <path d="M${f(g.lLegX + 2)} ${f(g.hipY)}V${f(g.footY - 4)}M${f(g.rLegX + g.legW - 2)} ${f(g.hipY)}V${f(g.footY - 4)}" stroke="${CREAM}" stroke-width="2.6"/>
        <path d="M${f(g.lLegX + g.legW / 2)} ${f(g.hipY + 24)}l3 -3 -1 6 3 -3" stroke="${GOLD}" stroke-width="1.6" fill="none"/>
        <path d="M${f(g.rLegX + g.legW / 2)} ${f(g.hipY + 24)}l3 -3 -1 6 3 -3" stroke="${GOLD}" stroke-width="1.6" fill="none"/>
        <rect x="${f(g.lLegX - 1)}" y="${f(g.footY - 6)}" width="${f(g.legW + 2)}" height="5" rx="2" fill="#24452f"/><rect x="${f(g.rLegX - 1)}" y="${f(g.footY - 6)}" width="${f(g.legW + 2)}" height="5" rx="2" fill="#24452f"/>`;
    },
  },

  // ---------------- Shoes ----------------
  "fresh-kicks": {
    shoes: (g) => shoe(g, g.lLegX - 3, { fill: "#fbfbf7", sole: "#dcdcd2", stripe: "#3c8a4e" }) + shoe(g, g.rLegX - 2, { fill: "#fbfbf7", sole: "#dcdcd2", stripe: "#3c8a4e" }),
  },
  "citrus-jets": {
    back: (g) => {
      const flame = `<path d="M0 4q-10 -2 -16 4q8 -1 10 3q-7 1 -10 6q9 -3 16 -3z" fill="#ffb347" opacity=".9"/><path d="M0 6q-6 0 -9 3q5 0 6 2q-4 1 -6 3q6 -2 9 -2z" fill="#ff7a1a"/>`;
      return `<g class="flames"><g transform="translate(${f(g.lLegX - 3)} ${f(g.footY)})">${flame}</g><g transform="translate(${f(g.rLegX + g.legW + 8)} ${f(g.footY)}) scale(-1 1)">${flame}</g></g>`;
    },
    shoes: (g) => {
      const glow = `<ellipse cx="${f(g.cx)}" cy="${f(g.footY + 10)}" rx="${f(g.legW * 2.4)}" ry="4" fill="#ffb347" opacity=".35"/>`;
      return glow + shoe(g, g.lLegX - 3, { fill: "#f28a1e", sole: "#fff3d6", stripe: "#ffe08a", high: true }) + shoe(g, g.rLegX - 2, { fill: "#f28a1e", sole: "#fff3d6", stripe: "#ffe08a", high: true });
    },
  },

  // ---------------- Back ----------------
  "lunchbox-pack": {
    back: (g) => {
      const w = g.sh * 1.25, x = g.cx - w / 2, y = g.shoulderY - 10;
      return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(g.hipY - y - 6)}" rx="9" fill="#e7f0e0" stroke="${GREEN2}" stroke-width="3"/>
        <rect x="${f(x - 3)}" y="${f(y - 5)}" width="${f(w + 6)}" height="11" rx="5" fill="${GREEN2}"/>
        <circle cx="${f(x + 8)}" cy="${f(y + 18)}" r="4" fill="#e07b45"/><circle cx="${f(x + w - 9)}" cy="${f(y + 22)}" r="4.5" fill="#6aa84f"/>`;
    },
    front: (g) => `<path d="M${f(g.cx - g.sh + 8)} ${f(g.shoulderY - 3)}Q${f(g.cx - g.sh + 2)} ${f(g.shoulderY + 30)} ${f(g.cx - g.waist + 3)} ${f(g.hipY - 18)}M${f(g.cx + g.sh - 8)} ${f(g.shoulderY - 3)}Q${f(g.cx + g.sh - 2)} ${f(g.shoulderY + 30)} ${f(g.cx + g.waist - 3)} ${f(g.hipY - 18)}" fill="none" stroke="${GREEN2}" stroke-width="4" stroke-linecap="round"/>`,
  },
  "golden-spatula-cape": {
    back: (g, ctx) => {
      const id = ctx.uid("cape");
      return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8860b"/><stop offset=".45" stop-color="${GOLD}"/><stop offset=".55" stop-color="${GOLD2}"/><stop offset=".7" stop-color="${GOLD}"/><stop offset="1" stop-color="#9a6f08"/></linearGradient></defs>
        <path class="cape-shimmer" d="M${f(g.cx - g.sh + 4)} ${f(g.shoulderY)}C${f(g.cx - g.sh - 32)} ${f(g.shoulderY + 60)} ${f(g.cx - g.sh - 40)} ${f(g.footY - 30)} ${f(g.cx - g.sh - 30)} ${f(g.footY)}Q${f(g.cx)} ${f(g.footY + 12)} ${f(g.cx + g.sh + 30)} ${f(g.footY)}C${f(g.cx + g.sh + 40)} ${f(g.footY - 30)} ${f(g.cx + g.sh + 32)} ${f(g.shoulderY + 60)} ${f(g.cx + g.sh - 4)} ${f(g.shoulderY)}z" fill="url(#${id})" stroke="#8a6400" stroke-width="1.2"/>
        <path d="M${f(g.cx - g.sh - 18)} ${f(g.footY - 40)}q8 20 2 38M${f(g.cx + g.sh + 18)} ${f(g.footY - 40)}q-8 20 -2 38" stroke="#9a6f08" stroke-width="1.2" fill="none" opacity=".6"/>`;
    },
    front: (g) => {
      const y = g.shoulderY - 2;
      return `<circle cx="${f(g.cx - 12)}" cy="${f(y)}" r="4.5" fill="${GOLD}" stroke="#8a6400"/><circle cx="${f(g.cx + 12)}" cy="${f(y)}" r="4.5" fill="${GOLD}" stroke="#8a6400"/>
        <path d="M${f(g.cx - 12)} ${f(y)}h24" stroke="${GOLD}" stroke-width="2"/>
        <g transform="translate(${f(g.cx)} ${f(y - 1)}) rotate(-30)"><rect x="-2.5" y="-9" width="5" height="7" rx="1.2" fill="${GOLD2}" stroke="#8a6400" stroke-width=".7"/><rect x="-0.8" y="-2" width="1.6" height="7" fill="#8a6400"/></g>`;
    },
  },

  // ---------------- Accessory ----------------
  "sweatband-set": {
    head: (g) => `<rect x="${f(g.headX - g.headR - 1)}" y="${f(g.headY - 13)}" width="${f(g.headR * 2 + 2)}" height="7" rx="3.5" fill="#f4944e"/><path d="M${f(g.headX - g.headR)} ${f(g.headY - 9.5)}h${f(g.headR * 2)}" stroke="#ffd23f" stroke-width="2"/>`,
    wrists: (g) => [g.lArm, g.rArm].map((a) => {
      const x = a.elbow.x + (a.hand.x - a.elbow.x) * 0.78, y = a.elbow.y + (a.hand.y - a.elbow.y) * 0.78;
      return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(g.armT + 2)}" fill="#f4944e"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(g.armT + 2)}" fill="none" stroke="#ffd23f" stroke-width="1.6" stroke-dasharray="3 2"/>`;
    }).join(""),
  },
};

// Default clothes (always available, recolorable)
export const BASE = {
  tee: (g, color) => `<path d="${g.torso}" fill="${color}"/><path d="M${f(g.cx - 10)} ${f(g.shoulderY - 5)}q10 10 20 0" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`,
  teeSleeves: (g, color) => sleeves(g, color, { full: false }),
  pants: (g) => {
    const p = legsPath(g);
    return `<path d="${p.hip}" fill="#3d4a5c"/><path d="${p.l}" fill="#3d4a5c"/><path d="${p.r}" fill="#3d4a5c"/><path d="M${f(g.cx)} ${f(g.hipY - 4)}v10" stroke="#2c3644" stroke-width="1"/>`;
  },
  shoes: (g) => shoe(g, g.lLegX - 3, { fill: "#6b6f75", sole: "#e8e6df" }) + shoe(g, g.rLegX - 2, { fill: "#6b6f75", sole: "#e8e6df" }),
  heroCape: (g, opacity) => `<path d="M${f(g.cx - g.sh + 4)} ${f(g.shoulderY)}C${f(g.cx - g.sh - 28)} ${f(g.shoulderY + 60)} ${f(g.cx - g.sh - 34)} ${f(g.footY - 30)} ${f(g.cx - g.sh - 24)} ${f(g.footY - 4)}Q${f(g.cx)} ${f(g.footY + 6)} ${f(g.cx + g.sh + 24)} ${f(g.footY - 4)}C${f(g.cx + g.sh + 34)} ${f(g.footY - 30)} ${f(g.cx + g.sh + 28)} ${f(g.shoulderY + 60)} ${f(g.cx + g.sh - 4)} ${f(g.shoulderY)}z" fill="#2f6b45" stroke="#1b3a28" stroke-width="1.2" opacity="${f(opacity)}"/>`,
};
