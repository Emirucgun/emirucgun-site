# emirucgun.com

Personal site, in the visual language of an Anatolian kilim ("Dokuma ve Masal": weaving and tale).
Turkish by default, English at `/en`. Static HTML, CSS and a little JavaScript; no framework, and no build step on Vercel.

## The idea
The page is one long kilim. Every section is a woven band with its own motif, the borders between them are
*su yolu* (running water), and every colour is a natural kilim dye (madder, woad, buckthorn, walnut, undyed wool).
Each section is titled with a Turkish saying (*Kolay gelsin*, *Söz uçar, yazı kalır*…), and the Turkish words with a
story are dotted links that open a short explanation. The glossary at the bottom (`#glossary`) holds all of it, with sources.
Why a kilim: weaving and code are relatives (the Jacquard loom's punched cards → Babbage → Lovelace), and a kilim, like the
motifs here, is made on a grid, knot by knot, row by row. On screen the motifs weave themselves in one row at a time.

| # | Section (`id`) | Saying | Motif |
| --- | --- | --- | --- |
| 00 | hero (`top`) | Bir varmış, bir yokmuş | Göz |
| 01 | About (`about`) | Gurbette | Kuş |
| 02 | Experience (`experience`, `flo`) | Ustadan çırağa | Koçboynuzu |
| 03 | Projects (`projects`, one `<details>` per project: `white-noise`, `harmonica-tuner`, `ghosted`, `subsafe`) | Kolay gelsin | Bereket |
| 04 | Toolkit (`toolkit`) | Alet işler, el övünür | El, parmak, tarak |
| 05 | Writing (`writing`) | Söz uçar, yazı kalır | Hayat ağacı |
| 06 | Contact (`contact`) | Bir fincan kahvenin kırk yıl hatırı vardır | Bukağı |
| 07 | Glossary (`glossary`) | Sözlük | Sandık |
| — | footer | Gökten üç elma düştü · Su gibi git, su gibi gel | Su yolu |
| — | 404 | Yıktın perdeyi, eyledin viran! (Karagöz) | — |

Kept on purpose out of the design: political symbols (bozkurt, Göktürk script, crescent and star, tuğra), religious ones
(calligraphy, mosques, muska) and souvenir clichés (nazar boncuğu, fez, whirling dervishes).

## Structure
- `tools/site/` is the source. **Edit there, then run `python3 tools/site/build.py`**; it writes `index.html` (Turkish),
  `en/index.html` (English), `404.html` and `favicon.svg`. The output is committed and served as-is.
  - `page.html`: the bilingual page. `<x-tr>…</x-tr>` / `<x-en>…</x-en>` are blocks in one language only,
    `[[türkçe||english]]` an inline pair (also inside attributes), `{{m:name}}` a motif that weaves in on scroll,
    `{{m:name:static}}` one that is already woven.
  - `site.css`: the whole stylesheet (inlined into each page, so the first paint needs one request). Colours are tokens at the top.
  - `motifs.py`: the motifs, drawn as text grids (`#` main knot, `+` accent knot). Run it to print them.
  - `404.html`: the Karagöz page.
  - `images.py`: renders `og.png`, `og-en.png` and `apple-touch-icon.png` with the site's own fonts and motifs (needs Node + Playwright).
  - `check-contrast.py`: checks every text colour pair against 4.5:1, in both looks.
- `main.js`: theme, language choice, weaving on scroll, the glossary popovers, the section highlight in the header,
  copy email, QR dialog, `/#project` deep links (old `/#profile` lands on `#about`), and the degree "loom" (semesters woven so far).
- `middleware.js`: on `/`, picks the language. `?lang=tr|en` (the TR/EN switch) wins, then the `lang` cookie
  (set when someone picks a language), then the browser's top `Accept-Language`: Turkish stays on `/`, anything else
  is sent to `/en`. No header at all (most crawlers) stays Turkish. It also serves the studio home page (below).
- `Emir-Ucgun-CV.pdf`, `emir-ucgun.vcf`: the CV and the contact card behind the buttons.
- `/about`, `/work`, `/writing` redirect to `/#about`, `/#projects`, `/#writing` (see `vercel.json`).

## Editing
- **Text:** in `tools/site/page.html`, always both languages. Then `python3 tools/site/build.py`.
- **New project:** copy one `<details class="p">` block in the Projects section, give it an `id` (its deep link) and the next number.
- **New essay:** add an `<li>` to `.essays`.
- **Glossary:** each entry is a `.entry` with an `id="g-…"`. A link `<a class="g" href="#g-…" data-g="g-…">` anywhere on the page
  opens that entry as a popover, so the explanation is written once.
- **Motif:** add a grid to `tools/site/motifs.py` and to `MOTIFS`; use it as `{{m:name}}`.
- **Colours:** change the tokens at the top of `site.css`, then run `python3 tools/site/check-contrast.py`.
- **Turkish capitals:** `text-transform: uppercase` gives `İ` only under `lang="tr"`; the pages set `lang` for that reason.
- **QR code:** the path in `tools/site/qr-path.txt` encodes `https://www.emirucgun.com`.
- **Contact details** appear in: `tools/site/page.html`, `emir-ucgun.vcf`, `Emir-Ucgun-CV.pdf`.

## Fonts
Fraunces (headings, variable, SIL OFL: `fonts/Fraunces-OFL.txt`) and Inter (text; SF Pro on Apple devices), self-hosted in `fonts/`.

## Theme
Day is undyed wool, night is wool dyed in çivit (indigo). Follows the OS on first visit; the moon/sun button overrides it
and the choice is stored in `localStorage`. An inline script in `<head>` applies it before first paint.

## Local preview
`python3 -m http.server` and visit `localhost:8000` (Turkish) or `localhost:8000/en/` (English). Language detection and
redirects only run on Vercel.

## Deploy
Hosted on Vercel, connected to this repository (`main` branch, auto-deploy on push).
Vercel project settings: Framework Preset **Other**; Build, Output and Install commands empty.
The repository root is served as-is.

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
