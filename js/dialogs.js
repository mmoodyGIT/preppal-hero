// =============================================================================
// Dialogs: toasts (screen-reader announced) and native <dialog> modals.
// Kept separate from ui.js so any module can import it without cycles.
// =============================================================================

import { icon } from "./icons.js";

// ---------------------------------------------------------------------------
// Toasts (announced to screen readers)
// ---------------------------------------------------------------------------
let toastRegion;
export function toast(message, { ms = 3200 } = {}) {
  if (!toastRegion) {
    toastRegion = document.createElement("div");
    toastRegion.className = "toast-region";
    toastRegion.setAttribute("role", "status");
    toastRegion.setAttribute("aria-live", "polite");
    document.body.appendChild(toastRegion);
  }
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = message;
  toastRegion.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

// ---------------------------------------------------------------------------
// Modal dialogs (native <dialog>: focus trap + Esc to close built in)
// ---------------------------------------------------------------------------
/**
 * @param {{title: string, html: string, actions?: Array<{label, cls?, href?, onClick?, keepOpen?}>, onClose?: Function, labelledBy?: string, wide?: boolean}} opts
 */
export function openModal({ title, html, actions = [], onClose, wide = false }) {
  const d = document.createElement("dialog");
  d.className = "modal";
  if (wide) d.style.width = "min(760px, calc(100vw - 32px))";
  const titleId = `m${Math.random().toString(36).slice(2, 8)}`;
  d.setAttribute("aria-labelledby", titleId);
  d.innerHTML = `
    <button class="modal-close" type="button" aria-label="Close">${icon("close")}</button>
    <div class="modal-body">
      <h2 id="${titleId}">${title}</h2>
      ${html}
      ${actions.length ? `<div class="modal-actions">${actions
        .map((a, i) =>
          a.href
            ? `<a class="btn ${a.cls || "btn-ghost"}" href="${a.href}" data-i="${i}">${a.label}</a>`
            : `<button class="btn ${a.cls || "btn-ghost"}" type="button" data-i="${i}">${a.label}</button>`)
        .join("")}</div>` : ""}
    </div>`;
  document.body.appendChild(d);
  const close = () => d.close();
  d.querySelector(".modal-close").addEventListener("click", close);
  d.addEventListener("click", (e) => {
    if (e.target === d) close(); // click on backdrop
    const btn = e.target.closest("[data-i]");
    if (btn) {
      const a = actions[Number(btn.dataset.i)];
      if (a.onClick) a.onClick(e, { close, dialog: d });
      if (!a.href && !a.keepOpen) close();
    }
  });
  d.addEventListener("close", () => { onClose?.(); d.remove(); });
  d.showModal();
  return { dialog: d, close };
}

export function confirmModal({ title, html, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false }) {
  return new Promise((resolve) => {
    let ok = false;
    openModal({
      title,
      html,
      actions: [
        { label: confirmLabel, cls: danger ? "btn-secondary" : "btn-primary", onClick: () => { ok = true; } },
        { label: cancelLabel, cls: "btn-ghost" },
      ],
      onClose: () => resolve(ok),
    });
  });
}

/**
 * A large panel dialog whose body you control (game stations, quiz, wheel).
 * @returns {{dialog, body, close}}
 */
export function openPanel({ label, className = "", onClose } = {}) {
  const d = document.createElement("dialog");
  d.className = `modal game-dialog ${className}`;
  d.setAttribute("aria-label", label || "Panel");
  d.innerHTML = `<button class="modal-close" type="button" aria-label="Close">${icon("close")}</button><div class="modal-body"></div>`;
  document.body.appendChild(d);
  const close = () => d.open && d.close();
  d.querySelector(".modal-close").addEventListener("click", close);
  d.addEventListener("close", () => { onClose?.(); d.remove(); });
  d.showModal();
  return { dialog: d, body: d.querySelector(".modal-body"), close };
}
