// =============================================================================
// "⏩ Skip to Day 14 (Demo)" + the "You've unlocked PrepPal Hero!" moment.
// Used by My Orders, Play, the Menu confirmation, and the Demo tools panel.
// =============================================================================

import { CONFIG } from "./config.js";
import { getState } from "./state.js";
import { skipToDay14 } from "./box.js";
import { openModal, toast } from "./dialogs.js";
import { shortHash } from "./chain.js";
import { icon } from "./icons.js";
import { burst } from "./confetti.js";

const sim = '<span class="sim-badge">SIMULATED</span>';

export function showUnlockModal(accessPass) {
  const nft = accessPass || getState().nfts.find((n) => n.kind === "access");
  burst({ kind: "epic" });
  openModal({
    title: "You've unlocked PrepPal Hero! 🎉",
    html: `
      <p class="lead" style="margin-bottom:12px">14 days of PrepPal. PrepPal Campus is open, so go fuel your hero.</p>
      <div class="receipt">
        <dl>
          <dt>Access pass</dt><dd>${nft ? `${nft.name}` : "PrepPal Hero Access Pass"}</dd>
          <dt>Block type</dt><dd><code>ACCESS_PASS_MINT</code></dd>
          <dt>Transaction</dt><dd>${nft?.txHash ? `<a href="chain.html#${nft.txHash}"><code>${shortHash(nft.txHash)}</code></a>` : "minting…"}</dd>
        </dl>
      </div>
      <p class="small muted" style="margin:12px 0 0">Recorded on PrepPal Chain. ${sim}</p>`,
    actions: [
      { label: `${icon("gamepad")} Play PrepPal Hero`, cls: "btn-primary", href: "play.html" },
      { label: "View on PrepPal Chain", href: nft?.txHash ? `chain.html#${nft.txHash}` : "chain.html" },
    ],
  });
}

/** Run the skip and show the result. */
export async function runSkipToDay14() {
  const before = getState().orders.length;
  const res = await skipToDay14();
  if (res.added || res.justUnlocked) {
    showUnlockModal(res.accessPass);
  } else {
    toast(`Already at Day ${Math.min(before, CONFIG.streak.daysToUnlock)} of ${CONFIG.streak.daysToUnlock}. Streak complete ✓`);
  }
  return res;
}

export const skipButtonHTML = (label = "⏩ Skip to Day 14 (Demo)") =>
  `<button class="btn btn-ghost" type="button" data-skip-14>${label} <span class="sim-badge">SIMULATED</span></button>`;

// Any [data-skip-14] button anywhere runs the skip.
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-skip-14]");
  if (!b) return;
  e.preventDefault();
  b.disabled = true;
  runSkipToDay14().finally(() => { b.disabled = false; });
});
