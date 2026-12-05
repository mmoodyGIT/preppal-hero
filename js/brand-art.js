// =============================================================================
// PrepPal logo + Prep's face, redrawn as original inline SVG from the old logo:
// a meal-prep container with its lid lifted, fresh food inside, and Prep's
// smiling speech bubble popping out with three orange sparks.
// Inline (not <img>) so the page's fonts and CSS variables apply.
// =============================================================================

let n = 0;

/** The container icon. */
export function logoIcon({ title = "PrepPal", decorative = false } = {}) {
  const id = `lg${++n}`;
  const a11y = decorative ? 'aria-hidden="true" focusable="false"' : `role="img" aria-label="${title}"`;
  const ink = "var(--pp-green-ink)";
  const body = "M15 45 L22.5 85 Q24.5 94 33.5 94 L82.5 94 Q91.5 94 93.5 85 L101 45 Z";
  return `<svg class="logo-icon" viewBox="0 0 132 100" xmlns="http://www.w3.org/2000/svg" ${a11y}>
  <defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>
  <path d="${body}" fill="#fffdf6"/>
  <g clip-path="url(#${id})">
    <ellipse cx="34" cy="74" rx="17" ry="10" transform="rotate(-38 34 74)" fill="#3f7a3a"/>
    <path d="M24 84 L44 63" stroke="#2c5a2a" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="51" cy="58" r="6" fill="#5f9a45"/><circle cx="58" cy="55" r="6.5" fill="#6aa84f"/><circle cx="63" cy="61" r="5.5" fill="#4f8a3c"/>
    <path d="M56 62 L55 72" stroke="#4f8a3c" stroke-width="4" stroke-linecap="round"/>
    <circle cx="57" cy="81" r="9.5" fill="#e07b45"/><circle cx="57" cy="81" r="6" fill="#ec9a62"/>
    <circle cx="72" cy="76" r="8.5" fill="#e8874f"/><circle cx="72" cy="76" r="5" fill="#f3ad7c"/>
    <circle cx="86" cy="66" r="11" fill="#ecdcb4"/><circle cx="80" cy="74" r="7" fill="#e6d3a6"/>
    <circle cx="83" cy="63" r="1.4" fill="#c9ad74"/><circle cx="89" cy="68" r="1.4" fill="#c9ad74"/><circle cx="85" cy="71" r="1.2" fill="#c9ad74"/><circle cx="90" cy="61" r="1.1" fill="#c9ad74"/>
  </g>
  <path d="${body}" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M9 45 H107" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>
  <path d="M13 41 Q14 29 27 27.5 L68 26 Q79 26 80 34 L80.5 41 Z" fill="${ink}"/>
  <path d="M33 26.5 Q34 21 40 21 L55 21 Q61 21 61.5 26" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
  <path d="M24 33 Q26 31 32 31 L56 30.5" stroke="#5c7a63" stroke-width="2.2" stroke-linecap="round" fill="none"/>
  <path d="M90 36 L85.5 45.5 L97 39" fill="#fdf1dc" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="100" cy="22" r="17" fill="#fdf1dc" stroke="${ink}" stroke-width="4"/>
  <path d="M91 39 L95 37" stroke="#fdf1dc" stroke-width="4.5"/>
  <path d="M91.5 21.5 q3 -4.2 6 0 M102.5 21.5 q3 -4.2 6 0" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M94 27 q6 5 12 0" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>
  <g stroke="var(--pp-orange)" stroke-width="3.6" stroke-linecap="round">
    <path d="M118 9 L123 3"/><path d="M121 19 L129 18"/><path d="M119 29 L125.5 33"/>
  </g>
</svg>`;
}

/** Icon + wordmark lockup (wordmark is live text in Fredoka). */
export function logoLockup({ tag = "span" } = {}) {
  return `${logoIcon({ decorative: true })}<${tag} class="wordmark">Prep<span class="pal">Pal</span></${tag}>`;
}

/** Stacked logo: icon above wordmark, for hero circles and cards. */
export function logoStacked({ tagline = false } = {}) {
  return `<div class="logo-stacked" role="img" aria-label="PrepPal${tagline ? " — Your week, prepped." : ""}">
    ${logoIcon({ decorative: true })}
    <span class="wordmark" aria-hidden="true">Prep<span class="pal">Pal</span></span>
    ${tagline ? '<span class="logo-tagline" aria-hidden="true">Your week, prepped.</span>' : ""}
  </div>`;
}

/** Prep's face: the smiling speech bubble on its own (chat avatar). */
export function prepFace({ title = "Prep" } = {}) {
  const ink = "var(--pp-green-ink)";
  const a11y = title ? `role="img" aria-label="${title}"` : 'aria-hidden="true" focusable="false"';
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" ${a11y}>
  <path d="M14 33 L10 42 L21 36.5" fill="#fdf1dc" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="23" cy="22" r="15.5" fill="#fdf1dc" stroke="${ink}" stroke-width="3"/>
  <path d="M14.8 35.2 L19 34" stroke="#fdf1dc" stroke-width="3.6"/>
  <path d="M15 21 q2.8 -4 5.6 0 M25.4 21 q2.8 -4 5.6 0" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M17.5 26.5 q5.5 4.6 11 0" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
  <g stroke="var(--pp-orange)" stroke-width="2.6" stroke-linecap="round"><path d="M39 8 L42.5 4"/><path d="M41.5 15 L46.5 14.2"/></g>
</svg>`;
}
