# PrepPal — Brand Reference

The source of truth for how PrepPal Hero should look and sound. Every value here is also in
`js/config.js` (copy, prices, thresholds) or `css/tokens.css` (colors, fonts, radii), so the team
can change it in one place.

Anything marked **`TODO-BRAND`** is a guess and needs the team to confirm it.

## Where this came from

No screenshots or saved HTML were in the project folder, so these were pulled from PrepPal files
found in `~/Downloads`:

| # | Source | What it gave us |
|---|---|---|
| S1 | `PrepPal — Updated Chatbot Presentation.pdf` (Nov 11, 2026, 10 slides) | Logo, plans and prices, extras, delivery rules, everything about Prep, the deck palette |
| S2 | `PrePal website.pdf`, "Proposal: Live Macro Calculator for the PrepPal Demo" (Nov 10, 2026) | The 8 sample meals and their illustrative macros |
| S3 | `PrepPal_40s_Promo.mp4` (Nov 10, 2026), frames sampled every 4 s | The website's visual system: fonts, two-tone headlines, plan cards, meal art, Prep chat UI, CTA section, tone of voice |

Colors were sampled from rendered pixels, so they're accurate to roughly ±2 per channel.
Reference images are in `brand-reference/`: the old logo and a contact sheet of the video frames.
They're for the team only and aren't linked from the site.

---

## 1. Logo and wordmark

- **Icon:** a glass meal-prep container drawn in a thick deep-green outline. The lid is lifted on
  the left, and the container holds leafy greens, broccoli, sweet-potato coins, and a grain portion.
  Out of the top right pops a **cream speech bubble with a happy face** (closed `^^` eyes and a small
  smile) with three short **orange spark lines**. The bubble is Prep.
- **Wordmark:** "**Prep**" in deep green + "**Pal**" in terracotta, one word, heavy rounded geometric
  sans with a single-story `a`.
  - Closest Google Font: **Fredoka 600/700** `TODO-BRAND` (the original looks like custom art).
- **Lockups seen:**
  1. Icon stacked over the wordmark (deck title slide, footer corner)
  2. Logo on a soft sage circle with "YOUR WEEK, PREPPED." in small letter-spaced caps beneath (video hero)
  3. Logo on a cream rounded card over the deep-green CTA section (video end card)
- **For this build:** the logo is redrawn as original inline SVG in `assets/logo.svg`, and Prep's
  chat avatar is the speech-bubble face on its own.

## 2. Color palette

| Token | Hex | Where it was seen | Use |
|---|---|---|---|
| `--pp-green` | **#244B35** | Known brand primary + theme-color. Sampled `#244C38` (site) and `#1B4D2E` (deck bar) | Headlines, nav, chat header, user bubbles, dark sections |
| `--pp-green-ink` | #2F4A35 | Logo outline and "Prep" letters | Logo only |
| `--pp-green-700` | #3C6249 | Decorative circles on the dark CTA section | Hover on dark, decor |
| `--pp-sage` | #6E8A56 | Second line of two-tone headlines ("Your way.", "no stress.") | Large display text only (3.6:1 on cream) |
| `--pp-sage-border` | #5A7A62 | Border of the featured plan card | Selected/featured borders |
| `--pp-sage-tint` | #E1E9DA | Circle behind the hero logo | Illustration backdrops |
| `--pp-sage-wash` | #ECF0E4 | Featured ("Standard") plan card fill | Selected states, highlights |
| `--pp-bubble` | #F0F4EC | Prep's chat bubble | Bot messages |
| `--pp-cream` | #F6F4EC | Page background (site); deck uses #F8F5F0 | `body` background |
| `--pp-card` | #FCFCF6 | Plan cards, chat body | Cards |
| `--pp-line` | #E4E4DC | Card borders | Hairlines |
| `--pp-peach-tint` | #F2E6D6 | Circle behind meal illustrations | Illustration backdrops |
| `--pp-orange` | **#ED8539** | Prices, "+" on extras chips, eyebrow rule | Decoration only (see contrast notes) |
| `--pp-orange-price` | #CC6619 | (darkened from the video's price orange for contrast) | Prices at 24px+ bold |
| `--pp-orange-text` | #AD4E0E | (darkened for contrast) | Small orange text, SIMULATED badges |
| `--pp-orange-cta` | #F4944E | "Meet Prep. Try the demo." button | CTA button fill (with deep-green text) |
| `--pp-orange-deep` | #E85D04 | Deck rules and "Fictional brand. Demo only." caveats | Large caveat headings, deck-style rules |
| `--pp-green-deep` | #1B3A28 | (darkened brand green) | Text on orange buttons |
| `--pp-terracotta` | #D6794D | "Pal" in the logo | Logo only |
| `--pp-text` | #1F2A22 | Body copy | Body text |
| `--pp-muted` | #5F675F | "5 meals each week", footers | Secondary text |

