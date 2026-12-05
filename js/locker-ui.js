// =============================================================================
// Locker UI pieces shared by locker.html and the in-game Locker Room station:
// avatar customizer (free looks + equip owned threads) and the NFT detail view.
// =============================================================================

import { CONFIG } from "./config.js";
import { getState, setState, onState } from "./state.js";
import { createAvatar, LOOK_OPTIONS } from "./avatar.js";
import { nftCardHTML, nftArt, RARITY_LABEL } from "./cards.js";
import { clothingNFTs, nftByToken, equip, unequip, isEquipped, equippedItems, metadataFor, countOwned, displayTokenId } from "./nft.js";
import { shortHash, shortAddr } from "./chain.js";
import { openModal, toast } from "./dialogs.js";
import { openPrep } from "./prep-widget.js";
import { icon } from "./icons.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (iso) => { try { return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); } catch { return iso; } };

export function copyText(text, msg = "Copied") {
  try { navigator.clipboard.writeText(text).then(() => toast(msg), () => toast(text)); } catch { toast(text); }
}

// ---------------------------------------------------------------------------
// Customizer
// ---------------------------------------------------------------------------
function swatches(name, colors, current, labels) {
  return `<div class="swatches" role="radiogroup" aria-label="${name}">${colors
    .map((c, i) => `<label class="swatch" title="${labels ? labels[i] : `Option ${i + 1}`}"><input type="radio" name="${name}" value="${i}" ${i === current ? "checked" : ""}><span style="background:${c}"></span><span class="visually-hidden">${labels ? labels[i] : `${name} ${i + 1}`}</span></label>`)
    .join("")}</div>`;
}

/**
 * @param {HTMLElement} host
 * @param {{stageOverride?: number}} opts
 */
export function mountCustomizer(host) {
  const s0 = getState();
  let previewStage = s0.game.bestStage || 1;
  host.innerHTML = `
    <div class="customizer">
      <div class="cz-preview">
        <div class="cz-avatar" data-cz="avatar"></div>
        <div class="cz-stage">
          <span class="small muted">Preview stage</span>
          <div class="seg" role="radiogroup" aria-label="Preview stage" data-cz="stages">
            ${CONFIG.stages.map((st) => `<label><input type="radio" name="cz-stage" value="${st.id}" ${st.id === previewStage ? "checked" : ""}><span title="${esc(st.name)}">${st.id}</span></label>`).join("")}
          </div>
          <span class="small" data-cz="stage-name"></span>
        </div>
      </div>
      <div class="cz-controls">
        <h3>Look <span class="muted small" style="font-family:var(--font-body)">Free, anytime</span></h3>
        <div class="cz-row"><span>Skin tone</span>${swatches("cz-skin", LOOK_OPTIONS.skin, s0.avatar.skin)}</div>
        <div class="cz-row"><span>Hair</span>
          <div class="seg wide" role="radiogroup" aria-label="Hair style">${LOOK_OPTIONS.hairStyle.map((h, i) => `<label><input type="radio" name="cz-hairStyle" value="${i}" ${i === s0.avatar.hairStyle ? "checked" : ""}><span>${h}</span></label>`).join("")}</div>
        </div>
        <div class="cz-row"><span>Hair color</span>${swatches("cz-hairColor", LOOK_OPTIONS.hairColor, s0.avatar.hairColor, LOOK_OPTIONS.hairColorNames)}</div>
        <div class="cz-row"><span>Base outfit</span>${swatches("cz-outfit", LOOK_OPTIONS.outfit, s0.avatar.outfit, LOOK_OPTIONS.outfitNames)}</div>
        <h3 style="margin-top:18px">Your threads <span class="muted small" style="font-family:var(--font-body)">Tap to equip</span></h3>
        <div class="equip-grid" data-cz="threads"></div>
      </div>
    </div>`;

  const av = createAvatar(host.querySelector('[data-cz="avatar"]'), {
    stage: previewStage,
    look: s0.avatar,
    items: equippedItems(),
  });

  const renderThreads = () => {
    const list = clothingNFTs();
    const seen = new Set();
    host.querySelector('[data-cz="threads"]').innerHTML = list.length
      ? list.filter((n) => (seen.has(n.itemId) && !isEquipped(n.tokenId) ? false : (seen.add(n.itemId), true)))
          .map((n) => `<button type="button" class="equip-chip ${isEquipped(n.tokenId) ? "on" : ""}" data-rarity="${n.rarity}" data-equip="${n.tokenId}" aria-pressed="${isEquipped(n.tokenId)}">
            <span class="eq-art">${nftArt(n)}</span><span class="eq-name">${esc(n.name)}</span><span class="eq-state">${isEquipped(n.tokenId) ? "Equipped ✓" : "Equip"}</span></button>`).join("")
      : `<p class="muted small">No threads yet. Spin the Prize Wheel to win some.</p>`;
    host.querySelector('[data-cz="stage-name"]').textContent = CONFIG.stages.find((x) => x.id === av.stage)?.name || "";
  };
  renderThreads();

  host.addEventListener("change", (e) => {
    const t = e.target;
    if (t.name === "cz-stage") { av.setStage(Number(t.value)); renderThreads(); return; }
    const m = /^cz-(skin|hairStyle|hairColor|outfit)$/.exec(t.name);
    if (m) {
      setState((s) => { s.avatar[m[1]] = Number(t.value); });
      av.setLook({ [m[1]]: Number(t.value) });
    }
  });
  host.addEventListener("click", (e) => {
    const b = e.target.closest("[data-equip]");
    if (!b) return;
    const tok = b.dataset.equip;
    if (isEquipped(tok)) unequip(tok); else equip(tok);
    av.setItems(equippedItems());
    renderThreads();
  });
  onState(() => { av.setItems(equippedItems()); renderThreads(); });
  return av;
}

