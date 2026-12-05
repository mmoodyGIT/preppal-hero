// Home page: hero, value, PrepPal Hero loop, NFT tiers, menu teaser, plans, Prep, end CTA.
import { CONFIG } from "../config.js";
import { mountShell, hydrate, esc, $ } from "../ui.js";
import { getState, onState, streakDays, streakComplete as isUnlocked } from "../state.js";
import { MENU, mealById } from "../data/menu.js";
import { ITEMS } from "../data/items.js";
import { logoStacked, prepFace } from "../brand-art.js";
import { mealArt } from "../meal-art.js";
import { icon } from "../icons.js";

mountShell("home");

const slot = (name) => $(`[data-slot="${name}"]`);
const pct = (n, d) => `${Math.round((n / d) * 100)}%`;

// ---- Static art ------------------------------------------------------------
slot("hero-logo").innerHTML = logoStacked({ tagline: true });
slot("hero-bowl").innerHTML = mealArt(mealById("tofu-stir-fry"));
slot("value-bowl").innerHTML = mealArt(mealById("burrito-bowl"), { label: "Chicken Burrito Bowl, top-down" });
slot("end-logo").innerHTML = logoStacked();

// ---- Hero loop: 4 illustrated steps ----------------------------------------
const SPOTS = {
  calendar: () => {
    let cells = "";
    for (let i = 0; i < 14; i++) {
      const x = 40 + (i % 7) * 15, y = 38 + Math.floor(i / 7) * 26;
      const done = i < 9;
      cells += `<rect x="${x}" y="${y}" width="12" height="20" rx="3" fill="${done ? "#a9c79a" : "none"}" stroke="${done ? "#a9c79a" : "rgba(246,244,236,.45)"}" stroke-dasharray="${done ? "0" : "2 2"}"/>`;
      if (done) cells += `<path d="M${x + 3} ${y + 10}l2.5 3 4-6" stroke="#1b3a28" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    }
    return `<rect x="30" y="14" width="124" height="84" rx="10" fill="rgba(246,244,236,.08)" stroke="rgba(246,244,236,.4)"/><rect x="30" y="14" width="124" height="16" rx="8" fill="#f4944e"/><circle cx="56" cy="14" r="3" fill="#f6f4ec"/><circle cx="128" cy="14" r="3" fill="#f6f4ec"/>${cells}`;
  },
  unlock: () => `
    <ellipse cx="92" cy="96" rx="70" ry="10" fill="rgba(246,244,236,.08)"/>
    <circle cx="40" cy="80" r="9" fill="#3c6249"/><circle cx="148" cy="78" r="11" fill="#3c6249"/>
    <path d="M74 42 V30 a18 18 0 0 1 34 -6" fill="none" stroke="#f6f4ec" stroke-width="7" stroke-linecap="round"/>
    <rect x="62" y="42" width="58" height="46" rx="10" fill="#f4944e"/>
    <circle cx="91" cy="61" r="6" fill="#1b3a28"/><rect x="88.5" y="63" width="5" height="12" rx="2" fill="#1b3a28"/>
    <g stroke="#ffd2ad" stroke-width="3" stroke-linecap="round"><path d="M132 26 l8 -8"/><path d="M138 42 h10"/><path d="M48 30 l-8 -6"/></g>`,
  levelup: () => {
    let bars = "";
    for (let i = 0; i < 5; i++) {
      const h = 16 + i * 14, x = 34 + i * 24;
      bars += `<rect x="${x}" y="${96 - h}" width="16" height="${h}" rx="4" fill="${i === 4 ? "#f4944e" : "#a9c79a"}" opacity="${0.45 + i * 0.13}"/>`;
    }
    return `${bars}<path d="M150 12 l-14 24 h10 l-6 22 18 -28 h-10 l8 -18z" fill="#ffd2ad"/><text x="38" y="20" fill="#f6f4ec" font-family="DM Sans, sans-serif" font-size="11" font-weight="700" letter-spacing="1">0 → 1,000 PTS</text>`;
  },
  rewards: () => `
    <g transform="rotate(-8 64 56)"><rect x="34" y="16" width="58" height="76" rx="8" fill="#f6f4ec" stroke="#d9a521" stroke-width="4"/>
    <path d="M63 34 a5 5 0 1 1 5 5 v3 l14 10 H44 l14 -10" fill="none" stroke="#244b35" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="42" y="70" width="42" height="6" rx="3" fill="#d9a521"/></g>
    <g transform="rotate(6 128 64)"><path d="M96 46 h66 v10 a8 8 0 0 0 0 16 v10 h-66 v-10 a8 8 0 0 0 0 -16z" fill="#f4944e"/>
    <text x="129" y="68" text-anchor="middle" fill="#1b3a28" font-family="DM Sans, sans-serif" font-size="13" font-weight="700">15% OFF</text></g>`,
};

const steps = [
  { spot: "calendar", title: "Order for 2 weeks", text: "Every sample order you place adds a day to your 14-day streak." },
  { spot: "unlock", title: "Unlock the game", text: "Hit 14 days to unlock PrepPal Campus, a walkable world with 7 stations." },
  { spot: "levelup", title: "Level up your hero", text: "Ace the Fuel Quiz. Your avatar powers up from Running on Empty to PrepPal Hero." },
  { spot: "rewards", title: "Win NFTs + real discounts", text: "500+ points earns a wheel spin for wearable NFTs. 1,000+ earns a 15%-off Hero Pass." },
];
slot("loop-steps").innerHTML = steps
  .map((s, i) => `<li><span class="num" aria-hidden="true">${i + 1}</span>
    <svg class="spot" viewBox="0 0 180 110" aria-hidden="true">${SPOTS[s.spot]()}</svg>
    <h3>${s.title}</h3><p>${s.text}</p></li>`)
  .join("");

