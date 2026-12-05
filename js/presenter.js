// =============================================================================
// Presenter panel ("Demo tools"): gear button bottom-left, or Shift+D.
// Everything here is labeled demo-only. Forcing a wheel rarity requires
// Presenter mode, so normal odds are never affected unless it's switched on.
// =============================================================================

import { CONFIG } from "./config.js";
import { getState, setState, resetDemo } from "./state.js";
import { openModal, confirmModal, toast } from "./dialogs.js";
import { icon } from "./icons.js";

let gear;

function syncGear() {
  if (!gear) return;
  const on = getState().presenter.on;
  gear.classList.toggle("live", on);
  gear.setAttribute("aria-label", `Demo tools${on ? " (Presenter mode on)" : ""}. Shortcut Shift+D`);
}

const tool = (title, desc, control) => `<div class="tool"><div><strong>${title}</strong><p>${desc}</p></div>${control}</div>`;

function toolsHTML(s) {
  const p = s.presenter;
  return `
  <p class="muted small" style="margin-top:-4px">For the live presentation. Everything here is <span class="sim-badge">SIMULATED</span>. Shortcut: <kbd>Shift</kbd> + <kbd>D</kbd></p>
  <div class="demo-tools">
    ${tool("⏩ Skip to Day 14", `Fill the order streak (now ${Math.min(s.orders.length, CONFIG.streak.daysToUnlock)}/${CONFIG.streak.daysToUnlock}) and play the unlock moment.`,
      `<button type="button" class="btn btn-secondary btn-sm" data-t="skip">Skip</button>`)}
    ${tool("Add 1 wheel spin", `You have ${s.game.spins || 0}.`, `<button type="button" class="btn btn-secondary btn-sm" data-t="spin">+1 spin</button>`)}
    ${tool("Next quiz run scores 1,000", p.nextRunScore ? "<b>On:</b> the next run will finish at 1,000." : "Demo boost for the Hero Pass moment.",
      `<button type="button" class="btn btn-secondary btn-sm" data-t="boost">${p.nextRunScore ? "Cancel" : "Boost"}</button>`)}
    ${tool("Grant Hero Pass", "Mint a 15%-off Hero Pass now (only if none is active).", `<button type="button" class="btn btn-secondary btn-sm" data-t="pass">Grant</button>`)}
    ${tool("Jump to stage", "Set your hero's best stage.", `<div class="seg" role="group" aria-label="Jump to stage">${CONFIG.stages.map((st) => `<button type="button" class="chip" data-t="stage" data-stage="${st.id}" title="${st.name}" style="min-height:32px;padding:4px 10px">${st.id}</button>`).join("")}</div>`)}
    <div class="tool" style="flex-wrap:wrap">
      <div><strong>Presenter mode</strong><p>Unlocks demo-only controls like forcing the next wheel rarity. Normal odds are untouched while it's off.</p></div>
      <label class="switch"><input type="checkbox" id="pt-presenter" ${p.on ? "checked" : ""}><span class="track"></span><span class="visually-hidden">Presenter mode</span></label>
    </div>
    ${tool("Force next spin rarity", p.on ? "Demo only. Applies to one spin, then clears." : "Turn on Presenter mode to use this.",
      `<select data-t="force" ${p.on ? "" : "disabled"} aria-label="Force next spin rarity" style="padding:6px 8px;border-radius:8px;border:1.5px solid var(--pp-line)">
        <option value="">Off (real odds)</option>${CONFIG.rarities.map((r) => `<option value="${r.id}" ${p.forceRarity === r.id ? "selected" : ""}>${r.name}</option>`).join("")}</select>`)}
    <div class="tool">
      <div><strong>Sound</strong><p>Wheel ticks. Off by default.</p></div>
      <label class="switch"><input type="checkbox" id="pt-sound" ${s.settings.sound ? "checked" : ""}><span class="track"></span><span class="visually-hidden">Sound</span></label>
    </div>
    ${tool("Reset demo", "Back to the pre-filled state (9/14 days, starter threads). KPI events are kept.", `<button type="button" class="btn btn-secondary btn-sm" data-t="reset">${icon("refresh")} Reset</button>`)}
  </div>`;
}

export function openPresenter() {
  const { dialog, close } = openModal({ title: "Demo tools", html: `<div data-tools>${toolsHTML(getState())}</div>` });
  const host = dialog.querySelector("[data-tools]");
  const rerender = () => { host.innerHTML = toolsHTML(getState()); syncGear(); };

  host.addEventListener("change", (e) => {
    if (e.target.id === "pt-presenter") {
      setState((st) => { st.presenter.on = e.target.checked; if (!e.target.checked) st.presenter.forceRarity = null; });
      toast(e.target.checked ? "Presenter mode on" : "Presenter mode off");
      rerender();
    }
    if (e.target.id === "pt-sound") setState((st) => { st.settings.sound = e.target.checked; });
    if (e.target.dataset.t === "force") {
      setState((st) => { st.presenter.forceRarity = st.presenter.on ? e.target.value || null : null; });
      toast(e.target.value ? `Next spin forced: ${e.target.value} (demo only)` : "Real odds restored");
    }
  });

  host.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-t]");
    if (!b || b.tagName === "SELECT") return;
    const t = b.dataset.t;
    if (t === "skip") {
      close();
      const { runSkipToDay14 } = await import("./unlock.js");
      runSkipToDay14();
    }
    if (t === "spin") { setState((st) => { st.game.spins = (st.game.spins || 0) + 1; }); toast("+1 wheel spin"); rerender(); }
    if (t === "boost") { setState((st) => { st.presenter.nextRunScore = st.presenter.nextRunScore ? null : 1000; }); rerender(); }
    if (t === "pass") {
      const { activeHeroPass, mintHeroPass } = await import("./nft.js");
      if (activeHeroPass()) { toast(`You already have an active Hero Pass: ${activeHeroPass().code}`); return; }
      b.disabled = true;
      const nft = await mintHeroPass({ source: "demo-tools" });
      toast(`Hero Pass minted: <b>${nft.code}</b>`);
      rerender();
    }
    if (t === "stage") {
      const n = Number(b.dataset.stage);
      setState((st) => { st.game.bestStage = n; st.game.currentStage = n; });
      toast(`Hero set to stage ${n}: ${CONFIG.stages[n - 1].name}`);
    }
    if (t === "reset") {
      close();
      const ok = await confirmModal({
        title: "Reset the demo?",
        html: "<p>This clears orders, NFTs, game progress, and PrepPal Chain on this device, then restores the pre-filled demo state.</p>",
        confirmLabel: "Reset demo",
        danger: true,
      });
      if (ok) {
        resetDemo();
        toast("Demo reset ✓");
        setTimeout(() => location.reload(), 500);
      }
    }
  });
}

export function mountPresenter() {
  if (gear) return;
  gear = document.createElement("button");
  gear.type = "button";
  gear.className = "presenter-gear";
  gear.innerHTML = icon("gear");
  document.body.appendChild(gear);
  syncGear();
  gear.addEventListener("click", openPresenter);
  document.addEventListener("keydown", (e) => {
    const typing = e.target.closest?.("input, textarea, select, [contenteditable]");
    if (!typing && e.shiftKey && (e.key === "D" || e.key === "d")) {
      e.preventDefault();
      if (!document.querySelector("dialog[open]")) openPresenter();
    }
  });
}
