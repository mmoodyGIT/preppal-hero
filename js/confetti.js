// =============================================================================
// Tiny confetti / gold-burst effect (no library, works offline).
// Skipped entirely when the user prefers reduced motion.
// =============================================================================

const PALETTES = {
  epic: ["#7b3fc4", "#b48ce8", "#f4944e", "#244b35", "#ffd27a"],
  legendary: ["#d9a521", "#ffe08a", "#fff4cc", "#f4944e", "#b8860b"],
  hero: ["#244b35", "#6aa84f", "#f4944e", "#ffd27a", "#fdf1dc"],
};

export function burst({ kind = "epic", count = 140, ms = 2200 } = {}) {
  if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = PALETTES[kind] || PALETTES.epic;
  const c = document.createElement("canvas");
  c.setAttribute("aria-hidden", "true");
  c.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:300";
  document.body.appendChild(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = (c.width = innerWidth * dpr);
  const H = (c.height = innerHeight * dpr);
  const ctx = c.getContext("2d");
  const parts = Array.from({ length: kind === "legendary" ? count * 1.6 : count }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
    const v = (8 + Math.random() * 12) * dpr;
    return {
      x: W / 2 + (Math.random() - 0.5) * W * 0.2,
      y: H * 0.55,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      w: (5 + Math.random() * 6) * dpr,
      h: (8 + Math.random() * 8) * dpr,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: colors[(Math.random() * colors.length) | 0],
      star: kind === "legendary" && Math.random() < 0.35,
    };
  });
  const t0 = performance.now();
  (function frame(t) {
    const life = (t - t0) / ms;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.35 * dpr;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.color;
      if (p.star) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 ? p.w * 0.45 : p.w;
          const ang = (i * Math.PI) / 5;
          ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (life < 1) requestAnimationFrame(frame);
    else c.remove();
  })(t0);
}
