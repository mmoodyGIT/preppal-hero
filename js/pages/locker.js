// My Locker: wallet, avatar customizer + equip, Hero Pass, owned NFTs, and "collect them all".
import { CONFIG } from "../config.js";
import { mountShell, esc, $ } from "../ui.js";
import { getState, onState } from "../state.js";
import { ITEMS } from "../data/items.js";
import { ensureChain, identicon } from "../chain.js";
import { clothingNFTs, heroPasses } from "../nft.js";
import { mountCustomizer, nftGridHTML, wireGrid, openNFTDetail, copyText } from "../locker-ui.js";
import { nftCardHTML } from "../cards.js";
import { icon } from "../icons.js";

mountShell("locker");
const slot = (n) => $(`[data-slot="${n}"]`);
const rarityName = (id) => CONFIG.rarities.find((r) => r.id === id)?.name || "";

function renderWallet() {
  const w = getState().wallet;
  slot("wallet").innerHTML = w
    ? `<div class="wallet-row">${identicon(w.address, 48)}
        <div><div class="small muted">Your PrepPal Wallet <span class="sim-badge">SIMULATED</span></div>
        <code class="addr">${w.address}</code></div>
        <button class="btn btn-ghost btn-sm" type="button" data-copy="${w.address}">${icon("copy")} Copy</button></div>
       <p class="small muted" style="margin:10px 0 0">A random address created on this device. No keys, no seed phrase, no real crypto.</p>`
    : `<p class="muted">Creating your wallet…</p>`;
}

function render() {
  renderWallet();
  const clothes = clothingNFTs();
  const owned = new Set(clothes.map((n) => n.itemId));
  slot("owned-count").textContent = `· ${owned.size} of ${ITEMS.length} threads collected`;
  slot("owned").innerHTML = clothes.length ? nftGridHTML([...clothes].reverse()) : `<p class="muted">No threads yet.</p>`;
  slot("missing").innerHTML = ITEMS.filter((it) => !owned.has(it.id))
    .map((it) => `<div class="nft-slot" data-rarity="${it.rarity}" aria-label="${esc(it.name)}, ${rarityName(it.rarity)}, not collected yet">
      <span class="q" aria-hidden="true">?</span><span>${rarityName(it.rarity)}</span><b>${esc(it.name)}</b></div>`)
    .join("") || `<p class="muted">You've collected every thread. Legendary status. 🏆</p>`;

  const passes = heroPasses();
  slot("passes").innerHTML = passes.length
    ? `<div class="nft-grid passes">${[...passes].reverse().map((p) => nftCardHTML(p)).join("")}</div>`
    : `<div class="card card-dashed"><p style="margin:0">No Hero Pass yet. Score <b>${CONFIG.rewards.heroThreshold.toLocaleString()}+</b> in the Fuel Quiz to earn a one-time <b>${CONFIG.heroPass.percent}% off</b> your next order. <a href="play.html">Play now</a></p></div>`;
}

mountCustomizer(slot("customizer"));
wireGrid(slot("owned"));
wireGrid(slot("passes"));
render();
onState(render);
ensureChain().then(render);

document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-copy]");
  if (c) copyText(c.dataset.copy, "Wallet address copied");
});

// Deep link: locker.html#PHT-0001 opens that NFT
if (location.hash.length > 1) ensureChain().then(() => openNFTDetail(decodeURIComponent(location.hash.slice(1))));
