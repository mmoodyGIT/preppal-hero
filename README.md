# PrepPal Hero

**AI-Powered Metaverse Brand Experience**, a university marketing final project.

PrepPal is a fictional student meal-prep brand ("Your week, prepped."). PrepPal Hero adds four things to it:

- **The game:** a walkable campus, a nutrition quiz that powers up your avatar, and wearable NFT rewards.
- **The Hero Pass:** a one-time 15%-off discount NFT.
- **PrepPal Chain:** a simulated blockchain that proves ownership and one-time redemption.
- **Prep:** an AI assistant that redeems the Hero Pass into an order.

**Live site:** https://preppal-repository.vercel.app · **Code:** https://github.com/mmoodyGIT/preppal-hero

> Everything about orders, payments, NFTs, wallets, and the blockchain is **SIMULATED**. No real money,
> crypto, or personal data is involved.

## Run it locally

The site is plain HTML, CSS, and JavaScript with no build step. It uses ES modules, so open it through a
local web server rather than double-clicking the HTML files.

- **Mac, easiest:** double-click **`Start PrepPal Offline.command`**. It opens the site at
  `http://localhost:8123`. Prep runs in its scripted **offline mode**, which works with no Wi-Fi.
- **Any computer with Python:** run `python3 -m http.server 8123` in this folder, then open
  `http://localhost:8123`.

## Deploy (Vercel + GitHub)

1. Push this folder to a GitHub repo named `preppal-hero`.
2. On vercel.com, choose **Add New… → Project → Import** the repo.
   - Framework preset: **Other**
   - Build command: none
   - Output directory: `.`
3. **Prep's AI mode:**
   - Get a free API key at [Google AI Studio](https://aistudio.google.com/apikey).
   - In Vercel, open **Project → Settings → Environment Variables** and add `GEMINI_API_KEY`.
   - Optional: set `GEMINI_MODEL` (defaults to `gemini-3.8-flash`).
   - Redeploy.
4. Every `git push` to `main` redeploys automatically.

The live site currently has **no key**, so Prep runs its scripted engine ("scripted mode"), which covers every demo flow. With a key, Prep uses Gemini, and if the AI is slow (over 8 s) or errors, it falls back to the scripted engine ("offline mode").

## Edit things in one place

| What | Where |
|---|---|
| Brand copy, plans, prices, extras, delivery, game thresholds, wheel odds, Hero Pass rules, team names, feedback form link, testing table | `js/config.js` |
| Colors, fonts, radii, spacing | `css/tokens.css` |
| Meals (names, descriptions, macros, tags, art) | `js/data/menu.js` |
| Quiz questions (48) | `js/data/questions.js` |
| Clothing NFTs (10) | `js/data/items.js` (art in `js/wardrobe.js`) |
| Prep's personality and rules | `api/_prep-system-prompt.js` |
| Demo setup: game always open, starter clothing | `js/config.js` → `demo` |

## Where every feature lives

| Feature | Files |
|---|---|
| Header, footer, SIMULATED ribbon | `js/nav.js`, `js/ui.js` |
| Saved state (`localStorage` key `preppal.v1`), demo seed, reset | `js/state.js` |
| Box pricing and orders | `js/pricing.js`, `js/box.js`, `js/pages/menu.js` |
| 14-day streak, Skip to Day 14, unlock | `js/unlock.js`, `js/pages/orders.js` |
| PrepPal Chain (wallet, SHA-256 blocks, verify, tamper) | `js/chain.js`, `js/pages/chain.js` |
| NFTs (mint, equip, redeem, metadata) | `js/nft.js`, `js/nft-records.js`, `js/cards.js` |
| Avatar (5 stages, tweening) and clothing layers | `js/avatar.js`, `js/wardrobe.js` |
| Locker | `js/locker-ui.js`, `js/pages/locker.js` |
| Campus map, HUD, stations | `js/campus.js`, `js/pages/play.js` |
| Fuel Quiz, scoring rules | `js/quiz.js`, `js/rules.js` |
| Prize Wheel | `js/wheel.js` |
| Prep chat, order card, offline engine | `js/prep-widget.js`, `js/prep-engine.js`, `api/chat.js` |
| Demo tools (gear button, or Shift+D) | `js/presenter.js` |
| KPI events | `js/metrics.js`, `js/pages/metrics.js` |
| Tests (scoring, odds, pricing, chain) | `tests/index.html`; open `/tests/` |

## Credits

- Built with Claude Code (Anthropic).
- Prep's online replies come from Google Gemini.
- All art is original SVG drawn in code.
- Fonts: Fraunces, DM Sans, and Fredoka (Google Fonts).
