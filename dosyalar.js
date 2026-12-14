/* ==========================================================================
   dosyalar.js — the "Study Materials" page: a small files app, like the old Windows Explorer.

   You never need to edit this file to add materials:
   put files (and folders) in the folder materyaller/ of the repository. Each one appears on the
   page by itself, a minute or so after you upload it. See materyaller/BENIOKU.txt.

   How it works:
     1. The site has no server that could list a folder, so the list of files comes from GitHub
        (the public list of the files in this repository). If GitHub doesn't answer, jsDelivr,
        a free mirror of GitHub, is asked instead.
     2. The files themselves are opened from this site: /materyaller/...
     3. The address bar of the browser shows where you are: /ders-materyallerim#/Fizik/ders-1.pdf
        So the back button works, and you can send someone a link to one file or one folder.

   Opening a file, by type (nothing is downloaded unless you press "Download"):
     videos, music, pictures  → the browser's own player / picture
     PDF                      → the browser's own PDF reader (on phones without one: pdf.js)
     Markdown (.md)           → turned into a page (with the "marked" library)
     text and code            → shown as plain text
     PowerPoint, Word, Excel  → Microsoft's free online viewer
     web pages (.html)        → shown in a frame
   Anything else gets a "Download" link.

   This file only runs on the study materials page.
   ========================================================================== */

