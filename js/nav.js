// =============================================================================
// Shared header (demo ribbon + nav) and footer, built from CONFIG so every page
// stays in sync. Each page has <div id="site-header"> and <div id="site-footer">.
// =============================================================================

import { CONFIG } from "./config.js";
import { logoLockup } from "./brand-art.js";
import { icon } from "./icons.js";

function currentFile() {
  const f = location.pathname.split("/").pop();
  return f && f.includes(".") ? f : "index.html";
}

export function renderHeader() {
  const host = document.getElementById("site-header");
  if (!host) return;
  const here = currentFile();
  const items = CONFIG.nav
    .map((n) => {
      const current = n.href === here ? ' aria-current="page"' : "";
      const cls = n.highlight ? ' class="nav-play"' : "";
      return `<li><a href="${n.href}"${cls}${current}>${n.label}</a></li>`;
    })
    .join("");

  host.className = "site-top";
  host.innerHTML = `
    <div class="ribbon" role="note">
      <span class="long">${CONFIG.labels.ribbon.replace("SIMULATED", "<strong>SIMULATED</strong>")}</span>
      <span class="short">Fictional class demo · Orders, NFTs &amp; chain are <strong>SIMULATED</strong></span>
    </div>
    <header class="site-header">
      <div class="wrap header-inner">
        <a class="brand" href="index.html" aria-label="PrepPal home">${logoLockup()}</a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
          ${icon("menu")}<span>Menu</span>
        </button>
        <nav class="site-nav" id="site-nav" aria-label="Main"><ul>${items}</ul></nav>
      </div>
    </header>`;

  const toggle = host.querySelector(".nav-toggle");
  const nav = host.querySelector(".site-nav");
  const setOpen = (open) => {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.innerHTML = `${icon(open ? "close" : "menu")}<span>${open ? "Close" : "Menu"}</span>`;
  };
  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); toggle.focus(); }
  });
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
}

export function renderFooter() {
  const host = document.getElementById("site-footer");
  if (!host) return;
  const links = [...CONFIG.footerNav, ...CONFIG.nav.filter((n) => n.href !== "index.html")]
    .map((n) => `<li><a href="${n.href}">${n.label}</a></li>`)
    .join("");
  host.innerHTML = `
    <footer class="site-footer">
      <div class="footer-rule" aria-hidden="true"></div>
      <div class="wrap footer-grid">
        <div class="footer-brand">
          <a class="brand" href="index.html" aria-label="PrepPal home">${logoLockup()}</a>
          <p>${CONFIG.brand.tagline} Ready-to-heat meals for students, delivered to campus every ${CONFIG.delivery.day}.</p>
          <p class="small">${CONFIG.course}</p>
        </div>
        <nav class="footer-nav" aria-label="Footer">
          <h2>Explore</h2>
          <ul>${links}</ul>
        </nav>
        <div class="footer-note">
          <h2>About this demo</h2>
          <p>${CONFIG.labels.footer}</p>
        </div>
      </div>
      <div class="wrap footer-strip">
        <span>${CONFIG.labels.footerStripLeft}</span>
        <span>${CONFIG.labels.footerStripRight}</span>
      </div>
    </footer>`;
}
