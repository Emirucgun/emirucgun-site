# emirucgun.com

Personal site: **a Geocities homepage on a Windows 98 desktop.** Every section is a window, a taskbar with a Start menu
is the navigation, and the jokes are existing internet memes, as text — no meme images (most are someone's photos or
drawings). Turkish by default, English at `/en`. Static files; Vercel serves the repository as-is.

Rules the look keeps, so the site still works as a CV: nothing blocks the content (no popups on their own, except one
Clippy tip per visit that is easy to close), links look like links, the CV and email are in the first window, the Start
menu and the desktop icons are real navigation, and `prefers-reduced-motion` stops every animation. "Plain look" (Start
menu, footer) switches to a quiet one-column design and is remembered; "Retro look" in its header switches back.

## What's on the page
- **Everywhere:** a marquee ("WELCOME TO MY HOMEPAGE… BEST VIEWED IN NETSCAPE NAVIGATOR 4.0 AT 800×600"), sparkles behind
  the mouse, desktop icons (wide screens), the taskbar showing the window you are reading, and a clock.
- **Windows:** `_` and `×` minimise (the title bar brings it back), `□` fills the screen (Esc to leave). One sticker per
  window: "Hello there.", "I have no idea what I'm doing.", "Stonks 📈", "This is fine. 🔥", "Hello darkness, my old friend",
  "Left on read.", "Not stonks 📉", "Works on my machine ✔", "TL;DR", "Sir, this is a Wendy's."
- **The first window:** WordArt name with **RGB ON** (press it: RGB MAX), a loading bar stuck at 99%, a visitor counter,
  UNDER CONSTRUCTION.
- **Elsewhere:** blinking NEW!, 🔥 HOT! 🔥, a spinning globe and a spinning @, "You've got mail!", the 1,000,000th-visitor
  prize banner (a rickroll), Download more RAM (a rickroll), Do a barrel roll, Press F to pay respects, To Be Continued
  at the end, Clippy once per visit ("It looks like you're trying to hire an iOS developer…", with the CV and email).
- **Footer:** a webring (prev · random · next move between the windows), Sign my guestbook (email), the DVD logo
  (it counts corner hits), dancing hamsters, 88×31 badges, last updated.
- **Cheat code** (Start menu, the Konami code ↑↑↓↓←→←→BA, or a link ending in `#troll`): `troll.js` adds the part that
  gets in the way — an install stuck at 99% ending in "Task failed successfully", Comic Sans everywhere, a CV button that
  runs away three times, Windows 95 error dialogs now and then. It lasts for the tab.
- **404:** a blue screen; any key goes home.
- The four project demos (White Noise mixer, Harmonica Tuner, Ghosted, SubSafe) are unchanged.

## Files
- `tools/site/` — the page. **Edit here, then `python3 tools/site/build.py`**: writes `index.html` (Turkish),
  `en/index.html` (English) and `404.html`. `page.html` holds both languages as `[[türkçe||english]]` pairs. Both looks
  are inlined: `retro.css` (default) and `plain.css`; elements only for one look carry `r-only` or `p-only`.
  - `images.cjs`: renders `og.png`, `og-en.png` (the top of the page) and `apple-touch-icon.png` (`node tools/site/images.cjs`, needs Playwright).
- `retro.js` — the look switch, the Start menu, window buttons, RGB, webring, counter, DVD, sparkles, F, barrel roll, Clippy.
- `troll.js` — the cheat code (loaded only when asked for). `demos.js` — the project demos. `main.js` — copy email,
  language cookie, the clock, degree progress, QR dialog, and the cheat-code switch.
- `middleware.js` — on `/`, picks the language: `?lang=tr|en` (the switch), then the `lang` cookie, then the browser's
  top `Accept-Language` (Turkish stays on `/`, anything else goes to `/en`). It also serves the studio home page (below).
- Fonts: Inter (plain look), Comic Neue (SIL OFL, where Comic Sans is missing); the retro look uses system Tahoma/Verdana and Arial Black.
- **Contact details** appear in: `tools/site/page.html`, `emir-ucgun.vcf`, `Emir-Ucgun-CV.pdf`.

## Editing
- **Text:** `tools/site/page.html`, both languages, then `python3 tools/site/build.py`.
- **New project:** copy an `<article class="project win">` (its title bar, sticker and `.wb` body) inside `#projects`, rebuild.

## Local preview
`python3 -m http.server` and visit `localhost:8000` or `localhost:8000/en/`. Language detection and redirects only run on Vercel.

## Deploy
Hosted on Vercel, connected to this repository (`main` branch, auto-deploy on push).
Vercel project settings: Framework Preset **Other**; Build, Output and Install commands empty. The repository root is served as-is.

## Studio subdomain (studio.emirucgun.com)
A sales site for Turin restaurants (dish photos for delivery apps and Google, Google Business Profile, IT/EN QR menu,
monthly management) lives in `studio/` and is served at **studio.emirucgun.com**. It does not touch any of the files above.
Every page has one goal: the visitor messages on WhatsApp (or requests the free review).

