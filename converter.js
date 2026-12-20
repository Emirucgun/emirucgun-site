/* ==========================================================================
   converter.js — client-side file converter & compressor for emirucgun.com
   Runs 100% in the browser (TR & EN). Heavy libraries load lazily on demand.
   ========================================================================== */
(() => {
  'use strict';

  const root = document.querySelector('[data-converter]');
  if (!root) return;

  const LANG = document.documentElement.lang === 'en' ? 'en' : 'tr';

  const T = {
    tr: {
      bytes: 'B', kb: 'KB', mb: 'MB', gb: 'GB',
      download: 'İndir',
      remove: 'Sil',
      up: '↑',
      down: '↓',
      noFiles: 'Önce en az bir dosya seç veya sürükleyip bırak.',
      converting: 'Dönüştürülüyor…',
      done: 'Tamamlandı.',
      doneCount: (n) => `${n} dosya hazır.`,
      errorPrefix: 'Hata: ',
      copied: 'Kopyalandı.',
      nothingToCopy: 'Kopyalanacak çıktı yok.',
      zipPacking: 'ZIP hazırlanıyor…',
      loadingLib: (name) => `${name} yükleniyor…`,
      loadingFfmpeg: 'FFmpeg motoru indiriliyor (~30 MB, yalnızca ilk kullanımda)…',
      ffmpegReady: 'FFmpeg hazır, işleniyor…',
      ffmpegProcessing: (p) => `İşleniyor… %${p}`,
      avifUnsupported: 'Bu tarayıcı AVIF kodlamayı desteklemiyor; WebP olarak dönüştürüldü.',
      heicLoading: 'HEIC dönüştürücü yükleniyor…',
      pdfPages: (n) => `${n} sayfa`,
      pdfNeedTwo: 'Birleştirmek için en az 2 PDF dosyası ekle.',
      pdfInvalidRange: 'Geçersiz sayfa aralığı. Örnek: 1-3, 5, 8-10',
      pdfRenderingPage: (i, n) => `Sayfa ${i} / ${n} işleniyor…`,
      pdfOptimized: 'PDF optimize edildi.',
      zipEmpty: 'ZIP içinde dosya bulunamadı.',
      zipFilesCount: (n) => `${n} dosya arşivde.`,
      dataParseErr: (fmt, msg) => `${fmt.toUpperCase()} ayrıştırılamadı: ${msg}`,
      csvArrayErr: 'CSV için veri bir dizi (array) veya nesne olmalı.',
      smaller: (pct) => `-%${pct}`,
      larger: (pct) => `+%${pct}`,
      sameSize: '0%',
      fileTooBigWarn: 'Uyarı: 250 MB üstü dosyalar tarayıcı belleğini zorlayabilir.'
    },
    en: {
      bytes: 'B', kb: 'KB', mb: 'MB', gb: 'GB',
      download: 'Download',
      remove: 'Remove',
      up: '↑',
      down: '↓',
      noFiles: 'Select or drop at least one file first.',
      converting: 'Converting…',
      done: 'Done.',
      doneCount: (n) => `${n} file(s) ready.`,
      errorPrefix: 'Error: ',
      copied: 'Copied.',
      nothingToCopy: 'Nothing to copy.',
      zipPacking: 'Packing ZIP…',
      loadingLib: (name) => `Loading ${name}…`,
      loadingFfmpeg: 'Downloading FFmpeg engine (~30 MB, first use only)…',
      ffmpegReady: 'FFmpeg ready, processing…',
      ffmpegProcessing: (p) => `Processing… ${p}%`,
      avifUnsupported: 'This browser does not support AVIF encoding; converted to WebP instead.',
      heicLoading: 'Loading HEIC decoder…',
      pdfPages: (n) => `${n} pages`,
      pdfNeedTwo: 'Add at least 2 PDF files to merge.',
      pdfInvalidRange: 'Invalid page range. Example: 1-3, 5, 8-10',
      pdfRenderingPage: (i, n) => `Processing page ${i} / ${n}…`,
      pdfOptimized: 'PDF optimized.',
      zipEmpty: 'No files found inside this ZIP.',
      zipFilesCount: (n) => `${n} file(s) in archive.`,
      dataParseErr: (fmt, msg) => `Could not parse ${fmt.toUpperCase()}: ${msg}`,
      csvArrayErr: 'CSV output requires an array of objects or an object.',
      smaller: (pct) => `-${pct}%`,
      larger: (pct) => `+${pct}%`,
      sameSize: '0%',
      fileTooBigWarn: 'Note: Files over 250 MB may hit browser memory limits.'
    }
  }[LANG];

  /* ---------- Utilities ---------- */
  const $ = (sel, el = root) => el.querySelector(sel);
  const $$ = (sel, el = root) => [...el.querySelectorAll(sel)];

  function fmtBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '0 ' + T.bytes;
    if (bytes < 1024) return `${bytes} ${T.bytes}`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} ${T.kb}`;
    if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(2)} ${T.mb}`;
    return `${(bytes / 1073741824).toFixed(2)} ${T.gb}`;
  }

  function savingsBadge(origSize, newSize) {
    if (!origSize) return '';
    const diff = ((origSize - newSize) / origSize) * 100;
    const rounded = Math.round(Math.abs(diff));
    if (rounded === 0) return `<span class="conv-savings">${T.sameSize}</span>`;
    if (diff > 0) return `<span class="conv-savings">${T.smaller(rounded)}</span>`;
    return `<span class="conv-savings larger">${T.larger(rounded)}</span>`;
  }

  function baseName(filename) {
    const idx = filename.lastIndexOf('.');
    return idx > 0 ? filename.slice(0, idx) : filename;
  }

  function extOf(filename) {
    const idx = filename.lastIndexOf('.');
    return idx > 0 ? filename.slice(idx + 1).toLowerCase() : '';
  }

  function escHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function setStatus(el, msg, type = '') {
    el.textContent = msg;
    el.className = 'conv-status' + (type ? ' ' + type : '');
  }

  function setProgress(box, label, pct) {
    if (!box) return;
    if (pct === null) {
      box.classList.remove('show');
      return;
    }
    box.classList.add('show');
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    $('[data-prog-label]', box).textContent = label;
    $('[data-prog-pct]', box).textContent = `${clamped}%`;
    $('[data-prog-bar]', box).style.width = `${clamped}%`;
  }

  function wireDropzone(zoneEl, inputEl, onFiles) {
    zoneEl.addEventListener('click', (e) => {
      if (e.target !== inputEl) inputEl.click();
    });
    zoneEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputEl.click();
      }
    });
    inputEl.addEventListener('change', () => {
      if (inputEl.files && inputEl.files.length) {
        onFiles([...inputEl.files]);
        inputEl.value = '';
      }
    });
    ['dragenter', 'dragover'].forEach((ev) => {
      zoneEl.addEventListener(ev, (e) => {
        e.preventDefault();
        zoneEl.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      zoneEl.addEventListener(ev, (e) => {
        e.preventDefault();
        zoneEl.classList.remove('dragover');
      });
    });
    zoneEl.addEventListener('drop', (e) => {
      const files = [...(e.dataTransfer?.files || [])];
      if (files.length) onFiles(files);
    });
  }

  /* ---------- Lazy Script / Module Loaders ---------- */
  const loadedScripts = new Map();
  function loadScript(src) {
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
    loadedScripts.set(src, p);
    return p;
  }

  async function getJSZip() {
    if (window.JSZip) return window.JSZip;
    await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
    return window.JSZip;
  }

  async function getPDFLib() {
    if (window.PDFLib) return window.PDFLib;
    await loadScript('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js');
    return window.PDFLib;
  }

  let pdfjsPromise = null;
  async function getPDFJS() {
    if (!pdfjsPromise) {
      pdfjsPromise = import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs')
        .then((lib) => {
          lib.GlobalWorkerOptions.workerSrc =
            'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs';
          return lib;
        });
    }
    return pdfjsPromise;
  }

  async function getHeic2Any() {
    if (window.heic2any) return window.heic2any;
    await loadScript('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js');
    return window.heic2any;
  }

  /* ---------- Top-Level Category Tabs ---------- */
  const tabs = $$('.conv-tab');
  const panels = $$('.conv-panel');

  function activateTab(id) {
    tabs.forEach((t) => t.setAttribute('aria-selected', t.dataset.tab === id ? 'true' : 'false'));
    panels.forEach((p) => p.classList.toggle('active', p.dataset.panel === id));
  }

  tabs.forEach((t) => {
    t.addEventListener('click', () => activateTab(t.dataset.tab));
  });

  // Support hash deep-linking (#image, #media, #pdf, #data)
  if (location.hash) {
    const h = location.hash.slice(1);
    if (tabs.some((t) => t.dataset.tab === h)) activateTab(h);
  }

  /* ==========================================================================
     1. IMAGE CONVERTER & COMPRESSOR
     ========================================================================== */
  (() => {
    const panel = $('[data-panel="image"]');
    if (!panel) return;

    const drop = $('[data-drop]', panel);
    const input = $('input[type="file"]', drop);
    const formatSel = $('[name="imgFormat"]', panel);
    const qualityIn = $('[name="imgQuality"]', panel);
    const qualityOut = $('[data-img-quality-val]', panel);
    const maxWIn = $('[name="imgMaxW"]', panel);
    const maxHIn = $('[name="imgMaxH"]', panel);
    const bgIn = $('[name="imgBg"]', panel);
    const icoSizeIn = $('[name="icoSize"]', panel);
    const icoField = $('[data-ico-field]', panel);
    const convertBtn = $('[data-img-convert]', panel);
    const zipBtn = $('[data-img-zip]', panel);
    const clearBtn = $('[data-img-clear]', panel);
    const listEl = $('[data-img-list]', panel);
    const statusEl = $('[data-img-status]', panel);
    const progEl = $('[data-img-progress]', panel);

    let queue = []; // { file, resultBlob, resultName, thumbUrl }

    function updateFieldVisibility() {
      const fmt = formatSel.value;
      if (icoField) icoField.style.display = fmt === 'ico' ? '' : 'none';
      qualityIn.disabled = (fmt === 'png' || fmt === 'bmp' || fmt === 'ico');
    }
    formatSel.addEventListener('change', updateFieldVisibility);
    qualityIn.addEventListener('input', () => { qualityOut.textContent = `${qualityIn.value}%`; });
    updateFieldVisibility();

    function encodeBMP(imageData) {
      const { width, height, data } = imageData;
      const rowSize = Math.floor((24 * width + 31) / 32) * 4;
      const pixelBytes = rowSize * height;
      const fileSize = 54 + pixelBytes;
      const buf = new ArrayBuffer(fileSize);
      const view = new DataView(buf);
      const bytes = new Uint8Array(buf);

      // BITMAPFILEHEADER
      view.setUint8(0, 0x42); view.setUint8(1, 0x4D);
      view.setUint32(2, fileSize, true);
      view.setUint32(10, 54, true);
      // BITMAPINFOHEADER
      view.setUint32(14, 40, true);
      view.setInt32(18, width, true);
      view.setInt32(22, height, true);
      view.setUint16(26, 1, true);
      view.setUint16(28, 24, true);
      view.setUint32(34, pixelBytes, true);

      for (let y = 0; y < height; y++) {
        const srcRow = (height - 1 - y) * width * 4;
        const dstRow = 54 + y * rowSize;
        for (let x = 0; x < width; x++) {
          const s = srcRow + x * 4;
          const d = dstRow + x * 3;
          bytes[d] = data[s + 2];     // B
          bytes[d + 1] = data[s + 1]; // G
          bytes[d + 2] = data[s];     // R
        }
      }
      return new Blob([buf], { type: 'image/bmp' });
    }

    async function encodeICO(canvas, size) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.drawImage(canvas, 0, 0, size, size);
      const pngBlob = await new Promise((res) => c.toBlob(res, 'image/png'));
      const pngBuf = new Uint8Array(await pngBlob.arrayBuffer());
      const out = new ArrayBuffer(22 + pngBuf.length);
      const view = new DataView(out);
      view.setUint16(0, 0, true);      // reserved
      view.setUint16(2, 1, true);      // type: ICO
      view.setUint16(4, 1, true);      // count: 1
      view.setUint8(6, size >= 256 ? 0 : size);
      view.setUint8(7, size >= 256 ? 0 : size);
      view.setUint8(8, 0);             // palette
      view.setUint8(9, 0);             // reserved
      view.setUint16(10, 1, true);     // color planes
      view.setUint16(12, 32, true);    // bpp
      view.setUint32(14, pngBuf.length, true);
      view.setUint32(18, 22, true);    // offset
      new Uint8Array(out, 22).set(pngBuf);
      return new Blob([out], { type: 'image/x-icon' });
    }

    async function loadImageSource(file) {
      let blob = file;
      const ext = extOf(file.name);
      if (ext === 'heic' || ext === 'heif' || /heic|heif/i.test(file.type)) {
        setStatus(statusEl, T.heicLoading);
        const heic2any = await getHeic2Any();
        const converted = await heic2any({ blob: file, toType: 'image/png' });
        blob = Array.isArray(converted) ? converted[0] : converted;
      }
      const url = URL.createObjectURL(blob);
      try {
        const img = new Image();
        img.decoding = 'async';
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = () => rej(new Error(file.name));
          img.src = url;
        });
        return { img, url };
      } catch (err) {
        URL.revokeObjectURL(url);
        throw err;
      }
    }

    function renderQueue() {
      listEl.innerHTML = '';
      queue.forEach((item, idx) => {
        const li = document.createElement('li');
        li.className = 'conv-item';
        const thumbSrc = item.thumbUrl || '';
        const sizeInfo = item.resultBlob
          ? `${fmtBytes(item.file.size)} → <b>${fmtBytes(item.resultBlob.size)}</b> ${savingsBadge(item.file.size, item.resultBlob.size)}`
          : fmtBytes(item.file.size);
        li.innerHTML = `
          ${thumbSrc ? `<img class="conv-thumb" src="${thumbSrc}" alt="">` : ''}
          <div class="conv-meta">
            <div class="conv-name">${escHtml(item.resultName || item.file.name)}</div>
            <div class="conv-size">${sizeInfo}</div>
          </div>
          <div class="conv-item-actions">
            ${item.resultBlob ? `<button type="button" class="btn primary" data-dl="${idx}">${T.download}</button>` : ''}
            <button type="button" class="btn" data-rm="${idx}">${T.remove}</button>
          </div>`;
        listEl.appendChild(li);
      });
      const readyCount = queue.filter((q) => q.resultBlob).length;
      zipBtn.disabled = readyCount < 2;
      convertBtn.disabled = queue.length === 0;
      clearBtn.disabled = queue.length === 0;
    }

    listEl.addEventListener('click', (e) => {
      const dl = e.target.closest('[data-dl]');
      if (dl) {
        const item = queue[Number(dl.dataset.dl)];
        if (item?.resultBlob) downloadBlob(item.resultBlob, item.resultName);
        return;
      }
      const rm = e.target.closest('[data-rm]');
      if (rm) {
        const idx = Number(rm.dataset.rm);
        if (queue[idx]?.thumbUrl) URL.revokeObjectURL(queue[idx].thumbUrl);
        queue.splice(idx, 1);
        renderQueue();
      }
    });

    wireDropzone(drop, input, (files) => {
      files.forEach((file) => {
        const isHeic = /heic|heif/i.test(extOf(file.name));
        const thumbUrl = isHeic ? '' : URL.createObjectURL(file);
        queue.push({ file, resultBlob: null, resultName: '', thumbUrl });
      });
      setStatus(statusEl, '');
      renderQueue();
    });

    clearBtn.addEventListener('click', () => {
      queue.forEach((q) => { if (q.thumbUrl) URL.revokeObjectURL(q.thumbUrl); });
      queue = [];
      setStatus(statusEl, '');
      setProgress(progEl, '', null);
      renderQueue();
    });

    convertBtn.addEventListener('click', async () => {
      if (!queue.length) return setStatus(statusEl, T.noFiles, 'err');
      const fmt = formatSel.value;
      const quality = Number(qualityIn.value) / 100;
      const maxW = Number(maxWIn.value) || 0;
      const maxH = Number(maxHIn.value) || 0;
      const bg = bgIn.value || '#ffffff';
      const icoSize = Number(icoSizeIn?.value) || 64;
      let avifWarned = false;

      convertBtn.disabled = true;
      setStatus(statusEl, T.converting);

      try {
        for (let i = 0; i < queue.length; i++) {
          const item = queue[i];
          setProgress(progEl, `${item.file.name} (${i + 1}/${queue.length})`, (i / queue.length) * 100);
          const { img, url } = await loadImageSource(item.file);
          let w = img.naturalWidth || img.width || 512;
          let h = img.naturalHeight || img.height || 512;

          if (maxW > 0 && w > maxW) {
            h = Math.round(h * (maxW / w));
            w = maxW;
          }
          if (maxH > 0 && h > maxH) {
            w = Math.round(w * (maxH / h));
            h = maxH;
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, w);
          canvas.height = Math.max(1, h);
          const ctx = canvas.getContext('2d');
          if (fmt === 'jpg' || fmt === 'bmp') {
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);

          let outBlob;
          let outExt = fmt;
          if (fmt === 'bmp') {
            outBlob = encodeBMP(ctx.getImageData(0, 0, canvas.width, canvas.height));
          } else if (fmt === 'ico') {
            outBlob = await encodeICO(canvas, icoSize);
          } else {
            const mime = fmt === 'jpg' ? 'image/jpeg' : `image/${fmt}`;
            outBlob = await new Promise((res) => canvas.toBlob(res, mime, quality));
            if (fmt === 'avif' && (!outBlob || outBlob.type !== 'image/avif')) {
              outBlob = await new Promise((res) => canvas.toBlob(res, 'image/webp', quality));
              outExt = 'webp';
              avifWarned = true;
            }
          }

          if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
          item.resultBlob = outBlob;
          item.resultName = `${baseName(item.file.name)}.${outExt}`;
          item.thumbUrl = outExt !== 'ico' ? URL.createObjectURL(outBlob) : '';
        }

        setProgress(progEl, T.done, 100);
        setTimeout(() => setProgress(progEl, '', null), 900);
        setStatus(statusEl, avifWarned ? T.avifUnsupported : T.doneCount(queue.length), 'ok');
      } catch (err) {
        setProgress(progEl, '', null);
        setStatus(statusEl, T.errorPrefix + (err.message || err), 'err');
      } finally {
        renderQueue();
      }
    });

    zipBtn.addEventListener('click', async () => {
      const ready = queue.filter((q) => q.resultBlob);
      if (!ready.length) return;
      zipBtn.disabled = true;
      setStatus(statusEl, T.zipPacking);
      try {
        const JSZip = await getJSZip();
        const zip = new JSZip();
        ready.forEach((item) => zip.file(item.resultName, item.resultBlob));
        const blob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(blob, 'converted-images.zip');
        setStatus(statusEl, T.done, 'ok');
      } catch (err) {
        setStatus(statusEl, T.errorPrefix + err.message, 'err');
      } finally {
        zipBtn.disabled = false;
      }
    });

    renderQueue();
  })();

  /* ==========================================================================
     2. VIDEO & AUDIO CONVERTER & COMPRESSOR (FFmpeg.wasm in Blob Worker)
     ========================================================================== */
  (() => {
    const panel = $('[data-panel="media"]');
    if (!panel) return;

    const drop = $('[data-drop]', panel);
    const input = $('input[type="file"]', drop);
    const formatSel = $('[name="mediaFormat"]', panel);
    const presetSel = $('[name="mediaPreset"]', panel);
    const resSel = $('[name="mediaRes"]', panel);
    const bitrateSel = $('[name="mediaBitrate"]', panel);
    const muteCheck = $('[name="mediaMute"]', panel);
    const videoOnlyFields = $$('[data-video-only]', panel);
    const convertBtn = $('[data-media-convert]', panel);
    const clearBtn = $('[data-media-clear]', panel);
    const listEl = $('[data-media-list]', panel);
    const statusEl = $('[data-media-status]', panel);
    const progEl = $('[data-media-progress]', panel);
    const previewEl = $('[data-media-preview]', panel);

    let currentFile = null;
    let outputBlob = null;
    let outputName = '';
    let previewUrl = '';
    let ffmpegWorker = null;
    let ffmpegReady = false;

    const AUDIO_FORMATS = new Set(['mp3', 'wav', 'ogg', 'm4a', 'flac']);
    const MIME_MAP = {
      mp4: 'video/mp4',
      webm: 'video/webm',
      mov: 'video/quicktime',
      gif: 'image/gif',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      ogg: 'audio/ogg',
      m4a: 'audio/mp4',
      flac: 'audio/flac'
    };

    function updateMediaOpts() {
      const isAudio = AUDIO_FORMATS.has(formatSel.value);
      videoOnlyFields.forEach((f) => { f.style.display = isAudio ? 'none' : ''; });
    }
    formatSel.addEventListener('change', updateMediaOpts);
    updateMediaOpts();

    function createFFmpegWorker() {
      const CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';
      const workerCode = `
        let core = null;
        self.onmessage = async (e) => {
          const { type, id, payload } = e.data;
          try {
            if (type === 'load') {
              if (!core) {
                importScripts('${CORE_BASE}/ffmpeg-core.js');
                core = await self.createFFmpegCore({
                  locateFile: (path) => '${CORE_BASE}/' + path
                });
                core.setProgress(({ progress }) => {
                  if (Number.isFinite(progress)) {
                    self.postMessage({ type: 'progress', progress: Math.max(0, Math.min(1, progress)) });
                  }
                });
              }
              self.postMessage({ type: 'done', id });
            } else if (type === 'exec') {
              const { inputName, outputName, data, args } = payload;
              core.FS.writeFile(inputName, new Uint8Array(data));
              const rc = core.exec(...args);
              if (rc !== 0) {
                try { core.FS.unlink(inputName); } catch {}
                try { core.FS.unlink(outputName); } catch {}
                throw new Error('FFmpeg exited with code ' + rc);
              }
              const out = core.FS.readFile(outputName);
              try { core.FS.unlink(inputName); } catch {}
              try { core.FS.unlink(outputName); } catch {}
              const copy = out.slice().buffer;
              self.postMessage({ type: 'done', id, buffer: copy }, [copy]);
            }
          } catch (err) {
            self.postMessage({ type: 'error', id, message: err && err.message ? err.message : String(err) });
          }
        };
      `;
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      const w = new Worker(url);
      URL.revokeObjectURL(url);
      return w;
    }

    function runWorkerCall(type, payload, transfer = [], onProgress = null) {
      return new Promise((resolve, reject) => {
        if (!ffmpegWorker) ffmpegWorker = createFFmpegWorker();
        const id = Math.random().toString(36).slice(2);
        const handler = (e) => {
          const msg = e.data;
          if (msg.type === 'progress') {
            if (onProgress) onProgress(msg.progress);
            return;
          }
          if (msg.id !== id) return;
          ffmpegWorker.removeEventListener('message', handler);
          if (msg.type === 'error') reject(new Error(msg.message));
          else resolve(msg);
        };
        ffmpegWorker.addEventListener('message', handler);
        ffmpegWorker.postMessage({ type, id, payload }, transfer);
      });
    }

    function renderMedia() {
      listEl.innerHTML = '';
      if (currentFile) {
        const li = document.createElement('li');
        li.className = 'conv-item';
        const sizeText = outputBlob
          ? `${fmtBytes(currentFile.size)} → <b>${fmtBytes(outputBlob.size)}</b> ${savingsBadge(currentFile.size, outputBlob.size)}`
          : fmtBytes(currentFile.size);
        li.innerHTML = `
          <div class="conv-meta">
            <div class="conv-name">${escHtml(outputName || currentFile.name)}</div>
            <div class="conv-size">${sizeText}</div>
          </div>
          <div class="conv-item-actions">
            ${outputBlob ? `<button type="button" class="btn primary" data-media-dl>${T.download}</button>` : ''}
          </div>`;
        listEl.appendChild(li);
      }
      convertBtn.disabled = !currentFile;
      clearBtn.disabled = !currentFile;
    }

    listEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-media-dl]') && outputBlob) {
        downloadBlob(outputBlob, outputName);
      }
    });

    wireDropzone(drop, input, (files) => {
      currentFile = files[0];
      outputBlob = null;
      outputName = '';
      if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = ''; }
      previewEl.innerHTML = '';
      if (currentFile.size > 250 * 1024 * 1024) {
        setStatus(statusEl, T.fileTooBigWarn);
      } else {
        setStatus(statusEl, '');
      }
      renderMedia();
    });

    clearBtn.addEventListener('click', () => {
      currentFile = null;
      outputBlob = null;
      outputName = '';
      if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = ''; }
      previewEl.innerHTML = '';
      setStatus(statusEl, '');
      setProgress(progEl, '', null);
      renderMedia();
    });

    function buildFFmpegArgs(inName, outName, fmt) {
      const preset = presetSel.value; // high | balanced | max
      const res = resSel.value;       // orig | 1080 | 720 | 480 | 360
      const bitrate = bitrateSel.value;
      const mute = muteCheck.checked;

      const args = ['-i', inName];

      if (fmt === 'mp3') {
        args.push('-vn', '-c:a', 'libmp3lame', '-b:a', bitrate, outName);
      } else if (fmt === 'wav') {
        args.push('-vn', '-c:a', 'pcm_s16le', outName);
      } else if (fmt === 'ogg') {
        args.push('-vn', '-c:a', 'libvorbis', '-b:a', bitrate, outName);
      } else if (fmt === 'm4a') {
        args.push('-vn', '-c:a', 'aac', '-b:a', bitrate, outName);
      } else if (fmt === 'flac') {
        args.push('-vn', '-c:a', 'flac', outName);
      } else if (fmt === 'gif') {
        const scaleH = res === 'orig' ? '480' : res;
        const fps = preset === 'high' ? 15 : preset === 'balanced' ? 12 : 8;
        args.push('-vf', `fps=${fps},scale=-2:'min(${scaleH},ih)':flags=lanczos`, outName);
      } else {
        // Video: mp4, webm, mov
        const crf = preset === 'high' ? '22' : preset === 'balanced' ? '28' : '34';
        if (res !== 'orig') {
          args.push('-vf', `scale=-2:'min(${res},ih)'`);
        }
        if (fmt === 'webm') {
          args.push('-c:v', 'libvpx', '-crf', crf, '-b:v', '0');
          if (mute) args.push('-an');
          else args.push('-c:a', 'libvorbis', '-b:a', bitrate);
        } else {
          args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-crf', crf, '-pix_fmt', 'yuv420p');
          if (mute) args.push('-an');
          else args.push('-c:a', 'aac', '-b:a', bitrate);
          if (fmt === 'mp4') args.push('-movflags', '+faststart');
        }
        args.push(outName);
      }
      return args;
    }

    convertBtn.addEventListener('click', async () => {
      if (!currentFile) return setStatus(statusEl, T.noFiles, 'err');
      const fmt = formatSel.value;
      convertBtn.disabled = true;

      try {
        if (!ffmpegReady) {
          setStatus(statusEl, T.loadingFfmpeg);
          setProgress(progEl, T.loadingFfmpeg, 10);
          await runWorkerCall('load');
          ffmpegReady = true;
        }

        setStatus(statusEl, T.ffmpegReady);
        setProgress(progEl, T.ffmpegProcessing(0), 2);

        const inExt = extOf(currentFile.name) || 'bin';
        const inName = `input.${inExt}`;
        const outName = `output.${fmt}`;
        const args = buildFFmpegArgs(inName, outName, fmt);
        const buf = await currentFile.arrayBuffer();

        const res = await runWorkerCall(
          'exec',
          { inputName: inName, outputName: outName, data: buf, args },
          [buf],
          (p) => {
            const pct = Math.round(p * 100);
            setProgress(progEl, T.ffmpegProcessing(pct), pct);
          }
        );

        outputBlob = new Blob([res.buffer], { type: MIME_MAP[fmt] || 'application/octet-stream' });
        outputName = `${baseName(currentFile.name)}.${fmt}`;

        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = URL.createObjectURL(outputBlob);
        if (AUDIO_FORMATS.has(fmt)) {
          previewEl.innerHTML = `<div class="conv-media-preview"><audio controls src="${previewUrl}"></audio></div>`;
        } else if (fmt === 'gif') {
          previewEl.innerHTML = `<div class="conv-media-preview" style="background:#fff;text-align:center"><img src="${previewUrl}" alt=""></div>`;
        } else {
          previewEl.innerHTML = `<div class="conv-media-preview"><video controls src="${previewUrl}"></video></div>`;
        }

        setProgress(progEl, T.done, 100);
        setTimeout(() => setProgress(progEl, '', null), 900);
        setStatus(statusEl, T.done, 'ok');
      } catch (err) {
        setProgress(progEl, '', null);
        setStatus(statusEl, T.errorPrefix + (err.message || err), 'err');
      } finally {
        renderMedia();
      }
    });

    renderMedia();
  })();

  /* ==========================================================================
     3. PDF TOOLS (Img->PDF, PDF->Img, Merge, Split, Compress)
     ========================================================================== */
  (() => {
    const panel = $('[data-panel="pdf"]');
    if (!panel) return;

    const subtabs = $$('.conv-subtab', panel);
    const subpanels = $$('.conv-subpanel', panel);
    subtabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.subtab;
        subtabs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.subtab === mode ? 'true' : 'false'));
        subpanels.forEach((p) => p.classList.toggle('active', p.dataset.subpanel === mode));
      });
    });

    /* --- 3a. Images -> PDF --- */
    (() => {
      const sp = $('[data-subpanel="img2pdf"]', panel);
      const drop = $('[data-drop]', sp);
      const input = $('input[type="file"]', drop);
      const sizeSel = $('[name="pdfPageSize"]', sp);
      const marginSel = $('[name="pdfMargin"]', sp);
      const runBtn = $('[data-run]', sp);
      const clearBtn = $('[data-clear]', sp);
      const listEl = $('[data-list]', sp);
      const statusEl = $('[data-status]', sp);
      let files = [];

      function render() {
        listEl.innerHTML = '';
        files.forEach((f, i) => {
          const li = document.createElement('li');
          li.className = 'conv-item';
          li.innerHTML = `
            <div class="conv-meta">
              <div class="conv-name">${i + 1}. ${escHtml(f.name)}</div>
              <div class="conv-size">${fmtBytes(f.size)}</div>
            </div>
            <div class="conv-item-actions">
              <button type="button" class="btn" data-up="${i}" ${i === 0 ? 'disabled' : ''}>${T.up}</button>
              <button type="button" class="btn" data-dn="${i}" ${i === files.length - 1 ? 'disabled' : ''}>${T.down}</button>
              <button type="button" class="btn" data-rm="${i}">${T.remove}</button>
            </div>`;
          listEl.appendChild(li);
        });
        runBtn.disabled = files.length === 0;
        clearBtn.disabled = files.length === 0;
      }

      listEl.addEventListener('click', (e) => {
        const up = e.target.closest('[data-up]');
        const dn = e.target.closest('[data-dn]');
        const rm = e.target.closest('[data-rm]');
        if (up) { const i = +up.dataset.up; [files[i - 1], files[i]] = [files[i], files[i - 1]]; render(); }
        if (dn) { const i = +dn.dataset.dn; [files[i + 1], files[i]] = [files[i], files[i + 1]]; render(); }
        if (rm) { files.splice(+rm.dataset.rm, 1); render(); }
      });

      wireDropzone(drop, input, (added) => { files.push(...added); setStatus(statusEl, ''); render(); });
      clearBtn.addEventListener('click', () => { files = []; setStatus(statusEl, ''); render(); });

      async function toPngOrJpgBytes(file) {
        if (file.type === 'image/jpeg') return { kind: 'jpg', bytes: new Uint8Array(await file.arrayBuffer()) };
        if (file.type === 'image/png') return { kind: 'png', bytes: new Uint8Array(await file.arrayBuffer()) };
        // Convert WebP/BMP/SVG/etc. via canvas to PNG
        const url = URL.createObjectURL(file);
        try {
          const img = new Image();
          await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
          const c = document.createElement('canvas');
          c.width = img.naturalWidth || 800;
          c.height = img.naturalHeight || 600;
          c.getContext('2d').drawImage(img, 0, 0);
          const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
          return { kind: 'png', bytes: new Uint8Array(await blob.arrayBuffer()) };
        } finally {
          URL.revokeObjectURL(url);
        }
      }

      runBtn.addEventListener('click', async () => {
        if (!files.length) return setStatus(statusEl, T.noFiles, 'err');
        runBtn.disabled = true;
        setStatus(statusEl, T.loadingLib('pdf-lib'));
        try {
          const { PDFDocument } = await getPDFLib();
          const doc = await PDFDocument.create();
          const margin = Number(marginSel.value) || 0;
          const pageMode = sizeSel.value;

          for (const f of files) {
            const { kind, bytes } = await toPngOrJpgBytes(f);
            const img = kind === 'jpg' ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
            let pw, ph;
            if (pageMode === 'a4') { pw = 595.28; ph = 841.89; }
            else if (pageMode === 'letter') { pw = 612; ph = 792; }
            else { pw = img.width + margin * 2; ph = img.height + margin * 2; }

            const page = doc.addPage([pw, ph]);
            const availW = pw - margin * 2;
            const availH = ph - margin * 2;
            const scale = Math.min(availW / img.width, availH / img.height, 1);
            const drawW = img.width * scale;
            const drawH = img.height * scale;
            page.drawImage(img, {
              x: (pw - drawW) / 2,
              y: (ph - drawH) / 2,
              width: drawW,
              height: drawH
            });
          }
          const pdfBytes = await doc.save();
          downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'images.pdf');
          setStatus(statusEl, `${T.done} (${fmtBytes(pdfBytes.length)})`, 'ok');
        } catch (err) {
          setStatus(statusEl, T.errorPrefix + err.message, 'err');
        } finally {
          runBtn.disabled = false;
        }
      });
      render();
    })();

    /* --- 3b. PDF -> Images --- */
    (() => {
      const sp = $('[data-subpanel="pdf2img"]', panel);
      const drop = $('[data-drop]', sp);
      const input = $('input[type="file"]', drop);
      const fmtSel = $('[name="p2iFormat"]', sp);
      const scaleSel = $('[name="p2iScale"]', sp);
      const runBtn = $('[data-run]', sp);
      const zipBtn = $('[data-zip]', sp);
      const listEl = $('[data-list]', sp);
      const statusEl = $('[data-status]', sp);
      const progEl = $('[data-progress]', sp);

      let pdfFile = null;
      let outputs = []; // { name, blob, url }

      function clearOutputs() {
        outputs.forEach((o) => URL.revokeObjectURL(o.url));
        outputs = [];
        listEl.innerHTML = '';
        zipBtn.disabled = true;
      }

      wireDropzone(drop, input, (added) => {
        pdfFile = added[0];
        clearOutputs();
        setStatus(statusEl, `${pdfFile.name} (${fmtBytes(pdfFile.size)})`);
        runBtn.disabled = false;
      });

      listEl.addEventListener('click', (e) => {
        const dl = e.target.closest('[data-dl]');
        if (dl) {
          const o = outputs[+dl.dataset.dl];
          if (o) downloadBlob(o.blob, o.name);
        }
      });

      runBtn.addEventListener('click', async () => {
        if (!pdfFile) return setStatus(statusEl, T.noFiles, 'err');
        clearOutputs();
        runBtn.disabled = true;
        setStatus(statusEl, T.loadingLib('PDF.js'));
        try {
          const pdfjs = await getPDFJS();
          const data = new Uint8Array(await pdfFile.arrayBuffer());
          const pdf = await pdfjs.getDocument({ data }).promise;
          const total = pdf.numPages;
          const scale = Number(scaleSel.value) || 1.5;
          const fmt = fmtSel.value;
          const mime = fmt === 'jpg' ? 'image/jpeg' : 'image/png';
          const prefix = baseName(pdfFile.name);

          for (let p = 1; p <= total; p++) {
            setProgress(progEl, T.pdfRenderingPage(p, total), ((p - 1) / total) * 100);
            const page = await pdf.getPage(p);
            const vp = page.getViewport({ scale });
            const c = document.createElement('canvas');
            c.width = Math.round(vp.width);
            c.height = Math.round(vp.height);
            const ctx = c.getContext('2d');
            if (fmt === 'jpg') {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, c.width, c.height);
            }
            await page.render({ canvasContext: ctx, viewport: vp }).promise;
            const blob = await new Promise((res) => c.toBlob(res, mime, 0.9));
            const name = `${prefix}-p${String(p).padStart(2, '0')}.${fmt}`;
            const url = URL.createObjectURL(blob);
            outputs.push({ name, blob, url });

            const li = document.createElement('li');
            li.className = 'conv-item';
            li.innerHTML = `
              <img class="conv-thumb" src="${url}" alt="">
              <div class="conv-meta">
                <div class="conv-name">${escHtml(name)}</div>
                <div class="conv-size">${fmtBytes(blob.size)}</div>
              </div>
              <div class="conv-item-actions">
                <button type="button" class="btn primary" data-dl="${outputs.length - 1}">${T.download}</button>
              </div>`;
            listEl.appendChild(li);
          }

          setProgress(progEl, T.done, 100);
          setTimeout(() => setProgress(progEl, '', null), 900);
          setStatus(statusEl, T.doneCount(outputs.length), 'ok');
          zipBtn.disabled = outputs.length < 2;
        } catch (err) {
          setProgress(progEl, '', null);
          setStatus(statusEl, T.errorPrefix + err.message, 'err');
        } finally {
          runBtn.disabled = false;
        }
      });

      zipBtn.addEventListener('click', async () => {
        if (!outputs.length) return;
        zipBtn.disabled = true;
        setStatus(statusEl, T.zipPacking);
        try {
          const JSZip = await getJSZip();
          const zip = new JSZip();
          outputs.forEach((o) => zip.file(o.name, o.blob));
          downloadBlob(await zip.generateAsync({ type: 'blob' }), `${baseName(pdfFile.name)}-pages.zip`);
          setStatus(statusEl, T.done, 'ok');
        } catch (err) {
          setStatus(statusEl, T.errorPrefix + err.message, 'err');
        } finally {
          zipBtn.disabled = false;
        }
      });
    })();

    /* --- 3c. Merge PDFs --- */
    (() => {
      const sp = $('[data-subpanel="pdfmerge"]', panel);
      const drop = $('[data-drop]', sp);
      const input = $('input[type="file"]', drop);
      const runBtn = $('[data-run]', sp);
      const clearBtn = $('[data-clear]', sp);
      const listEl = $('[data-list]', sp);
      const statusEl = $('[data-status]', sp);
      let files = [];

      function render() {
        listEl.innerHTML = '';
        files.forEach((f, i) => {
          const li = document.createElement('li');
          li.className = 'conv-item';
          li.innerHTML = `
            <div class="conv-meta">
              <div class="conv-name">${i + 1}. ${escHtml(f.name)}</div>
              <div class="conv-size">${fmtBytes(f.size)}</div>
            </div>
            <div class="conv-item-actions">
              <button type="button" class="btn" data-up="${i}" ${i === 0 ? 'disabled' : ''}>${T.up}</button>
              <button type="button" class="btn" data-dn="${i}" ${i === files.length - 1 ? 'disabled' : ''}>${T.down}</button>
              <button type="button" class="btn" data-rm="${i}">${T.remove}</button>
            </div>`;
          listEl.appendChild(li);
        });
        runBtn.disabled = files.length < 2;
        clearBtn.disabled = files.length === 0;
      }

      listEl.addEventListener('click', (e) => {
        const up = e.target.closest('[data-up]');
        const dn = e.target.closest('[data-dn]');
        const rm = e.target.closest('[data-rm]');
        if (up) { const i = +up.dataset.up; [files[i - 1], files[i]] = [files[i], files[i - 1]]; render(); }
        if (dn) { const i = +dn.dataset.dn; [files[i + 1], files[i]] = [files[i], files[i + 1]]; render(); }
        if (rm) { files.splice(+rm.dataset.rm, 1); render(); }
      });

      wireDropzone(drop, input, (added) => { files.push(...added); setStatus(statusEl, ''); render(); });
      clearBtn.addEventListener('click', () => { files = []; setStatus(statusEl, ''); render(); });

      runBtn.addEventListener('click', async () => {
        if (files.length < 2) return setStatus(statusEl, T.pdfNeedTwo, 'err');
        runBtn.disabled = true;
        setStatus(statusEl, T.loadingLib('pdf-lib'));
        try {
          const { PDFDocument } = await getPDFLib();
          const merged = await PDFDocument.create();
          for (const f of files) {
            const src = await PDFDocument.load(await f.arrayBuffer());
            const copied = await merged.copyPages(src, src.getPageIndices());
            copied.forEach((p) => merged.addPage(p));
          }
          const bytes = await merged.save();
          downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'merged.pdf');
          setStatus(statusEl, `${T.done} (${T.pdfPages(merged.getPageCount())}, ${fmtBytes(bytes.length)})`, 'ok');
        } catch (err) {
          setStatus(statusEl, T.errorPrefix + err.message, 'err');
        } finally {
          render();
        }
      });
      render();
    })();

    /* --- 3d. Split PDF --- */
    (() => {
      const sp = $('[data-subpanel="pdfsplit"]', panel);
      const drop = $('[data-drop]', sp);
      const input = $('input[type="file"]', drop);
      const rangeIn = $('[name="splitRange"]', sp);
      const modeSel = $('[name="splitMode"]', sp);
      const runBtn = $('[data-run]', sp);
      const statusEl = $('[data-status]', sp);

      let pdfFile = null;
      let pageCount = 0;

      wireDropzone(drop, input, async (added) => {
        pdfFile = added[0];
        setStatus(statusEl, T.loadingLib('pdf-lib'));
        try {
          const { PDFDocument } = await getPDFLib();
          const doc = await PDFDocument.load(await pdfFile.arrayBuffer());
          pageCount = doc.getPageCount();
          rangeIn.placeholder = `1-${pageCount}`;
          setStatus(statusEl, `${pdfFile.name} — ${T.pdfPages(pageCount)} (${fmtBytes(pdfFile.size)})`);
          runBtn.disabled = false;
        } catch (err) {
          setStatus(statusEl, T.errorPrefix + err.message, 'err');
        }
      });

      function parseRanges(str, max) {
        if (!str.trim()) return Array.from({ length: max }, (_, i) => i);
        const indices = new Set();
        const parts = str.split(',').map((s) => s.trim()).filter(Boolean);
        for (const p of parts) {
          const m = /^(\d+)(?:-(\d+))?$/.exec(p);
          if (!m) return null;
          const a = Number(m[1]);
          const b = m[2] ? Number(m[2]) : a;
          if (a < 1 || b > max || a > b) return null;
          for (let i = a; i <= b; i++) indices.add(i - 1);
        }
        return [...indices].sort((a, b) => a - b);
      }

      runBtn.addEventListener('click', async () => {
        if (!pdfFile) return setStatus(statusEl, T.noFiles, 'err');
        const indices = parseRanges(rangeIn.value, pageCount);
        if (!indices || !indices.length) return setStatus(statusEl, T.pdfInvalidRange, 'err');

        runBtn.disabled = true;
        setStatus(statusEl, T.converting);
        try {
          const { PDFDocument } = await getPDFLib();
          const src = await PDFDocument.load(await pdfFile.arrayBuffer());
          const prefix = baseName(pdfFile.name);

          if (modeSel.value === 'single') {
            const out = await PDFDocument.create();
            const copied = await out.copyPages(src, indices);
            copied.forEach((p) => out.addPage(p));
            const bytes = await out.save();
            downloadBlob(new Blob([bytes], { type: 'application/pdf' }), `${prefix}-split.pdf`);
          } else {
            const JSZip = await getJSZip();
            const zip = new JSZip();
            for (const idx of indices) {
              const out = await PDFDocument.create();
              const [copied] = await out.copyPages(src, [idx]);
              out.addPage(copied);
              const bytes = await out.save();
              zip.file(`${prefix}-p${String(idx + 1).padStart(2, '0')}.pdf`, bytes);
            }
            downloadBlob(await zip.generateAsync({ type: 'blob' }), `${prefix}-pages.zip`);
          }
          setStatus(statusEl, T.done, 'ok');
        } catch (err) {
          setStatus(statusEl, T.errorPrefix + err.message, 'err');
        } finally {
          runBtn.disabled = false;
        }
      });
    })();

    /* --- 3e. Compress PDF --- */
    (() => {
      const sp = $('[data-subpanel="pdfcompress"]', panel);
      const drop = $('[data-drop]', sp);
      const input = $('input[type="file"]', drop);
      const modeSel = $('[name="pdfCompMode"]', sp);
      const qualIn = $('[name="pdfCompQual"]', sp);
      const qualOut = $('[data-pdf-qual-val]', sp);
      const runBtn = $('[data-run]', sp);
      const statusEl = $('[data-status]', sp);
      const progEl = $('[data-progress]', sp);

      let pdfFile = null;

      qualIn.addEventListener('input', () => { qualOut.textContent = `${qualIn.value}%`; });
      modeSel.addEventListener('change', () => {
        qualIn.disabled = modeSel.value === 'lossless';
      });

      wireDropzone(drop, input, (added) => {
        pdfFile = added[0];
        setStatus(statusEl, `${pdfFile.name} (${fmtBytes(pdfFile.size)})`);
        runBtn.disabled = false;
      });

      runBtn.addEventListener('click', async () => {
        if (!pdfFile) return setStatus(statusEl, T.noFiles, 'err');
        runBtn.disabled = true;
        try {
          const { PDFDocument } = await getPDFLib();
          const origBytes = await pdfFile.arrayBuffer();
          let outBytes;

          if (modeSel.value === 'lossless') {
            setStatus(statusEl, T.converting);
            const doc = await PDFDocument.load(origBytes);
            doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]);
            doc.setProducer(''); doc.setCreator('');
            outBytes = await doc.save({ useObjectStreams: true });
          } else {
            setStatus(statusEl, T.loadingLib('PDF.js'));
            const pdfjs = await getPDFJS();
            const pdf = await pdfjs.getDocument({ data: new Uint8Array(origBytes) }).promise;
            const outDoc = await PDFDocument.create();
            const scale = modeSel.value === 'strong' ? 1.1 : 1.5;
            const quality = Number(qualIn.value) / 100;

            for (let p = 1; p <= pdf.numPages; p++) {
              setProgress(progEl, T.pdfRenderingPage(p, pdf.numPages), ((p - 1) / pdf.numPages) * 100);
              const page = await pdf.getPage(p);
              const origVp = page.getViewport({ scale: 1 });
              const vp = page.getViewport({ scale });
              const c = document.createElement('canvas');
              c.width = Math.round(vp.width);
              c.height = Math.round(vp.height);
              const ctx = c.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, c.width, c.height);
              await page.render({ canvasContext: ctx, viewport: vp }).promise;
              const jpgBlob = await new Promise((res) => c.toBlob(res, 'image/jpeg', quality));
              const jpgImg = await outDoc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
              const outPage = outDoc.addPage([origVp.width, origVp.height]);
              outPage.drawImage(jpgImg, { x: 0, y: 0, width: origVp.width, height: origVp.height });
            }
            outBytes = await outDoc.save({ useObjectStreams: true });
          }

          setProgress(progEl, T.done, 100);
          setTimeout(() => setProgress(progEl, '', null), 900);
          downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `${baseName(pdfFile.name)}-compressed.pdf`);
          const pct = Math.round(((pdfFile.size - outBytes.length) / pdfFile.size) * 100);
          const diffStr = pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`;
          setStatus(statusEl, `${T.pdfOptimized} ${fmtBytes(pdfFile.size)} → ${fmtBytes(outBytes.length)} (${diffStr})`, 'ok');
        } catch (err) {
          setProgress(progEl, '', null);
          setStatus(statusEl, T.errorPrefix + err.message, 'err');
        } finally {
          runBtn.disabled = false;
        }
      });
    })();
  })();

  /* ==========================================================================
     4. DATA & ARCHIVE (JSON/CSV/YAML/XML/Markdown + ZIP)
     ========================================================================== */
  (() => {
    const panel = $('[data-panel="data"]');
    if (!panel) return;

    const subtabs = $$('.conv-subtab', panel);
    const subpanels = $$('.conv-subpanel', panel);
    subtabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.subtab;
        subtabs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.subtab === mode ? 'true' : 'false'));
        subpanels.forEach((p) => p.classList.toggle('active', p.dataset.subpanel === mode));
      });
    });

    /* --- 4a. Data / Text Converter --- */
    (() => {
      const sp = $('[data-subpanel="dataconv"]', panel);
      const fromSel = $('[name="dataFrom"]', sp);
      const toSel = $('[name="dataTo"]', sp);
      const minifyCheck = $('[name="dataMinify"]', sp);
      const fileIn = $('[data-data-file]', sp);
      const loadBtn = $('[data-data-load]', sp);
      const inArea = $('[data-data-in]', sp);
      const outArea = $('[data-data-out]', sp);
      const runBtn = $('[data-data-run]', sp);
      const copyBtn = $('[data-data-copy]', sp);
      const dlBtn = $('[data-data-dl]', sp);
      const statusEl = $('[data-status]', sp);
      const mdPrevWrap = $('[data-md-preview-wrap]', sp);
      const mdPrev = $('[data-md-preview]', sp);

      // CSV parser (handles quoted commas & newlines)
      function parseCSV(text) {
        const rows = [];
        let row = [], val = '', inQuotes = false;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i], next = text[i + 1];
          if (inQuotes) {
            if (ch === '"' && next === '"') { val += '"'; i++; }
            else if (ch === '"') inQuotes = false;
            else val += ch;
          } else {
            if (ch === '"') inQuotes = true;
            else if (ch === ',') { row.push(val); val = ''; }
            else if (ch === '\r' && next === '\n') { row.push(val); rows.push(row); row = []; val = ''; i++; }
            else if (ch === '\n' || ch === '\r') { row.push(val); rows.push(row); row = []; val = ''; }
            else val += ch;
          }
        }
        if (val.length || row.length) { row.push(val); rows.push(row); }
        const clean = rows.filter((r) => r.length > 1 || (r.length === 1 && r[0].trim() !== ''));
        if (clean.length < 2) return clean;
        const headers = clean[0].map((h) => h.trim());
        return clean.slice(1).map((r) => {
          const obj = {};
          headers.forEach((h, idx) => { obj[h] = r[idx] !== undefined ? r[idx] : ''; });
          return obj;
        });
      }

      function toCSV(data) {
        const arr = Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : null);
        if (!arr) throw new Error(T.csvArrayErr);
        if (!arr.length) return '';
        const keys = [...new Set(arr.flatMap((o) => (o && typeof o === 'object' ? Object.keys(o) : ['value'])))];
        const cell = (v) => {
          const s = v === null || v === undefined ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v));
          return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        const lines = [keys.map(cell).join(',')];
        arr.forEach((item) => {
          if (item && typeof item === 'object') lines.push(keys.map((k) => cell(item[k])).join(','));
          else lines.push(cell(item));
        });
        return lines.join('\n');
      }

      // Lightweight YAML serializer & parser (covers standard key/value, nested objects, arrays)
      function parseScalar(v) {
        const t = v.trim();
        if (t === '' || t === 'null' || t === '~') return null;
        if (t === 'true') return true;
        if (t === 'false') return false;
        if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
        if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
          return t.slice(1, -1);
        }
        return t;
      }

      function parseYAML(text) {
        const lines = text.replace(/\r\n?/g, '\n').split('\n')
          .map((raw) => raw.replace(/\s+#.*$/, ''))
          .filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));

        function parseBlock(idx, minIndent) {
          let result = null;
          while (idx < lines.length) {
            const line = lines[idx];
            const indent = line.search(/\S/);
            if (indent < minIndent) break;
            const trimmed = line.trim();
            if (trimmed.startsWith('- ')) {
              if (!Array.isArray(result)) result = [];
              const rest = trimmed.slice(2).trim();
              if (rest.includes(':')) {
                const colon = rest.indexOf(':');
                const k = rest.slice(0, colon).trim();
                const v = rest.slice(colon + 1).trim();
                const obj = {};
                obj[k] = v ? parseScalar(v) : null;
                idx++;
                if (idx < lines.length && lines[idx].search(/\S/) > indent) {
                  const sub = parseBlock(idx, lines[idx].search(/\S/));
                  Object.assign(obj, sub.value);
                  idx = sub.idx;
                }
                result.push(obj);
              } else if (rest === '') {
                idx++;
                const sub = parseBlock(idx, indent + 1);
                result.push(sub.value);
                idx = sub.idx;
              } else {
                result.push(parseScalar(rest));
                idx++;
              }
            } else {
              if (result === null) result = {};
              const colon = trimmed.indexOf(':');
              if (colon === -1) { idx++; continue; }
              const k = trimmed.slice(0, colon).trim();
              const v = trimmed.slice(colon + 1).trim();
              idx++;
              if (v === '') {
                if (idx < lines.length && lines[idx].search(/\S/) > indent) {
                  const sub = parseBlock(idx, lines[idx].search(/\S/));
                  result[k] = sub.value;
                  idx = sub.idx;
                } else {
                  result[k] = null;
                }
              } else {
                result[k] = parseScalar(v);
              }
            }
          }
          return { value: result, idx };
        }
        return parseBlock(0, 0).value;
      }

      function toYAML(val, indent = 0) {
        const pad = '  '.repeat(indent);
        if (val === null || val === undefined) return 'null';
        if (typeof val === 'number' || typeof val === 'boolean') return String(val);
        if (typeof val === 'string') {
          if (/[:#\-?,\[\]{}&*!|>'"%@`\n]|^\s|\s$/.test(val) || val === '') return JSON.stringify(val);
          return val;
        }
        if (Array.isArray(val)) {
          if (!val.length) return '[]';
          return val.map((item) => {
            if (item && typeof item === 'object') {
              const nested = toYAML(item, indent + 1);
              return `${pad}- ${nested.trimStart()}`;
            }
            return `${pad}- ${toYAML(item, indent + 1)}`;
          }).join('\n');
        }
        const entries = Object.entries(val);
        if (!entries.length) return '{}';
        return entries.map(([k, v]) => {
          if (v && typeof v === 'object') {
            return `${pad}${k}:\n${toYAML(v, indent + 1)}`;
          }
          return `${pad}${k}: ${toYAML(v, indent + 1)}`;
        }).join('\n');
      }

      // XML <-> JSON
      function parseXML(text) {
        const doc = new DOMParser().parseFromString(text, 'application/xml');
        const err = doc.querySelector('parsererror');
        if (err) throw new Error(err.textContent.slice(0, 120));
        function nodeToObj(node) {
          const children = [...node.children];
          if (!children.length) return node.textContent;
          const obj = {};
          children.forEach((ch) => {
            const val = nodeToObj(ch);
            if (obj[ch.tagName] !== undefined) {
              if (!Array.isArray(obj[ch.tagName])) obj[ch.tagName] = [obj[ch.tagName]];
              obj[ch.tagName].push(val);
            } else {
              obj[ch.tagName] = val;
            }
          });
          return obj;
        }
        return { [doc.documentElement.tagName]: nodeToObj(doc.documentElement) };
      }

      function toXML(val, rootName = 'root', pretty = true, depth = 0) {
        const nl = pretty ? '\n' : '';
        const pad = pretty ? '  '.repeat(depth) : '';
        const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const safeTag = (k) => String(k).replace(/[^a-zA-Z0-9_.-]/g, '_').replace(/^[^a-zA-Z_]/, '_$&');

        if (val === null || val === undefined) return `${pad}<${rootName}/>`;
        if (typeof val !== 'object') return `${pad}<${rootName}>${esc(val)}</${rootName}>`;
        if (Array.isArray(val)) {
          const items = val.map((item) => toXML(item, 'item', pretty, depth + 1)).join(nl);
          return `${pad}<${rootName}>${nl}${items}${nl}${pad}</${rootName}>`;
        }
        const entries = Object.entries(val);
        if (depth === 0 && entries.length === 1) {
          return toXML(entries[0][1], safeTag(entries[0][0]), pretty, 0);
        }
        const inner = entries.map(([k, v]) => {
          const tag = safeTag(k);
          if (Array.isArray(v)) return v.map((it) => toXML(it, tag, pretty, depth + 1)).join(nl);
          return toXML(v, tag, pretty, depth + 1);
        }).join(nl);
        return `${pad}<${rootName}>${nl}${inner}${nl}${pad}</${rootName}>`;
      }

      // Clean Markdown -> HTML
      function mdToHtml(md) {
        let h = escHtml(md.replace(/\r\n?/g, '\n'));
        h = h.replace(/```(\w*)\n([\s\S]*?)```/g, (_, _lang, code) => `<pre><code>${code}</code></pre>`);
        h = h.replace(/^### (.+)$/gm, '<h3>$1</h3>');
        h = h.replace(/^## (.+)$/gm, '<h2>$1</h2>');
        h = h.replace(/^# (.+)$/gm, '<h1>$1</h1>');
        h = h.replace(/^\- (.+)$/gm, '<li>$1</li>');
        h = h.replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>\n${m}</ul>\n`);
        h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        h = h.replace(/\*(.+?)\*/g, '<em>$1</em>');
        h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
        h = h.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
        h = h.replace(/^(?!<(?:h[1-3]|ul|li|pre|\/))(.+)$/gm, '<p>$1</p>');
        return h;
      }

      function htmlToText(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return (doc.body.textContent || '').trim();
      }

      loadBtn.addEventListener('click', () => fileIn.click());
      fileIn.addEventListener('change', async () => {
        const f = fileIn.files?.[0];
        if (!f) return;
        const ext = extOf(f.name);
        if (['json', 'csv', 'yaml', 'xml', 'md', 'html'].includes(ext)) fromSel.value = ext;
        else if (ext === 'yml') fromSel.value = 'yaml';
        inArea.value = await f.text();
        fileIn.value = '';
      });

      runBtn.addEventListener('click', () => {
        const src = inArea.value;
        const from = fromSel.value;
        const to = toSel.value;
        const minify = minifyCheck.checked;
        mdPrevWrap.style.display = 'none';

        if (!src.trim()) return setStatus(statusEl, T.noFiles, 'err');

        try {
          let result = '';
          if (from === 'md' && to === 'html') {
            result = mdToHtml(src);
            if (minify) result = result.replace(/>\s+</g, '><').trim();
            mdPrev.innerHTML = result;
            mdPrevWrap.style.display = '';
          } else if (from === 'html' && to === 'txt') {
            result = htmlToText(src);
          } else if (from === 'md' && to === 'txt') {
            result = htmlToText(mdToHtml(src));
          } else {
            let parsed;
            if (from === 'json') parsed = JSON.parse(src);
            else if (from === 'csv') parsed = parseCSV(src);
            else if (from === 'yaml') parsed = parseYAML(src);
            else if (from === 'xml') parsed = parseXML(src);
            else parsed = { text: src };

            if (to === 'json') result = JSON.stringify(parsed, null, minify ? 0 : 2);
            else if (to === 'csv') result = toCSV(parsed);
            else if (to === 'yaml') result = toYAML(parsed);
            else if (to === 'xml') result = `<?xml version="1.0" encoding="UTF-8"?>${minify ? '' : '\n'}${toXML(parsed, 'root', !minify)}`;
            else if (to === 'html') result = `<pre>${escHtml(JSON.stringify(parsed, null, 2))}</pre>`;
            else result = typeof parsed === 'string' ? parsed : JSON.stringify(parsed, null, 2);
          }

          outArea.value = result;
          setStatus(statusEl, `${T.done} (${fmtBytes(new Blob([result]).size)})`, 'ok');
        } catch (err) {
          setStatus(statusEl, T.dataParseErr(from, err.message), 'err');
        }
      });

      copyBtn.addEventListener('click', async () => {
        if (!outArea.value) return showToast(T.nothingToCopy);
        await navigator.clipboard.writeText(outArea.value);
        showToast(T.copied);
      });

      dlBtn.addEventListener('click', () => {
        if (!outArea.value) return;
        const ext = toSel.value;
        downloadBlob(new Blob([outArea.value], { type: 'text/plain;charset=utf-8' }), `converted.${ext}`);
      });
    })();

    /* --- 4b. ZIP Create & Extract --- */
    (() => {
      const sp = $('[data-subpanel="zip"]', panel);
      const createDrop = $('[data-zip-create-drop]', sp);
      const createInput = $('input[type="file"]', createDrop);
      const levelSel = $('[name="zipLevel"]', sp);
      const createBtn = $('[data-zip-create]', sp);
      const clearBtn = $('[data-zip-clear]', sp);
      const createList = $('[data-zip-create-list]', sp);
      const createStatus = $('[data-zip-create-status]', sp);

      const openDrop = $('[data-zip-open-drop]', sp);
      const openInput = $('input[type="file"]', openDrop);
      const openList = $('[data-zip-open-list]', sp);
      const openStatus = $('[data-zip-open-status]', sp);

      let packFiles = [];
      let extractedEntries = [];

      function renderPack() {
        createList.innerHTML = '';
        packFiles.forEach((f, i) => {
          const li = document.createElement('li');
          li.className = 'conv-item';
          li.innerHTML = `
            <div class="conv-meta">
              <div class="conv-name">${escHtml(f.name)}</div>
              <div class="conv-size">${fmtBytes(f.size)}</div>
            </div>
            <div class="conv-item-actions">
              <button type="button" class="btn" data-rm="${i}">${T.remove}</button>
            </div>`;
          createList.appendChild(li);
        });
        createBtn.disabled = packFiles.length === 0;
        clearBtn.disabled = packFiles.length === 0;
      }

      createList.addEventListener('click', (e) => {
        const rm = e.target.closest('[data-rm]');
        if (rm) { packFiles.splice(+rm.dataset.rm, 1); renderPack(); }
      });

      wireDropzone(createDrop, createInput, (added) => {
        packFiles.push(...added);
        setStatus(createStatus, '');
        renderPack();
      });

      clearBtn.addEventListener('click', () => {
        packFiles = [];
        setStatus(createStatus, '');
        renderPack();
      });

      createBtn.addEventListener('click', async () => {
        if (!packFiles.length) return setStatus(createStatus, T.noFiles, 'err');
        createBtn.disabled = true;
        setStatus(createStatus, T.zipPacking);
        try {
          const JSZip = await getJSZip();
          const zip = new JSZip();
          let origTotal = 0;
          packFiles.forEach((f) => { origTotal += f.size; zip.file(f.name, f); });
          const lvl = Number(levelSel.value);
          const blob = await zip.generateAsync({
            type: 'blob',
            compression: lvl === 0 ? 'STORE' : 'DEFLATE',
            compressionOptions: { level: lvl || 1 }
          });
          downloadBlob(blob, 'archive.zip');
          const pct = origTotal ? Math.round(((origTotal - blob.size) / origTotal) * 100) : 0;
          const diff = pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`;
          setStatus(createStatus, `${T.done} ${fmtBytes(origTotal)} → ${fmtBytes(blob.size)} (${diff})`, 'ok');
        } catch (err) {
          setStatus(createStatus, T.errorPrefix + err.message, 'err');
        } finally {
          createBtn.disabled = false;
        }
      });

      wireDropzone(openDrop, openInput, async (added) => {
        const f = added[0];
        openList.innerHTML = '';
        extractedEntries = [];
        setStatus(openStatus, T.loadingLib('JSZip'));
        try {
          const JSZip = await getJSZip();
          const zip = await JSZip.loadAsync(f);
          zip.forEach((relPath, entry) => {
            if (!entry.dir) extractedEntries.push({ path: relPath, entry });
          });
          if (!extractedEntries.length) {
            return setStatus(openStatus, T.zipEmpty);
          }
          extractedEntries.forEach((item, idx) => {
            const li = document.createElement('li');
            li.className = 'conv-item';
            li.innerHTML = `
              <div class="conv-meta">
                <div class="conv-name">${escHtml(item.path)}</div>
              </div>
              <div class="conv-item-actions">
                <button type="button" class="btn primary" data-unzip="${idx}">${T.download}</button>
              </div>`;
            openList.appendChild(li);
          });
          setStatus(openStatus, T.zipFilesCount(extractedEntries.length), 'ok');
        } catch (err) {
          setStatus(openStatus, T.errorPrefix + err.message, 'err');
        }
      });

      openList.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-unzip]');
        if (!btn) return;
        const item = extractedEntries[+btn.dataset.unzip];
        if (!item) return;
        const blob = await item.entry.async('blob');
        const fname = item.path.split('/').pop() || 'file';
        downloadBlob(blob, fname);
      });

      renderPack();
    })();
  })();
})();
