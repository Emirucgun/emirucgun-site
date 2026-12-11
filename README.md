# emirucgun.com

Personal site: **a tram ride through a toy Torino**. Every stop is a chapter of the site; the panel shows the chapter of
the stop the tram is at. Turkish by default, English at `/en`. Static files, no framework; Vercel serves the repository as-is.

## How it works
- The page is plain HTML: one `<section class="stop">` per stop. Search engines, screen readers, "Quick read" mode,
  devices without WebGL and browsers without JavaScript all get the same content as an ordinary page.
- `/world.js` (built from `tools/world/`) adds the 3D city around it: Three.js, everything built in code from boxes,
  cones and cylinders (no model files). It sets `html.world`; without it the page reads top to bottom.
- **Limited freedom:** the tram runs on rails, but the rails are a network with junctions. Visitors pick the next stop
  under the panel, tap any stop on the map (the tram finds its route), tap a landmark, or use ← → and 1–7.
  Drag to look around and scroll or pinch to zoom, within limits.
- Day or night follows the time in Torino (sky, lit windows, street lamps); the moon/sun button overrides it.
- Sound is off until asked; it is generated (filtered noise and a synthesized tram bell), not recorded.
- The one Turkish detail: the clock at the start shows Torino and İstanbul.

| Stop | Section `id` | Line |
| --- | --- | --- |
| Porta Nuova | `start` | 1, 2 |
| Politecnico | `about` | 2 |
| Piazza Castello | `experience` (`flo`) | 1, 3 |
| Mole Antonelliana | `projects` (`white-noise`, `harmonica-tuner`, `ghosted`, `subsafe`) | 1 |
| Murazzi del Po | `writing` | 1 |
| Valentino | `toolkit` | 1 |
| Caffè al Bicerin | `contact` | 3 |

Deep links ride there: `/#projects`, `/#ghosted` (opens that project), old `/#profile` lands on About.

## Files
- `tools/site/` — the page. **Edit here, then `python3 tools/site/build.py`**: writes `index.html` (Turkish),
  `en/index.html` (English) and `404.html`. `page.html` holds both languages as `[[türkçe||english]]` pairs;
  `site.css` is inlined into each page (both layouts: `html.world` and the plain page).
- `tools/world/` — the 3D city. `cd tools/world && npm install && npm run build` writes `/world.js` (minified, ~150 KB gzipped).
  - `src/network.js`: stops, lines, rails, routing — the single source for the city, the map and the buttons.
  - `src/city.js`: the blocks, porticoes (Via Roma, Via Po), the river, the hills, the Alps and the landmarks.
  - `src/tram.js`, `src/sound.js`, `src/main.js` (camera, riding, labels, map, panel, day/night).
  - `images.cjs`: renders `og.png`, `og-en.png` and `apple-touch-icon.png` from the city (see the comment at the top).
  - `?fixedstep` in the URL advances the animation by a fixed step per frame, for tests in slow software-rendered browsers.
- `main.js` — the small things both layouts need: copy email, language cookie, the Torino/İstanbul clock, degree progress,
  QR dialog, and a fallback to the plain page if the city never starts.
- `middleware.js` — on `/`, picks the language: `?lang=tr|en` (the switch), then the `lang` cookie, then the browser's
  top `Accept-Language` (Turkish stays on `/`, anything else goes to `/en`; no header stays Turkish). It also serves
  the studio home page (below).
- `Emir-Ucgun-CV.pdf`, `emir-ucgun.vcf`: the CV and the contact card. `/about`, `/work`, `/writing` redirect to their sections.
- **Contact details** appear in: `tools/site/page.html`, `emir-ucgun.vcf`, `Emir-Ucgun-CV.pdf`.

## Editing
- **Text:** `tools/site/page.html`, both languages, then `python3 tools/site/build.py`.
- **New project:** copy a `<details class="p">` in the Projects section and give it an `id`.
- **New stop:** add it to `STOPS`, `TOUR` and `EDGES` in `tools/world/src/network.js` (rails follow streets every 20 units),
  add a `<section class="stop" id="…" data-label="…">` to the page, rebuild both.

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