**Contrast notes (WCAG AA, measured):**
- `--pp-orange` #ED8539 on cream is only 2.4:1, so it's **decoration only** (rules, chip "+", sparks).
- Prices: `--pp-orange-price` #CC6619 (3.5:1), **only at 24px+ bold**, which counts as large text.
- Any small orange text (caveats, the `SIMULATED` badge): `--pp-orange-text` #AD4E0E (4.9:1).
- CTA button: orange #F4944E with **`--pp-green-deep` #1B3A28 bold text** (5.5:1), the same look as
  the video. Brand green #244B35 on that orange is only 4.3:1.
- `--pp-sage` #6E8A56 is 3.5:1, so it's for **display headlines only**.
- Deep green on cream is 8.9:1, and body text #1F2A22 is 13.5:1.

**Game-only extras** (rarity frames): Common #9AA3A8 silver, Rare #2F6FD6 blue, Epic #7B3FC4 purple,
Legendary #D9A521 gold with a shimmer.

## 3. Typography

| Role | Seen as | Google Font | Weights |
|---|---|---|---|
| Display headlines | Soft bracketed serif, low contrast ("Big week? Small kitchen?", "Dinner, handled.") | **Fraunces** `TODO-BRAND` (closest match; could also be a commercial serif) | 600 |
| Body, UI, buttons, prices | Geometric grotesk ("About $80 a week, and 10 meals?", "$42 / week") | **DM Sans** | 400, 500, 700 |
| Eyebrow labels | DM Sans bold, ALL CAPS, ~0.14em tracking, deep green | DM Sans | 700 |
| Wordmark | Heavy rounded sans | **Fredoka** `TODO-BRAND` | 600 |

The deck itself uses a light geometric sans for slide titles (close to Plus Jakarta Sans), but the
website and video use the serif + DM Sans pairing above, so we follow the website.

## 4. Shapes, buttons, cards

- **Cards:** near-white `#FCFCF6`, 1px `#E4E4DC` border, **16px radius**, no heavy shadows. A flat
  look, with at most a soft `0 1px 2px` shadow.
- **Featured card:** sage wash fill + 1.5px `#5A7A62` border (the "Standard" plan).
- **Primary button:** orange fill, deep-green bold text, **10px radius**, trailing arrow "→".
- **Secondary button:** deep-green fill, cream text, 10px radius.
- **Pills:** fully rounded.
  - "CLASS PROJECT · DEMO" is an outlined pill (1px muted border, tiny caps).
  - Extras chips are outlined pills: "+ Add a protein +$3".
- **Caption bar:** deep-green rectangle, 4px radius, cream DM Sans text. Used as a pull-quote under sections.
- **Eyebrow:** a 40×3px orange rule, then the caps label underneath.
- **Meal art:** flat, top-down bowls on a white plate rim with a soft shadow, sitting in a sage or
  peach tint circle. Fillings are pie-wedge sections (white rice, black beans, red salsa, grilled
  chicken with grill marks).
- **Decor (dark sections):** big soft circles in `#3C6249` bleeding off the bottom-left corner, plus
  an orange quarter-circle in the top-right corner.

## 5. Tone of voice

Short, two-beat lines. Confident, warm, a little witty. Fragments ending in periods. The core words
are "week," "handled," "prepped." Always honest that it's a demo.

**Example phrases** (from the video and deck):
1. "Big week? Small kitchen? Meet PrepPal."
2. "Dinner, handled."
3. "Your meals. Your way."
4. "No contract. Skip a week, no stress."
5. "Not sure what to pick? Ask Prep, your AI helper."
6. Also: "Something for every kind of week." · "Your Sunday reset. Week: handled." · "A fictional brand. A realistic demo."

**Do:** speak to students, keep it light, say "fuel" and "energy." **Don't:** use diet-culture,
weight, or body words. Don't overclaim results ("Designed to reduce friction, not evidence of
measured sales," as the deck puts it).

## 6. Section layouts (from the website video)

1. **Hero:** eyebrow ("MADE FOR COLLEGE LIFE") → two-tone serif headline on the left → logo in a sage
   circle on the right → caption bar ("Big week? Small kitchen? Meet PrepPal.").
2. **Value:** "READY TO HEAT / Dinner, handled." + body "Ready when you are. Trinity + a 3-mile
   radius." + bowl art in a peach circle with a floating card "Your Sunday reset. Delivered 4–8 PM.
   Week: handled."
3. **Menu teaser:** "ON THE MENU THIS WEEK / Something for every kind of week." with 3 bowls in a row,
   named underneath.
4. **Customize:** "8 ROTATING FAVORITES / Your meals. Your way." + extras chips + a 4×2 grid of bowls.
5. **Plans:** "PLANS FROM $42 A WEEK / No contract. Skip a week, no stress." + stacked plan cards
   (Standard featured) + "From $7.79 per meal. Prices include tax."
6. **Prep:** "A LITTLE GUIDANCE GOES A LONG WAY / Meet Prep. Your AI helper." + a live chat panel.
7. **End CTA:** deep-green full-bleed section, logo card, "Your week, prepped.", orange button
   "Meet Prep. Try the demo. →", "A fictional brand. A realistic demo."
