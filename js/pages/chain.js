// PrepPal Chain explorer: blocks, verify integrity, tamper demo, search, verify ownership.
import { mountShell, hydrate, esc, fmtDateTime, $ } from "../ui.js";
import { getState, onState } from "../state.js";
import { ensureChain, verifyChain, tamperDemo, searchChain, shortHash, shortAddr, identicon, TX_TYPES } from "../chain.js";
import { getState as gs } from "../state.js";
import { copyText } from "../locker-ui.js";
import { icon } from "../icons.js";
import { CONFIG } from "../config.js";

mountShell("chain");
const slot = (n) => $(`[data-slot="${n}"]`);
let openHash = location.hash.startsWith("#0x") ? location.hash.slice(1) : null;

const who = (addr) => {
  const w = getState().wallet?.address;
  if (!addr) return "—";
  if (addr === CONFIG.chain.mintFromAddress) return `<span title="${addr}">Mint (0x0…0)</span>`;
  return `<code title="${addr}">${shortAddr(addr)}</code>${addr === w ? ' <span class="pill" style="padding:0 6px">you</span>' : ""}`;
};

function blockRows(blocks) {
  return blocks.map((b) => `
    <tr class="blk ${b.hash === openHash ? "open" : ""}" data-hash="${b.hash}" tabindex="0" aria-expanded="${b.hash === openHash}">
      <td><b>#${b.index}</b></td>
      <td>${fmtDateTime(b.timestamp)}</td>
      <td><span class="tx-badge" data-type="${b.type}">${b.type}</span></td>
      <td>${b.tokenId ? `<code>${esc(b.tokenId)}</code>` : "—"}</td>
      <td class="nowrap">${who(b.from)} → ${who(b.to)}</td>
      <td><code>${shortHash(b.hash)}</code> <button class="icon-btn" type="button" data-copy="${b.hash}" aria-label="Copy hash">${icon("copy")}</button></td>
    </tr>
    ${b.hash === openHash ? `<tr class="blk-json"><td colspan="6"><pre class="json">${esc(JSON.stringify(b, null, 2))}</pre></td></tr>` : ""}`).join("");
}

function render() {
  const s = getState();
  const w = s.wallet;
  slot("wallet").innerHTML = w
    ? `<h2 style="font-size:1.4rem">Your PrepPal Wallet <span class="sim-badge">SIMULATED</span></h2>
       <div class="wallet-row">${identicon(w.address, 48)}<code class="addr">${w.address}</code>
       <button class="btn btn-ghost btn-sm" type="button" data-copy="${w.address}">${icon("copy")} Copy</button></div>
       <p class="small muted" style="margin:10px 0 0">${s.nfts.length} tokens owned · no keys, seed phrases, or real crypto.</p>`
    : "<p>Creating wallet…</p>";
  const blocks = [...s.chain].reverse();
  slot("block-count").textContent = `· ${s.chain.length}`;
  slot("blocks").innerHTML = `<thead><tr><th>Block</th><th>Time</th><th>Type</th><th>Token</th><th>From → To</th><th>Hash</th></tr></thead><tbody>${blockRows(blocks)}</tbody>`;
  if (openHash) {
    const row = document.querySelector(`tr[data-hash="${openHash}"]`);
    if (row && !row.dataset.scrolled) { row.dataset.scrolled = "1"; row.scrollIntoView({ block: "center" }); }
  }
}

// Explainer
const points = [
  ["shield", "<b>Simulated here:</b> blocks live in your browser and are hashed with real SHA-256. A real version would run on a low-fee public chain."],
  ["sparkle", "<b>NFTs as ERC-721 tokens:</b> each item has a token ID, an owner, and metadata, plus an edition number against a published max supply."],
  ["ticket", "<b>Redemption checked on-chain:</b> a store's checkout (POS) would read the chain before applying a Hero Pass, so a used pass can't be reused."],
  ["link", "<b>Custodial wallets:</b> PrepPal would hold wallets for students, so nobody needs crypto knowledge, seed phrases, or real money."],
];
slot("explainer").innerHTML = points.map(([i, t]) => `<li>${icon(i)}<span>${t}</span></li>`).join("");

