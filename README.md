# emirucgun.com

Personal site: **the site is a chip.** A package with "EU-1" on its lid; scroll and the lid lifts, and a signal
runs along the traces from block to block. Every block is a chapter, and every project is the block that runs its
own idea — with a working demo. Turkish by default, English at `/en`. Static files; Vercel serves the repository as-is.

## How it works
- The page is an ordinary scrolling document: one `<section class="stop">` per block, each with a `.card`.
  Search engines, screen readers, "Quick read" mode, devices without WebGL and browsers without JavaScript get
  the same sections as a plain page.
- `/world.js` (built from `tools/world/`) draws the chip behind the page (Three.js, bloom, no model files) and ties
  the camera to the scroll. A section's "ride" starts when its top enters the screen and ends when it is 35% from
  the top (10% on phones, so the chip has the screen before the card slides up). Tapping a block scrolls to its section;
  the dots on the right (a bar on phones) show where you are.

| Block | Section `id` | On the chip | Demo in the card |
| --- | --- | --- | --- |
| package (lid "EU-1") | `start` | the lid lifts as you scroll | — |
| CORE | `about` | a heartbeat | — |
| L2 CACHE | `experience` (`flo`, `gdsc`) | cells fill in | — |
| AUDIO DSP | `white-noise` | a spectrum of the live audio | a procedural mixer: rain, wind, binaural (Web Audio, no recordings) |
| PITCH UNIT | `harmonica-tuner` | ten reeds; the one played lights up | YIN pitch detection on the microphone or a sample melody, mapped to a C harmonica |
| LANGUAGE ENGINE | `ghosted` | a wave of tokens while a reply is typed | sample messages and prepared polite replies |
| SECURE ENCLAVE | `subsafe` | packets hit a fence and come back | a subscription list; "data sent: 0 bytes" |
| INSTRUCTION SET | `toolkit` | opcodes light up in turn | — |
| LOG PORT | `writing` | lines of output scroll past | — |
| I/O | `contact` | the package's pins | — |

The one Turkish detail: the clock crystal in the first card shows Torino and İstanbul.

## Files
- `tools/site/` — the page. **Edit here, then `python3 tools/site/build.py`**: writes `index.html` (Turkish),
  `en/index.html` (English) and `404.html`. `page.html` holds both languages as `[[türkçe||english]]` pairs;
  `site.css` is inlined into each page.
- `tools/world/` — the chip. `cd tools/world && npm install && npm run build` writes `/world.js` (~160 KB gzipped).
  - `src/floorplan.js`: where the blocks sit, the story order, the traces. `src/chip.js`: the 3D chip and each block's
    moving parts. `src/demos.js`: the four demos (they work without the chip; the chip reads their `state`).
    `src/main.js`: renderer, scroll story, camera, pointer.
  - `images.cjs`: renders `og.png`, `og-en.png` and `apple-touch-icon.png` (see the comment at the top).
  - `?fixedstep` in the URL advances the animation by a fixed step per frame, for tests in software-rendered browsers.
- `main.js` — copy email, language cookie, the clock, degree progress, QR dialog, and a fallback to the plain page
  if the chip never starts.
- `middleware.js` — on `/`, picks the language: `?lang=tr|en` (the switch), then the `lang` cookie, then the browser's
  top `Accept-Language` (Turkish stays on `/`, anything else goes to `/en`). It also serves the studio home page (below).
- **Contact details** appear in: `tools/site/page.html`, `emir-ucgun.vcf`, `Emir-Ucgun-CV.pdf`.

## Editing
- **Text:** `tools/site/page.html`, both languages, then `python3 tools/site/build.py`.
- **New project:** add a block to `BLOCKS` and `STORY` in `tools/world/src/floorplan.js` (the story snakes through
  a 3 × 3 grid; neighbours keep the traces short), give it something to do in `chip.js`, add its `<section>` and
  a dot in `.rail` in `page.html`, rebuild both.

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