8. **Footer strip:** "Fictional brand · No real orders or payments" on the left, "PrepPal / class-project demo" on the right.

## 7. Plans, prices, and menu

### Plans (S1, S3)

| Plan | Meals/week | Price/week | Per meal |
|---|---|---|---|
| Lite | 5 | **$42** | $8.40 |
| Standard (featured) | 10 | **$79** | $7.90 |
| Athlete | 14 | **$109** | $7.79 |

- "No contract. Skip anytime before cutoff." "Prices include tax."
- **Order cutoff:** Thursday 11:59 PM.
- **Delivery:** ready-to-heat meals delivered to campus **every Sunday, 4–8 PM**. Trinity + a 3-mile radius.
  - Zone 1 (e.g., City Vista): free.
  - Zone 2: $3 for Lite, free for Standard and Athlete.

### Extras (S1)

| Extra | Price |
|---|---|
| Add a protein (one 2 oz portion) | +$3 |
| Protein shake | +$4 (flavors `TODO-BRAND`: guessing Chocolate, Vanilla, Strawberry) |
| Guacamole | +$2 |
| Sauce | +$1 |

### Menu: "8 rotating favorites" (S2, S3)

Macros are S2's **illustrative estimates**. They must always be labeled "Illustrative nutrition
estimate — demo only, not PrepPal nutrition facts." The deck says to keep allergen info separate and
make no allergen-free claims.

| Meal | kcal | Protein | Carbs | Fat | Protein add-on | Tags |
|---|---|---|---|---|---|---|
| Chicken Burrito Bowl | 612 | 50 g | 64 g | 17 g | chicken | High-Protein, High-Fiber |
| Teriyaki Salmon with Rice | 391 | 32 g | 37 g | 11 g | salmon | Pescatarian |
| Turkey Meatballs with Pasta | 537 | 35 g | 62 g | 20 g | turkey meatballs | High-Protein, Comfort |
| Veggie Tofu Stir-Fry | ~384 | ~23 g | ~42 g | ~15 g | tofu | Vegetarian |
| Black Bean & Sweet Potato Bowl | 395 | 16 g | 81 g | 2 g | chicken or beef | Vegetarian, High-Fiber |
| Beef & Broccoli with Rice | 433 | 43 g | 39 g | 11 g | sirloin | High-Protein |
| Margherita Pasta Bake | 364 `TODO-BRAND` | 16 g | 51 g | 11 g | chicken | Vegetarian, Comfort |
| Peanut Chicken Noodles | 577 | 49 g | 56 g | 18 g | chicken | High-Protein |

> **Conflict:** S2 (Nov 10) models the Margherita Pasta Bake with Italian sausage (732 kcal). S1
> (Nov 11, newer) says pasta is a **vegetarian base** with an optional chicken add-on. We follow the
> newer deck, with the macros above computed by removing S2's sausage portion. `TODO-BRAND`

**Meal names:** S2 says "Veggie Stir-Fry with Tofu," but the website video says "Veggie Tofu
Stir-Fry," so we use the website's name.

## 8. Everything said about Prep

- **Who:** "Meet Prep. Your AI helper." / "PrepPal's AI helper." The avatar is the logo's smiling speech bubble.
- **Pitch:** "Compare plans. Explore the menu. Build a sample box just by asking." "Not sure what to pick? Ask Prep."
- **Example exchange (video):**
  - User: "About $80 a week, and 10 meals?"
  - Prep: "I'd suggest **Standard**: 10 meals for $79 a week, with free delivery."
- **Old capabilities (deck):**
  - Compare Lite / Standard / Athlete
  - Customize an unsent sample week (repeat meals, shake flavors, sauce allocation)
  - Explore the menu, allergens, and policies
  - Check the approximate delivery radius
- **Design principle:** "Prep proposes and clarifies. Code validates and calculates." The AI suggests
  choices, and browser code computes prices and totals. Unknown meals are never invented.
- **Boundaries:**
  - No medical, dietary, weight-loss, or allergy advice.
  - Screens for sensitive details.
  - No customer database; chat clears on refresh.
  - Complaints and real account requests get support contact details instead.
- **Off-topic refusal (old, fixed sentence):** "Unfortunately, I can only help with PrepPal plans,
  menu, pricing, or delivery questions." For Hero, this widens to include the game, NFTs, and PrepPal Chain.
- **Old build:** React/TypeScript + Express. The new build is vanilla JS + one Vercel function (Gemini).

## 9. Notes for PrepPal Hero

- PrepPal sells **weekly plans**, not single meals, so the box builder follows the old site: pick a plan,
  fill its meal slots, then add extras. See the open question in the Phase 0 summary.
- The old brand says "delivered to campus every Sunday, 4–8 PM." The Hero spec's order confirmation
  says "pickup tomorrow 11am–2pm at the campus counter." We recommend matching the brand. `TODO-BRAND`
- Team names: placeholders in `js/config.js`. `TODO-BRAND`