// Verify + tamper
const result = (ok, html) => `<div class="notice ${ok ? "green" : ""}">${icon(ok ? "check" : "close")}<p>${html}</p></div>`;
$('[data-act="verify"]').addEventListener("click", async () => {
  await ensureChain();
  const r = await verifyChain();
  slot("verify-result").innerHTML = r.ok
    ? result(true, `✅ <b>Chain valid — ${r.count} blocks verified.</b> Every hash matches its contents and links to the block before it.`)
    : result(false, `❌ <b>Block #${r.badIndex}: ${r.reason}.</b>`);
});
$('[data-act="tamper"]').addEventListener("click", async () => {
  await ensureChain();
  const t = await tamperDemo();
  if (!t) { slot("verify-result").innerHTML = result(false, "Mint a few NFTs first so there's something to tamper with."); return; }
  slot("verify-result").innerHTML = result(false, `❌ <b>Block #${t.target} hash mismatch — tampering detected.</b><br>
    In a temporary copy, someone changed block #${t.target}'s data to <code>${esc(t.after)}</code>. Its SHA-256 no longer matches, so every later link breaks.<br>
    <span class="small">The copy was thrown away; the real chain is untouched. Click <b>Verify</b> to confirm.</span>`);
});

// Search + ownership
$('[data-act="search"]').addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("#chain-q").value;
  const hits = searchChain(q);
  slot("search-result").innerHTML = !q.trim() ? "" : hits.length
    ? `<p class="small muted" style="margin:10px 0 6px">${hits.length} matching ${hits.length === 1 ? "block" : "blocks"}:</p><ul class="hit-list">${hits.slice(-8).reverse().map((b) => `<li><button class="link-btn" type="button" data-open="${b.hash}">#${b.index} · ${b.type}${b.tokenId ? ` · ${esc(b.tokenId)}` : ""}</button> <code>${shortHash(b.hash)}</code></li>`).join("")}</ul>`
    : `<p class="small muted" style="margin-top:10px">No blocks match “${esc(q)}”.</p>`;
});
$('[data-act="owner"]').addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("#owner-q").value.trim();
  if (!q) return;
  const mints = searchChain(q).filter((b) => b.tokenId && b.type !== "REDEEM" && b.type !== "GENESIS");
  const s = gs();
  if (!mints.length) { slot("owner-result").innerHTML = `<p class="small muted" style="margin-top:10px">No token “${esc(q)}” on PrepPal Chain.</p>`; return; }
  slot("owner-result").innerHTML = mints.map((m) => {
    const nft = s.nfts.find((n) => n.tokenId === m.tokenId);
    const redeem = s.chain.find((b) => b.type === "REDEEM" && b.tokenId === m.tokenId);
    return `<div class="notice green" style="margin-top:10px">${icon("shield")}<p><b>${esc(m.tokenId)}</b> · ${esc(m.data.item || "")}<br>
      Owner: <code>${shortAddr(m.to)}</code>${m.to === s.wallet?.address ? " (your wallet)" : ""} · minted in <button class="link-btn" type="button" data-open="${m.hash}">#${m.index}</button><br>
      ${nft?.kind === "discount" ? (redeem ? `Status: <b>Redeemed</b> in tx <button class="link-btn" type="button" data-open="${redeem.hash}">${shortHash(redeem.hash)}</button>` : "Status: <b>Active</b> (not redeemed)") : "Status: owned"}</p></div>`;
  }).join("");
});

// Row expand + copy + jump
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-copy]");
  if (c) { e.stopPropagation(); copyText(c.dataset.copy, "Copied"); return; }
  const o = e.target.closest("[data-open]");
  if (o) { openHash = o.dataset.open; history.replaceState(null, "", `#${openHash}`); render(); document.querySelector(`tr[data-hash="${openHash}"]`)?.scrollIntoView({ block: "center" }); return; }
  const row = e.target.closest("tr.blk");
  if (row) { openHash = openHash === row.dataset.hash ? null : row.dataset.hash; render(); }
});
document.addEventListener("keydown", (e) => {
  const row = e.target.closest?.("tr.blk");
  if (row && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openHash = openHash === row.dataset.hash ? null : row.dataset.hash; render(); document.querySelector(`tr[data-hash="${row.dataset.hash}"]`)?.focus(); }
});

hydrate(document);
render();
onState(render);
ensureChain().then(render);