### Pages
| URL | File | Sections |
| --- | --- | --- |
| `/` | `studio/index.html` | hero with before/after slider · platform figures · 4 services + the PDF-menu pain point · 3 packages (Prova, Visibilità, Sito + Menù) + link to all packages · risk reversal · 5 FAQ + free-review form |
| `/esempi` | `studio/esempi/index.html` | photo before/after + delivery-app card · Google profile before/after · QR menu demo · three concept websites in phone frames · social posts gallery |
| `/prezzi` | `studio/prezzi/index.html` | Prova (entry package) · website packages (Sito + Menù, Rinnovo totale) · photo/Google packages · comparison table · monthly plan · "Quanto vale una foto?" calculator · payment · full FAQ |
| `/come-funziona` | `studio/come-funziona/index.html` | 4 steps · shooting guide · six trust rules · about me |
| `/demo/menu` | `studio/demo/menu/` | the working menu demo (see its own README) |
| `/demo/ristorante-indiano`, `/demo/ristorante-giapponese`, `/demo/ristorante-messicano` | `studio/demo/<slug>/` | three concept restaurant websites (fictional, noindex), generated by `studio/sites/` |
| `/anteprima/<slug>` | `studio/anteprima/<slug>/` | private previews for real prospects: noindex + nofollow, not in the sitemap, never linked (see `studio/sites/anteprime/README.md`) |

The three subpages share their head, header, CTA band, footer and sticky bar. Those parts are written by
`studio/tools/build-pages.py`; each page's own content is in `studio/tools/pages/*.inc`. Edit the `.inc` file (or the
shared parts in the script), then run `python3 studio/tools/build-pages.py`. The generated HTML is committed: Vercel
still serves the folder as-is, with no build step. `index.html` is written by hand.

### What to edit
- `studio/config.js`: **everything that changes**: WhatsApp number (with the 39 prefix), email, LinkedIn,
  the prefilled WhatsApp messages, and **every price** (`prices.<package>.regular`). One price per package, no offer:
  `offer: null`. The time-limited offer mechanism is still in `config.js` and `site.js` (see the comment above `offer`),
  but the pages no longer carry a banner, countdown or struck-through prices; `check-site.mjs` fails if any comes back
  while `offer` is null.
  Packages: `trial` (Prova, 10 photos, paid only if satisfied), `photo` (Foto dei piatti), `vis` (Visibilità), `full` (Completo),
  `site` (Sito + Menù), `renew` (Rinnovo totale), `monthly` (Gestione mensile, which also covers hosting and small updates
  of a client's website). The home page shows three of them (Prova, Visibilità, Sito + Menù); `/prezzi` shows all six.
  No "most popular" or similar badge: there are no clients to back it yet.
- Copy: both languages sit side by side as `<span lang="it">…</span><span lang="en">…</span>`; edit both.
- Prices in the HTML (`data-price="vis"` etc.) are only the no-JavaScript fallback; `site.js` fills them from `config.js`.
- `studio/img/`: AVIF + WebP sizes of the before/after photos and the portrait (`emir-*`). Before/after examples are a list
  in `studio/before-after.js`; how to add one: `studio/README.md`.
- Testimonials: a hidden section in `index.html` (`#testimonianze`), for real quotes only, with permission.
- Platform figures (home proof strip, calculator on `/prezzi`): Deliveroo up to +12% online orders with photos on 10% of the menu;
  DoorDash +13% sales on average with photos on half the menu. Keep them worded as the platforms' figures, never as a promise.

### Scripts
- `studio/studio.css`: one stylesheet for all four pages (mobile first). `studio/site.js`: language, prices (and the optional offer),
  WhatsApp links, mini form, calculator, before/after sliders, mobile menu, sticky bar, scroll reveal. `studio/posts-gallery.js`: the gallery on `/esempi`.
- `node studio/tools/check-site.mjs`: static checks: fallback prices = config, no leftover offer copy, links and anchors, ids,
  images, IT/EN pairs, sitemap, no Turkish İ/ı and a `lang` on every page.
- `python3 studio/tools/optimize-images.py <src> <out-prefix> <widths…>`: the AVIF + WebP sizes of an image.
- `node studio/tools/site-test.cjs`: browser test with Playwright (run `npx serve -l 4173 .` from the repo root first):
  no leftover offer (IT and EN), prices and packages, WhatsApp links, before/after examples, form, menu, sticky bar, calculator, EN.
  `node studio/tools/run-site-test.cjs` runs the same test with a built-in server, no `serve` needed.
- Restaurant websites (`studio/sites/`, see its README): `node studio/sites/build.mjs` builds the demos and previews;
  `node studio/tools/sites-test.cjs` tests them in a browser at 375 and 1280 px; `node studio/tools/lighthouse-sites.cjs`
  runs Lighthouse mobile; `node studio/tools/sites-screens.cjs` refreshes the phone screenshots on `/esempi`.
  Like the subpages, the generated HTML is committed.

### Routing and preview
- `middleware.js` serves `/` of the subdomain from `/studio`; the host-scoped rewrite in `vercel.json` serves every other
  subdomain path from `/studio/…`. Requests to `emirucgun.com/studio…` redirect to the subdomain.
- Local preview: `npx serve -l 4173 .` from the repo root, then `localhost:4173/studio/` (clean URLs like `/studio/prezzi` work).
