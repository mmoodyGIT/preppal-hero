// Ask Prep: full-page chat + what Prep can do + limits & privacy.
import { CONFIG } from "../config.js";
import { mountShell, esc, $ } from "../ui.js";
import { mountEmbeddedPrep } from "../prep-widget.js";
import { icon } from "../icons.js";

mountShell("prep");
const slot = (n) => $(`[data-slot="${n}"]`);

mountEmbeddedPrep(slot("chat"));
slot("can").innerHTML = CONFIG.prep.can.map((t) => `<li>${icon("check")}<span>${esc(t)}</span></li>`).join("");
slot("limits").innerHTML = CONFIG.prep.limits.map((t) => `<li>${icon("close")}<span>${esc(t)}</span></li>`).join("");
if (CONFIG.prep.geminiGemUrl) {
  slot("gem-link").innerHTML = `<a class="btn btn-ghost btn-sm" href="${esc(CONFIG.prep.geminiGemUrl)}" target="_blank" rel="noopener">Open Prep in Gemini ${icon("external")}</a>`;
}