// ---------------------------------------------------------------------------
// NFT detail view
// ---------------------------------------------------------------------------
export function openNFTDetail(tokenId) {
  const nft = nftByToken(tokenId);
  if (!nft) return;
  const meta = metadataFor(nft);
  const item = { perk: meta.perk };
  const rarity = RARITY_LABEL[nft.rarity];
  const edition = nft.edition ? `#${String(nft.edition).padStart(4, "0")}${nft.maxSupply ? ` of ${nft.maxSupply.toLocaleString()}` : ""}` : "—";
  const isPass = nft.kind === "discount";
  const rows = [
    ["Collection", esc(nft.collection)],
    ["Rarity", rarity],
    ["Edition", edition],
    ["Token ID", `<code>${esc(nft.tokenId)}</code> (${displayTokenId(nft.tokenId)})`],
    ["Owner", `<code title="${esc(nft.owner || "")}">${shortAddr(nft.owner)}</code> (you)`],
    ["Minted", fmt(nft.mintedAt)],
    ["Mint tx", nft.txHash ? `<a href="chain.html#${nft.txHash}"><code>${shortHash(nft.txHash)}</code></a>` : "minting…"],
  ];
  if (isPass) {
    rows.push(["Code", `<code><b>${esc(nft.code)}</b></code>`]);
    rows.push(["Status", nft.status === "redeemed" ? `<b style="color:var(--bad)">Redeemed</b> in order ${esc(nft.redeemedOrder)}` : `<b style="color:var(--ok)">Active</b> · 1 use`]);
    rows.push(["Expires", fmt(nft.expires)]);
    if (nft.redeemedTx) rows.push(["Redeem tx", `<a href="chain.html#${nft.redeemedTx}"><code>${shortHash(nft.redeemedTx)}</code></a>`]);
  }
  const actions = [];
  if (nft.kind === "clothing") {
    actions.push({
      label: isEquipped(nft.tokenId) ? "Unequip" : `${icon("hanger")} Equip`,
      cls: "btn-primary",
      onClick: () => { if (isEquipped(nft.tokenId)) { unequip(nft.tokenId); toast(`Unequipped ${nft.name}`); } else { equip(nft.tokenId); toast(`Equipped ${nft.name} ✓`); } },
    });
  }
  if (isPass && nft.status === "active") {
    actions.push({ label: `${icon("chat")} Redeem with Prep`, cls: "btn-primary", onClick: () => openPrep({ prefill: `I want to use my code ${nft.code}` }) });
  }
  actions.push({ label: "View on PrepPal Chain", href: nft.txHash ? `chain.html#${nft.txHash}` : "chain.html" });

  openModal({
    title: esc(nft.name),
    wide: true,
    html: `
      <div class="nft-detail">
        <div class="nft-detail-art nft-card" data-rarity="${nft.rarity}"><span class="nft-art">${nftArt(nft, { label: nft.name })}</span></div>
        <div>
          <p style="margin-top:0"><span class="sim-badge">SIMULATED NFT</span> ${countOwned(nft.itemId) > 1 ? `<span class="pill">You own ${countOwned(nft.itemId)}×</span>` : ""}</p>
          <div class="receipt"><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></div>
          ${item.perk ? `<div class="notice" style="margin-top:12px">${icon("sparkle")}<p><b>${esc(item.perk)}</b></p></div>` : ""}
          <details style="margin-top:12px"><summary>Metadata (ERC-721 style JSON)</summary><pre class="json">${esc(JSON.stringify(meta, null, 2))}</pre></details>
        </div>
      </div>`,
    actions,
  });
}

/** Grid of NFT cards; clicking a card opens details. */
export function nftGridHTML(nfts) {
  const counts = {};
  nfts.forEach((n) => (counts[n.itemId] = (counts[n.itemId] || 0) + 1));
  return nfts.map((n) => nftCardHTML(n, { count: counts[n.itemId], equipped: isEquipped(n.tokenId) })).join("");
}

export function wireGrid(root) {
  root.addEventListener("click", (e) => {
    const c = e.target.closest(".nft-card[data-token]");
    if (c && c.dataset.token) openNFTDetail(c.dataset.token);
  });
}