(function () {
  /* ---------- 1. Settings ---------- */

  const GITHUB_USER = 'Emirucgun';
  const GITHUB_REPO = 'emirucgun-site';
  const BRANCH = 'main';            // the branch the live site is built from
  const FOLDER = 'materyaller';     // the folder whose files are shown
  const HIDDEN = ['BENIOKU.txt'];   // files that are never shown on the page

  // Libraries, loaded only when a file needs them (from jsDelivr).
  const MARKED = 'https://cdn.jsdelivr.net/npm/marked@18/+esm';
  const DOMPURIFY = 'https://cdn.jsdelivr.net/npm/dompurify@3/+esm';
  const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/';

  // File types, by the letters after the dot in the name.
  const KINDS = {
    folder:   { icon: '📁' },
    video:    { icon: '🎬', ends: ['mp4', 'webm', 'mov', 'm4v', 'ogv'] },
    audio:    { icon: '🎵', ends: ['mp3', 'wav', 'm4a', 'ogg', 'oga', 'flac', 'aac'] },
    image:    { icon: '🖼️', ends: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'avif', 'bmp'] },
    pdf:      { icon: '📕', ends: ['pdf'] },
    markdown: { icon: '📝', ends: ['md', 'markdown'] },
    text:     { icon: '📄', ends: ['txt', 'csv', 'tsv', 'json', 'xml', 'yml', 'yaml', 'log', 'tex',
                                   'c', 'h', 'cpp', 'hpp', 'java', 'py', 'js', 'ts', 'swift', 'kt',
                                   'go', 'rs', 'm', 'sql', 'sh', 'css', 'asm', 's', 'vhd', 'v'] },
    slides:   { icon: '📊', ends: ['ppt', 'pptx', 'pps', 'ppsx'] },
    document: { icon: '📘', ends: ['doc', 'docx'] },
    sheet:    { icon: '📗', ends: ['xls', 'xlsx'] },
    web:      { icon: '🌐', ends: ['html', 'htm'] },
    archive:  { icon: '🗜️', ends: ['zip', 'rar', '7z', 'tar', 'gz'] },
    other:    { icon: '📄' }
  };

  /* ---------- 2. Helpers ---------- */

  const isTurkish = document.documentElement.lang.startsWith('tr');
  function t(turkish, english) {
    return isTurkish ? turkish : english;
  }

  const box = document.querySelector('[data-files]');
  if (!box) return;
  const addressBar = box.querySelector('.files-address');
  const upButton = box.querySelector('[data-up]');
  const body = box.querySelector('.files-body');
  const statusBar = box.querySelector('.files-status');

  // Make an element: make('a', { href: '#' }, 'text')
  function make(tag, properties, text) {
    const element = document.createElement(tag);
    Object.assign(element, properties || {});
    if (text !== undefined) element.textContent = text;
    return element;
  }

  // "Fizik/ders 1.pdf" → "/materyaller/Fizik/ders%201.pdf" (the address of the file on this site)
  function fileAddress(path) {
    return '/' + FOLDER + '/' + path.split('/').map(encodeURIComponent).join('/');
  }

  // "Fizik/ders 1.pdf" → "#/Fizik/ders%201.pdf" (the address of the page showing it)
  function pageLink(path) {
    return '#/' + path.split('/').map(encodeURIComponent).join('/');
  }

  function kindOf(name) {
    const end = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    for (const kind in KINDS) {
      if (KINDS[kind].ends && KINDS[kind].ends.includes(end)) return kind;
    }
    return 'other';
  }

  // 1536 → "1,5 KB"
  function readableSize(bytes) {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
      size /= 1024;
      unit++;
    }
    const number = unit === 0 ? size : Number(size.toFixed(1));
    return number.toLocaleString(isTurkish ? 'tr' : 'en') + ' ' + units[unit];
  }

  // Sort names the way people expect: "Ders 2" before "Ders 10", Turkish letters in their place.
  const byName = new Intl.Collator(isTurkish ? 'tr' : 'en', { numeric: true, sensitivity: 'base' }).compare;

  /* ---------- 3. Get the list of files ---------- */

  // Returns a list like [{ path: 'Fizik/ders 1.pdf', size: 12345 }, …]
  async function fetchFileList() {
    // A copy is kept for 2 minutes, so moving between folders doesn't ask GitHub again.
    const saved = JSON.parse(sessionStorage.getItem('materyaller') || 'null');
    if (saved && Date.now() - saved.time < 2 * 60 * 1000) return saved.files;

    let files;
    try {
      files = await fromGitHub();
    } catch (error) {
      files = await fromJsDelivr();   // if this fails too, the page shows an error message
    }

    sessionStorage.setItem('materyaller', JSON.stringify({ time: Date.now(), files }));
    return files;
  }

  async function fromGitHub() {
    const url = `https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/git/trees/${BRANCH}?recursive=1`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('GitHub ' + response.status);
    const answer = await response.json();
    return answer.tree
      .filter((entry) => entry.type === 'blob' && entry.path.startsWith(FOLDER + '/'))
      .map((entry) => ({ path: entry.path.slice(FOLDER.length + 1), size: entry.size }));
  }

  async function fromJsDelivr() {
    const url = `https://data.jsdelivr.com/v1/packages/gh/${GITHUB_USER}/${GITHUB_REPO}@${BRANCH}?structure=flat`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('jsDelivr ' + response.status);
    const answer = await response.json();
    return answer.files
      .filter((file) => file.name.startsWith('/' + FOLDER + '/'))
      .map((file) => ({ path: file.name.slice(FOLDER.length + 2), size: file.size }));
  }

  /* Turns the flat list into folders inside folders:
       { folders: { Fizik: { folders: {…}, files: [ … ] } }, files: [ … ] } */
  function makeTree(list) {
    const root = { folders: {}, files: [] };
    for (const file of list) {
      const parts = file.path.split('/');
      const name = parts.pop();
      if (name.startsWith('.') || HIDDEN.includes(name)) continue;

      let folder = root;
      for (const part of parts) {
        if (!folder.folders[part]) folder.folders[part] = { folders: {}, files: [] };
        folder = folder.folders[part];
      }
      folder.files.push({ name, path: file.path, size: file.size });
    }
    return root;
  }

  /* ---------- 4. Show a folder or a file ---------- */

  let tree = null;

  // Reads the part after # in the address: "#/Fizik/ders%201.pdf" → ["Fizik", "ders 1.pdf"]
  function currentPath() {
    return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((part) => {
      try {
        return decodeURIComponent(part);
      } catch (error) {
        return part;
      }
    });
  }

  function show() {
    const parts = currentPath();

    // Walk down the folders.
    let folder = tree;
    let depth = 0;
    while (depth < parts.length && folder.folders[parts[depth]]) {
      folder = folder.folders[parts[depth]];
      depth++;
    }

    if (depth === parts.length) {
      showFolder(folder, parts);
      return;
    }

    // The last part can be a file in that folder.
    const file = depth === parts.length - 1 && folder.files.find((f) => f.name === parts[depth]);
    if (file) {
      showFile(file, parts);
    } else {
      showFolder(folder, parts.slice(0, depth));   // not found: show the nearest folder
      statusBar.textContent = t('Bu dosya bulunamadı.', "This file wasn't found.");
    }
  }

  // The address bar: materyaller › Fizik › ders 1.pdf (every part is a link)
  function fillAddressBar(parts) {
    addressBar.replaceChildren();
    addressBar.append(make('a', { href: '#/' }, FOLDER));
    parts.forEach((part, i) => {
      addressBar.append(' › ');
      if (i === parts.length - 1) {
        addressBar.append(make('b', {}, part));
      } else {
        addressBar.append(make('a', { href: pageLink(parts.slice(0, i + 1).join('/')) }, part));
      }
    });

    // The "Up" button goes to the folder above.
    upButton.disabled = parts.length === 0;
    upButton.onclick = () => {
      location.hash = pageLink(parts.slice(0, -1).join('/'));
    };
  }

  function showFolder(folder, parts) {
    fillAddressBar(parts);
    body.replaceChildren();

    const folderNames = Object.keys(folder.folders).sort(byName);
    const files = folder.files.slice().sort((a, b) => byName(a.name, b.name));

    if (folderNames.length + files.length === 0) {
      body.append(make('p', { className: 'note files-empty' }, t('Bu klasör boş.', 'This folder is empty.')));
      statusBar.textContent = t('0 nesne', '0 items');
      return;
    }

    const grid = make('ul', { className: 'files-grid' });

    for (const name of folderNames) {
      const path = parts.concat(name).join('/');
      grid.append(makeIcon(KINDS.folder.icon, name, pageLink(path), t('Klasör', 'Folder')));
    }
    for (const file of files) {
      const kind = kindOf(file.name);
      grid.append(makeIcon(KINDS[kind].icon, file.name, pageLink(file.path), readableSize(file.size)));
    }

    body.append(grid);
    const count = folderNames.length + files.length;
    statusBar.textContent = t(`${count} nesne`, count === 1 ? '1 item' : `${count} items`);
  }

  function makeIcon(icon, name, link, detail) {
    const item = make('li');
    const a = make('a', { href: link, title: `${name}\n${detail}` });
    a.append(make('span', { className: 'files-icon', ariaHidden: 'true' }, icon));
    a.append(make('span', { className: 'files-name' }, name));
    item.append(a);
    return item;
  }

  function showFile(file, parts) {
    fillAddressBar(parts);
    body.replaceChildren();
    window.scrollTo(0, box.getBoundingClientRect().top + window.scrollY - 10);

    const address = fileAddress(file.path);
    const kind = kindOf(file.name);

    // The row above the file: its name, "Open in a new tab" and "Download".
    const head = make('div', { className: 'files-viewer-head' });
    head.append(make('b', {}, `${KINDS[kind].icon} ${file.name}`));
    const links = make('span');
    links.append(make('a', { href: address, target: '_blank', rel: 'noopener' }, t('Yeni sekmede aç', 'Open in a new tab')));
    links.append(' · ');
    links.append(make('a', { href: address, download: file.name }, t('İndir', 'Download')));
    head.append(links);

    const viewer = make('div', { className: 'files-viewer' });
    body.append(head, viewer);
    statusBar.textContent = readableSize(file.size);

    const openers = { video: openVideo, audio: openAudio, image: openImage, pdf: openPdf,
                      markdown: openMarkdown, text: openText, slides: openOffice, document: openOffice,
                      sheet: openOffice, web: openWebPage };
    const open = openers[kind] || openOther;
    Promise.resolve(open(viewer, address, file)).catch(() => {
      viewer.replaceChildren(make('p', { className: 'note' },
        t('Bu dosya açılamadı. Yukarıdaki "İndir" bağlantısını dene.', 'This file could not be opened. Try the "Download" link above.')));
    });
  }

  /* ---------- 5. The viewers, one per type ---------- */

  function openVideo(viewer, address) {
    viewer.append(make('video', { src: address, controls: true, preload: 'metadata', playsInline: true }));
  }

  function openAudio(viewer, address) {
    viewer.append(make('audio', { src: address, controls: true, preload: 'metadata' }));
  }

  function openImage(viewer, address, file) {
    viewer.append(make('img', { src: address, alt: file.name }));
  }

  // A frame that fills most of the screen (for PDFs, slides, web pages).
  function frame(address, title) {
    return make('iframe', { src: address, title, className: 'files-frame' });
  }

  async function openPdf(viewer, address, file) {
    // Most computers have a PDF reader built into the browser. Use it.
    if (navigator.pdfViewerEnabled !== false) {
      viewer.append(frame(address, file.name));
      return;
    }

    // Phones that would download the PDF instead: draw its pages with pdf.js.
    viewer.append(make('p', { className: 'note' }, t('Yükleniyor…', 'Loading…')));
    const pdfjs = await import(PDFJS + 'pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
    const pdf = await pdfjs.getDocument({ url: address }).promise;
    viewer.replaceChildren();

    const pages = make('div', { className: 'files-pdf' });
    viewer.append(pages);
    const sharpness = Math.min(window.devicePixelRatio || 1, 2);
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const width = pages.clientWidth || 600;
      const scale = (width / page.getViewport({ scale: 1 }).width) * sharpness;
      const viewport = page.getViewport({ scale });
      const canvas = make('canvas', { width: Math.floor(viewport.width), height: Math.floor(viewport.height) });
      pages.append(canvas);
      await page.render({ canvas, viewport }).promise;
    }
  }

  // Fetch a text file. Very large ones aren't shown (they would freeze the page).
  async function fetchText(address, file) {
    if (file.size > 3 * 1024 * 1024) throw new Error('too large');
    const response = await fetch(address);
    if (!response.ok) throw new Error(response.status);
    return response.text();
  }

  async function openText(viewer, address, file) {
    viewer.append(make('pre', { className: 'files-text' }, await fetchText(address, file)));
  }

  async function openMarkdown(viewer, address, file) {
    const [text, marked, purify] = await Promise.all([
      fetchText(address, file),
      import(MARKED),
      import(DOMPURIFY)
    ]);
    const page = make('div', { className: 'files-markdown' });
    page.innerHTML = purify.default.sanitize(marked.marked.parse(text));

    // Pictures and links in the file are written relative to the file's own folder.
    const base = new URL(address, location.href);
    page.querySelectorAll('img[src]').forEach((img) => {
      img.src = new URL(img.getAttribute('src'), base).href;
    });
    page.querySelectorAll('a[href]').forEach((a) => {
      if (!a.getAttribute('href').startsWith('#')) a.href = new URL(a.getAttribute('href'), base).href;
    });
    viewer.append(page);
  }

  // PowerPoint, Word, Excel: Microsoft's free viewer opens files that are on the internet.
  // (So this only works on the real site, not on your own computer.)
  function openOffice(viewer, address, file) {
    const fullAddress = new URL(address, location.href).href;
    viewer.append(frame('https://view.officeapps.live.com/op/embed.aspx?src=' + encodeURIComponent(fullAddress), file.name));
  }

  // A web page runs in a closed frame: it can't touch the rest of the site.
  function openWebPage(viewer, address, file) {
    const page = frame(address, file.name);
    page.sandbox = 'allow-scripts allow-forms allow-popups';
    viewer.append(page);
  }

  function openOther(viewer) {
    viewer.append(make('p', { className: 'note' },
      t('Bu dosya türü tarayıcıda açılamıyor. Yukarıdaki "İndir" bağlantısını kullan.',
        "This kind of file can't be opened in the browser. Use the \"Download\" link above.")));
  }

  /* ---------- 6. Start ---------- */

  async function start() {
    statusBar.textContent = t('Yükleniyor…', 'Loading…');
    try {
      tree = makeTree(await fetchFileList());
    } catch (error) {
      body.replaceChildren(make('p', { className: 'note files-empty' },
        t('Dosya listesi şu an yüklenemedi. Birazdan sayfayı yenile.', "The list of files couldn't be loaded right now. Reload the page in a minute.")));
      statusBar.textContent = '';
      return;
    }
    show();
    window.addEventListener('hashchange', show);
  }

  start();
})();