// ---- Streak-dependent bits (re-render on state change) ---------------------
function renderStreak() {
  const s = getState();
  const days = streakDays(s);
  const need = CONFIG.streak.daysToUnlock;
  const unlocked = isUnlocked(s);

  slot("streak-card").innerHTML = unlocked
    ? `<div class="fc-title">${icon("unlock")} PrepPal Hero unlocked!</div>
       <div class="muted" style="margin:4px 0 8px">Your 14-day streak is complete.</div>
       <a class="btn btn-secondary btn-sm" href="play.html">Play now ${icon("arrowRight")}</a>`
    : `<div class="fc-title">${icon("flame")} Order streak</div>
       <div class="progress-label" style="margin:6px 0 4px"><span><b>${days}</b> of ${need} days</span><span class="sim-badge">SIMULATED</span></div>
       <div class="progress orange" role="progressbar" aria-label="Order streak" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${days}" style="--pct:${pct(days, need)}"><span></span></div>
       <div class="muted" style="margin-top:6px">${need - days} more ${need - days === 1 ? "order" : "orders"} to unlock PrepPal Hero</div>`;

  slot("loop-progress").innerHTML = `
    <div>
      <div class="progress-label"><span><b>Your streak:</b> ${days}/${need} days ${unlocked ? "· Unlocked!" : `· ${need - days} to go`}</span><span class="sim-badge">Pre-filled demo history</span></div>
      <div class="progress" role="progressbar" aria-label="Order streak" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${days}" style="--pct:${pct(days, need)}"><span></span></div>
    </div>
    <div class="row">
      ${unlocked
        ? `<a class="btn btn-primary" href="play.html">${icon("gamepad")} Play PrepPal Hero</a>`
        : `<a class="btn btn-primary" href="menu.html#build">Keep your streak going ${icon("arrowRight")}</a>
           <a class="btn btn-ghost" href="orders.html">See my streak</a>`}
    </div>`;
}
renderStreak();
onState(renderStreak);

// ---- Rarity tiers -----------------------------------------------------------
slot("tiers").innerHTML = CONFIG.rarities
  .map((r) => {
    const items = ITEMS.filter((i) => i.rarity === r.id);
    return `<article class="tier-card" data-rarity="${r.id}">
      <span class="rname">${r.name}</span>
      <div class="odds">${Math.round(r.odds * 100)}%</div>
      <div class="muted small">chance per spin</div>
      <ul>${items.map((i) => `<li>${esc(i.name)}</li>`).join("")}</ul>
      <div class="supply">Max supply ${r.maxSupply.toLocaleString()} per item</div>
    </article>`;
  })
  .join("");

// ---- Menu teaser --------------------------------------------------------------
slot("teaser-bowls").innerHTML = ["burrito-bowl", "teriyaki-salmon", "tofu-stir-fry", "peanut-noodles"]
  .map((id) => {
    const m = mealById(id);
    return `<figure><div class="tint-circle ${m.backdrop === "peach" ? "peach" : ""}">${mealArt(m)}</div><figcaption>${esc(m.name)}</figcaption></figure>`;
  })
  .join("");

// ---- Plans ----------------------------------------------------------------------
slot("pricing-note").textContent = `${CONFIG.pricingNote} Order by ${CONFIG.delivery.cutoff} for ${CONFIG.delivery.day} delivery.`;
slot("plans").innerHTML = CONFIG.plans
  .map((p) => `<div class="plan-card ${p.featured ? "featured" : ""}">
      <div><div class="plan-name">${p.name}${p.featured ? ' <span class="pill plan-flag">Most popular</span>' : ""}</div><div class="plan-blurb">${p.blurb}</div></div>
      <div class="plan-price"><strong>$${p.pricePerWeek}</strong><span>/ week</span></div>
    </div>`)
  .join("");

// ---- Prep mock conversation -------------------------------------------------
slot("chat-mock").innerHTML = `
  <div class="prep-head"><span class="avatar">${prepFace({ title: "" })}</span>
    <div class="who"><b>Meet Prep</b><span><span class="status-dot" aria-hidden="true"></span>PrepPal's AI helper</span></div></div>
  <div class="prep-log" aria-hidden="true">
    <div class="msg user"><p>About $80 a week, and 10 meals?</p></div>
    <div class="msg bot"><p>I'd suggest <b>Standard</b>: 10 meals for $79 a week, with free delivery.</p></div>
    <div class="msg user"><p>I just hit 1,000 points! Can I use my Hero Pass?</p></div>
    <div class="msg bot"><p>Nice work, Hero! Your pass is valid on PrepPal Chain ✅ Want me to build your box with 15% off?</p></div>
  </div>`;
slot("chat-mock").setAttribute("aria-label", "Example: a student asks about $80 a week for 10 meals and Prep suggests Standard; then Prep confirms their Hero Pass is valid and offers to build a box with 15% off.");

hydrate(document);
