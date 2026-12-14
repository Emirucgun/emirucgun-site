# emirucgun.com

Personal site: **a simple personal home page, the way they looked around 2000.** A centred table-style layout,
a plain banner ("Emir Uçgun'un Kişisel Sayfası"), a menu box on the left, white boxes with blue title bars, Verdana,
blue underlined links and the browser's own buttons and sliders. Turkish by default, English at `/en`.
Static files; Vercel serves the repository as-is.

A few extras: **RGB ON** next to the name (press it: RGB MAX), a visitor counter in the footer (this browser's
visits — there is no server), a guestbook link (email), "best viewed at 800×600", the **cheat code** (footer link,
the Konami code ↑↑↓↓←→←→BA, or a link ending in `#troll`: an install stuck at 99% ending in "Task failed
successfully", Comic Sans everywhere, a CV button that runs away, error dialogs now and then), and a blue-screen 404.
The four project demos (White Noise mixer, Harmonica Tuner, Ghosted, SubSafe) are unchanged.
`prefers-reduced-motion` stops the little animation there is (RGB).

## Pages
Each page is its own HTML file. **Edit the file you see; there is no build step.**
The Turkish pages are in the root, the English ones in `en/`. Changing a Turkish page does not change the
English one: edit both if you want both to match.

| Menu item | Turkish file → address | English file → address |
| --- | --- | --- |
| Ana Sayfa (intro, about, experience, tools, contact) | `index.html` → `/` | `en/index.html` → `/en` |
| Projelerim (with the four demos) | `projeler.html` → `/projeler` | `en/projects.html` → `/en/projects` |
| Yazılarım | `yazilar.html` → `/yazilar` | `en/writing.html` → `/en/writing` |
| AI Resimlerim | `ai-resimlerim.html` → `/ai-resimlerim` | `en/ai-images.html` → `/en/ai-images` |
| Ders Materyallerim (a files app) | `ders-materyallerim.html` → `/ders-materyallerim` | `en/study-materials.html` → `/en/study-materials` |
| Playlist | `playlist.html` → `/playlist` | `en/playlist.html` → `/en/playlist` |

The header, menu and footer are repeated in every page: to change the menu, change it in all twelve files.

## Pictures and videos (no code needed)
Each folder has a `BENIOKU.txt` that explains it in Turkish.
- **Home page background:** `img/arkaplan/arkaplan.jpg` (or `.png`). Repeated like tiles, at its own size.
- **AI images:** `img/ai-resimler/1.jpg`, `2.jpg`, `3.jpg`… (`.png`, `.webp`, `.jpeg` work too). Don't skip a number.
- **Study materials:** put any files (and folders) in `materyaller/`. They show up on `/ders-materyallerim` like a
  Windows Explorer window and open in the browser: videos, audio, pictures, PDF, Markdown, text and code,
  PowerPoint/Word/Excel (Microsoft's online viewer). Up to 25 MB per file when uploading on github.com.
- **Playlist:** `playlist/videolar.txt`, one YouTube link per line, optionally ` | title` after it.

## Other files
| File | What it is |
| --- | --- |
| `site.css` | All the styles, in numbered sections with comments. |
| `main.js` | Runs on every page: copy email, language cookie, clocks, degree bar, RGB ON, visitor counter, the cheat-code switch. |
| `demos.js` | The four project demos (only on the projects page). |
| `media.js` | Fills the AI images gallery and the playlist. |
| `dosyalar.js` | The study materials files app. The list of files comes from GitHub's public API (jsDelivr if that fails), the files from this site. |
| `troll.js`, `troll.css` | The cheat code. Loaded only when someone turns it on. |
| `img/emoji-240.webp`, `img/emoji-480.webp` | The picture next to the intro. |
| `404.html` | The blue-screen "page not found". |
| `tools/site/images.cjs` | Renders `og.png`, `og-en.png` (link previews) and `apple-touch-icon.png`. Needs Playwright. |
| `middleware.js` | On Vercel: on `/`, picks the language (`?lang=`, then the `lang` cookie, then the browser's language). It also serves the studio home page (below). |

**Contact details** appear in: `index.html`, `en/index.html`, `emir-ucgun.vcf`, `Emir-Ucgun-CV.pdf`.

## Local preview
`npx serve .` from the repository root and visit `localhost:3000`, `localhost:3000/projeler` or `localhost:3000/en`. Language detection and redirects only run on Vercel.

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
