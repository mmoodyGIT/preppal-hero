// =============================================================================
// Shared UI: page shell, SIMULATED badges, money/date formatting, modals,
// toasts. Every page script starts with mountShell("<page>").
// =============================================================================

import { CONFIG } from "./config.js";
import { renderHeader, renderFooter } from "./nav.js";
import { icon } from "./icons.js";
import { toast, openModal, confirmModal } from "./dialogs.js";
import { trackVisit } from "./metrics.js";
import { mountPrep, openPrep } from "./prep-widget.js";
import { mountPresenter } from "./presenter.js";
import { ensureChain } from "./chain.js";
import "./unlock.js"; // global [data-skip-14] handler

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const money = (n) =>
  `$${(Math.round(n * 100) / 100).toFixed(2)}`;

export const moneyShort = (n) => (Number.isInteger(n) ? `$${n}` : money(n));

export function fmtDate(iso, opts = { month: "short", day: "numeric" }) {
  try { return new Date(iso).toLocaleDateString(undefined, opts); } catch { return iso; }
}
export function fmtDateTime(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  } catch { return iso; }
}

/** The SIMULATED pill. */
export const sim = (text = CONFIG.labels.simulated) => `<span class="sim-badge">${esc(text)}</span>`;

export const prefersReducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export { toast, openModal, confirmModal, icon };

// ---------------------------------------------------------------------------
// Page shell
// ---------------------------------------------------------------------------
export function mountShell(page) {
  document.body.dataset.page = page;
  renderHeader();
  renderFooter();
  mountPrep();
  mountPresenter();
  trackVisit(page);
  ensureChain(); // wallet + genesis block on first visit (async)

  // Any [data-open-prep] element opens the Prep chat (optional data-prefill text).
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-open-prep]");
    if (!el) return;
    e.preventDefault();
    openPrep({ prefill: el.dataset.prefill || "" });
  });

  hydrate(document);
}

/** Fill <span data-sim> badges and <span data-icon="name"> icons inside root. */
export function hydrate(root) {
  $$("[data-sim]", root).forEach((el) => { el.outerHTML = sim(el.dataset.sim || undefined); });
  $$("[data-icon]", root).forEach((el) => {
    if (!el.firstChild) el.innerHTML = icon(el.dataset.icon);
  });
}
