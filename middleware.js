// Runs on "/" only (Vercel Routing Middleware, before the filesystem and the CDN cache).
//
// studio.emirucgun.com: serves the home page of the studio from /studio (see studio/).
//   Every other studio path is handled by the host-scoped rewrite in vercel.json, but Vercel
//   applies those rewrites after checking the filesystem, so for "/" the main site's
//   index.html would always win.
//
// Everywhere else: picks the language of the main site.
//   1. "/?lang=tr" or "/?lang=en" is an explicit choice (the TR/EN switch links to it).
//   2. Otherwise the "lang" cookie, set by main.js when someone picks a language, wins.
//   3. Otherwise the browser's preferred language: Turkish stays on "/", anything else goes
//      to "/en". No Accept-Language at all (most crawlers) stays on Turkish, the default.
export const config = { matcher: '/', runtime: 'edge' };

export default function middleware(request) {
  const url = new URL(request.url);
  if (url.hostname === 'studio.emirucgun.com') {
    return new Response(null, {
      headers: { 'x-middleware-rewrite': new URL('/studio' + url.search, url).toString() }
    });
  }

  const asked = url.searchParams.get('lang');
  if (asked === 'tr') return;
  if (asked === 'en') return toEnglish(url);

  const cookie = /(?:^|;\s*)lang=(tr|en)\b/.exec(request.headers.get('cookie') || '');
  const lang = cookie ? cookie[1] : preferred(request.headers.get('accept-language'));
  if (lang === 'en') return toEnglish(url);
}

// The language the browser ranks highest: "tr" if that is Turkish, "en" for anything else.
export function preferred(header) {
  if (!header) return 'tr';
  const ranked = header.split(',')
    .map((part, i) => {
      const [tag, ...params] = part.trim().toLowerCase().split(';');
      const q = params.map((p) => /^\s*q=([\d.]+)/.exec(p)).find(Boolean);
      return { tag, q: q ? parseFloat(q[1]) : 1, i };
    })
    .filter((l) => l.tag && l.tag !== '*' && l.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  if (!ranked.length) return 'tr';
  return ranked[0].tag === 'tr' || ranked[0].tag.startsWith('tr-') ? 'tr' : 'en';
}

function toEnglish(url) {
  const to = new URL('/en', url);
  return new Response(null, {
    status: 302,
    headers: { location: to.toString(), 'cache-control': 'private, no-store', vary: 'Accept-Language, Cookie' }
  });
}
