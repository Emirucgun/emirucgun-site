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
      remove: 'Kaldır',
      up: '↑',
      down: '↓',
      noFiles: 'Önce Adım 1\'den en az bir dosya seç veya sürükleyip bırak.',
      converting: 'Dönüştürülüyor…',
      done: 'Hazır!',
      doneCount: (n) => `${n} dosya dönüştürüldü. Aşağıdan indirebilirsin.`,
      errorPrefix: 'Hata: ',
      copied: 'Kopyalandı.',
      nothingToCopy: 'Kopyalanacak çıktı yok.',
      zipPacking: 'ZIP hazırlanıyor…',
      loadingLib: (name) => `${name} aracı yükleniyor…`,
      downloadingFfmpeg: (mb, totalMb) =>
        totalMb ? `Video/Ses motoru indiriliyor: ${mb} / ${totalMb} MB (yalnızca ilk kullanımda)` : 'Video/Ses motoru indiriliyor (~31 MB, yalnızca ilk kullanımda)…',
      initFfmpeg: 'Motor başlatılıyor…',
      ffmpegProcessing: (p) => `Dönüştürülüyor… %${p}`,
      avifUnsupported: 'Tarayıcın AVIF kodlamayı desteklemediği için WebP olarak dönüştürüldü.',
      heicLoading: 'iPhone HEIC görseli çözülüyor…',
      pdfPages: (n) => `${n} sayfa`,
      pdfNeedTwo: 'Birleştirmek için en az 2 PDF dosyası eklemelisin.',
      pdfInvalidRange: 'Geçersiz sayfa aralığı. Örnek: 1-3, 5, 8-10',
      pdfRenderingPage: (i, n) => `Sayfa ${i} / ${n} işleniyor…`,
      pdfAlreadySmall: 'Bu PDF zaten metin ağırlıklı ve çok küçük; görsel sıkıştırma boyutunu büyütüyordu, bu yüzden kayıpsız optimize edilmiş en küçük sürüm hazırlandı.',
      pdfReady: 'PDF hazır! Aşağıdaki İndir butonuna tıkla.',
      zipEmpty: 'Bu ZIP arşivinin içinde dosya bulunamadı.',
      zipFilesCount: (n) => `Arşivde ${n} dosya bulundu. İstediğini aşağıdan indir.`,
      dataParseErr: (fmt, msg) => `${fmt.toUpperCase()} okunamadı: ${msg}`,
      csvArrayErr: 'CSV için veri bir tablo/dizi formatında olmalı.',
      smaller: (pct) => `%${pct} küçüldü`,
      larger: (pct) => `+%${pct}`,
      sameSize: 'Aynı boyut',
      fileTooBigWarn: 'Bilgi: 250 MB üstü dosyalar tarayıcı belleğini zorlayabilir.',
      selectedFile: (name, size) => `Seçildi: ${name} (${size}) — şimdi dönüştürebilirsin.`,
      selectedFiles: (n) => `${n} dosya seçildi — ayarları kontrol edip dönüştür.`,
      autoSwitchedAudio: 'Ses dosyası algılandı — hedef format otomatik olarak MP3 seçildi.',
      bgDownloading: (p) => `Yapay zekâ modeli indiriliyor (yalnızca ilk kullanımda)… %${p}`,
      bgRunning: 'Arka plan yapay zekâ ile siliniyor…',
      bgReady: 'Arka plan silindi! Aşağıdan inceleyip indirebilirsin.'
    },
    en: {
      bytes: 'B', kb: 'KB', mb: 'MB', gb: 'GB',
      download: 'Download',
      remove: 'Remove',
      up: '↑',
      down: '↓',
      noFiles: 'Pick or drop at least one file in Step 1 first.',
      converting: 'Converting…',
      done: 'Ready!',
      doneCount: (n) => `${n} file(s) converted. Click Download below.`,
      errorPrefix: 'Error: ',
      copied: 'Copied.',
      nothingToCopy: 'Nothing to copy.',
      zipPacking: 'Packing ZIP…',
      loadingLib: (name) => `Loading ${name}…`,
      downloadingFfmpeg: (mb, totalMb) =>
        totalMb ? `Downloading Video/Audio engine: ${mb} / ${totalMb} MB (first use only)` : 'Downloading Video/Audio engine (~31 MB, first use only)…',
      initFfmpeg: 'Starting engine…',
      ffmpegProcessing: (p) => `Converting… ${p}%`,
      avifUnsupported: 'Your browser does not support AVIF encoding, so WebP was used instead.',
      heicLoading: 'Decoding iPhone HEIC image…',
      pdfPages: (n) => `${n} pages`,
      pdfNeedTwo: 'Add at least 2 PDF files to merge.',
      pdfInvalidRange: 'Invalid page range. Example: 1-3, 5, 8-10',
      pdfRenderingPage: (i, n) => `Processing page ${i} / ${n}…`,
      pdfAlreadySmall: 'This PDF is already text-based and compact; image compression would make it larger, so the smallest lossless-optimized version was prepared instead.',
      pdfReady: 'PDF ready! Click Download below.',
      zipEmpty: 'No files found inside this ZIP.',
      zipFilesCount: (n) => `Found ${n} file(s) in archive. Download any file below.`,
      dataParseErr: (fmt, msg) => `Could not parse ${fmt.toUpperCase()}: ${msg}`,
      csvArrayErr: 'CSV output requires an array of objects or an object.',
      smaller: (pct) => `-${pct}% smaller`,
      larger: (pct) => `+${pct}%`,
      sameSize: 'Same size',
      fileTooBigWarn: 'Note: Files over 250 MB may hit browser memory limits.',
      selectedFile: (name, size) => `Selected: ${name} (${size}) — ready to convert.`,
      selectedFiles: (n) => `${n} file(s) selected — pick your format and convert.`,
      autoSwitchedAudio: 'Audio file detected — target format automatically switched to MP3.',
      bgDownloading: (p) => `Downloading AI model (first use only)… ${p}%`,
      bgRunning: 'Removing background with AI…',
      bgReady: 'Background removed! Preview and download below.'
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

  function showResultBox(box, name, detailHtml, blob) {
    if (!box) return;
    if (!blob) {
      box.classList.remove('show');
      box.innerHTML = '';
      return;
    }
    box.classList.add('show');
    box.innerHTML = `
      <div class="conv-result-info">
        <strong>${escHtml(name)}</strong>
        <span>${detailHtml}</span>
      </div>
      <button type="button" class="btn success" data-res-dl>${T.download}</button>`;
    $('[data-res-dl]', box).addEventListener('click', () => downloadBlob(blob, name));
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

      view.setUint8(0, 0x42); view.setUint8(1, 0x4D);
      view.setUint32(2, fileSize, true);
      view.setUint32(10, 54, true);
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
          bytes[d] = data[s + 2];
          bytes[d + 1] = data[s + 1];
          bytes[d + 2] = data[s];
        }
      }
      return new Blob([buf], { type: 'image/bmp' });
    }

    async function encodeICO(canvas, size) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      c.getContext('2d').drawImage(canvas, 0, 0, size, size);
      const pngBlob = await new Promise((res) => c.toBlob(res, 'image/png'));
      const pngBuf = new Uint8Array(await pngBlob.arrayBuffer());
      const out = new ArrayBuffer(22 + pngBuf.length);
      const view = new DataView(out);
      view.setUint16(0, 0, true);
      view.setUint16(2, 1, true);
      view.setUint16(4, 1, true);
      view.setUint8(6, size >= 256 ? 0 : size);
      view.setUint8(7, size >= 256 ? 0 : size);
      view.setUint8(8, 0);
      view.setUint8(9, 0);
      view.setUint16(10, 1, true);
      view.setUint16(12, 32, true);
      view.setUint32(14, pngBuf.length, true);
      view.setUint32(18, 22, true);
      new Uint8Array(out, 22).set(pngBuf);
      return new Blob([out], { type: 'image/x-icon' });
    }

    async function loadImageSource(file) {
      let blob = file;
      const ext = extOf(file.name);
      if (ext === 'heic' || ext === 'heif' || /heic|heif/i.test(file.type)) {
        setStatus(statusEl, T.heicLoading, 'info');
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
      drop.classList.toggle('has-files', queue.length > 0);
      queue.forEach((item, idx) => {
        const li = document.createElement('li');
        li.className = 'conv-item' + (item.resultBlob ? ' ready' : '');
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
            ${item.resultBlob ? `<button type="button" class="btn success" data-dl="${idx}">${T.download}</button>` : ''}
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
      // Smart default: if user drops a WebP, suggest JPG instead of WebP->WebP
      if (queue.length === 1 && extOf(queue[0].file.name) === 'webp' && formatSel.value === 'webp') {
        formatSel.value = 'jpg';
        updateFieldVisibility();
      }
      setStatus(statusEl, T.selectedFiles(queue.length), 'info');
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
      setStatus(statusEl, T.converting, 'info');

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
      setStatus(statusEl, T.zipPacking, 'info');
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
    const AUDIO_INPUT_EXTS = new Set(['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'opus', 'wma']);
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
        let lastLogs = [];
        async function fetchWithProgress(url) {
          const resp = await fetch(url);
          if (!resp.ok) throw new Error('HTTP ' + resp.status + ' loading ' + url);
          const total = Number(resp.headers.get('content-length')) || 0;
          if (!resp.body) {
            return await resp.blob();
          }
          const reader = resp.body.getReader();
          const chunks = [];
          let received = 0;
          let lastPost = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.length;
            const now = Date.now();
            if (now - lastPost > 120) {
              lastPost = now;
              self.postMessage({ type: 'download', received, total });
            }
          }
          self.postMessage({ type: 'download', received, total: total || received });
          return new Blob(chunks, { type: 'application/wasm' });
        }

        self.onmessage = async (e) => {
          const { type, id, payload } = e.data;
          try {
            if (type === 'load') {
              if (!core) {
                importScripts('${CORE_BASE}/ffmpeg-core.js');
                const wasmBlob = await fetchWithProgress('${CORE_BASE}/ffmpeg-core.wasm');
                const wasmURL = URL.createObjectURL(wasmBlob);
                self.postMessage({ type: 'init' });
                const configHash = btoa(JSON.stringify({ wasmURL }));
                core = await self.createFFmpegCore({
                  mainScriptUrlOrBlob: '${CORE_BASE}/ffmpeg-core.js#' + configHash
                });
                URL.revokeObjectURL(wasmURL);
                core.setLogger(({ message }) => {
                  if (message) {
                    lastLogs.push(message);
                    if (lastLogs.length > 15) lastLogs.shift();
                  }
                });
                core.setProgress(({ progress }) => {
                  if (Number.isFinite(progress)) {
                    self.postMessage({ type: 'progress', progress: Math.max(0, Math.min(1, progress)) });
                  }
                });
              }
              self.postMessage({ type: 'done', id });
            } else if (type === 'exec') {
              lastLogs = [];
              const { inputName, outputName, data, args } = payload;
              core.FS.writeFile(inputName, new Uint8Array(data));
              const rc = core.exec(...args);
              if (rc !== 0) {
                try { core.FS.unlink(inputName); } catch {}
                try { core.FS.unlink(outputName); } catch {}
                const tail = lastLogs.slice(-3).join(' | ');
                throw new Error('FFmpeg (' + rc + '): ' + (tail || 'conversion failed'));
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

    function runWorkerCall(type, payload, transfer = [], callbacks = {}) {
      return new Promise((resolve, reject) => {
        if (!ffmpegWorker) ffmpegWorker = createFFmpegWorker();
        const id = Math.random().toString(36).slice(2);
        const handler = (e) => {
          const msg = e.data;
          if (msg.type === 'download') {
            if (callbacks.onDownload) callbacks.onDownload(msg.received, msg.total);
            return;
          }
          if (msg.type === 'init') {
            if (callbacks.onInit) callbacks.onInit();
            return;
          }
          if (msg.type === 'progress') {
            if (callbacks.onProgress) callbacks.onProgress(msg.progress);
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
      drop.classList.toggle('has-files', !!currentFile);
      if (currentFile) {
        const li = document.createElement('li');
        li.className = 'conv-item' + (outputBlob ? ' ready' : '');
        const sizeText = outputBlob
          ? `${fmtBytes(currentFile.size)} → <b>${fmtBytes(outputBlob.size)}</b> ${savingsBadge(currentFile.size, outputBlob.size)}`
          : fmtBytes(currentFile.size);
        li.innerHTML = `
          <div class="conv-meta">
            <div class="conv-name">${escHtml(outputName || currentFile.name)}</div>
            <div class="conv-size">${sizeText}</div>
          </div>
          <div class="conv-item-actions">
            ${outputBlob ? `<button type="button" class="btn success" data-media-dl>${T.download}</button>` : ''}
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

      // Smart default: if user uploads an audio file, switch target to MP3 (or WAV if already MP3)
      const ext = extOf(currentFile.name);
      const isAudioFile = currentFile.type.startsWith('audio/') || AUDIO_INPUT_EXTS.has(ext);
      let note = T.selectedFile(currentFile.name, fmtBytes(currentFile.size));
      if (isAudioFile && !AUDIO_FORMATS.has(formatSel.value)) {
        formatSel.value = ext === 'mp3' ? 'wav' : 'mp3';
        updateMediaOpts();
        note = T.autoSwitchedAudio;
      }
      if (currentFile.size > 250 * 1024 * 1024) {
        note += ' ' + T.fileTooBigWarn;
      }
      setStatus(statusEl, note, 'info');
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
      const preset = presetSel.value;
      const res = resSel.value;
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
          setStatus(statusEl, T.downloadingFfmpeg(), 'info');
          setProgress(progEl, T.downloadingFfmpeg(), 5);
          await runWorkerCall('load', {}, [], {
            onDownload: (rec, tot) => {
              const mb = (rec / 1048576).toFixed(1);
              const tmb = tot ? (tot / 1048576).toFixed(1) : 0;
              const pct = tot ? (rec / tot) * 90 : 40;
              setProgress(progEl, T.downloadingFfmpeg(mb, tmb), pct);
            },
            onInit: () => {
              setProgress(progEl, T.initFfmpeg, 95);
            }
          });
          ffmpegReady = true;
        }

        setStatus(statusEl, T.converting, 'info');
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
          {
            onProgress: (p) => {
              const pct = Math.round(p * 100);
              setProgress(progEl, T.ffmpegProcessing(pct), pct);
            }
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
        setStatus(statusEl, T.doneCount(1), 'ok');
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
      const resBox = $('[data-result]', sp);
      let files = [];

      function render() {
        listEl.innerHTML = '';
        drop.classList.toggle('has-files', files.length > 0);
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

      wireDropzone(drop, input, (added) => {
        files.push(...added);
        showResultBox(resBox, '', '', null);
        setStatus(statusEl, T.selectedFiles(files.length), 'info');
        render();
      });
      clearBtn.addEventListener('click', () => {
        files = [];
        setStatus(statusEl, '');
        showResultBox(resBox, '', '', null);
        render();
      });

      async function toPngOrJpgBytes(file) {
        if (file.type === 'image/jpeg') return { kind: 'jpg', bytes: new Uint8Array(await file.arrayBuffer()) };
        if (file.type === 'image/png') return { kind: 'png', bytes: new Uint8Array(await file.arrayBuffer()) };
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
        setStatus(statusEl, T.loadingLib('PDF'), 'info');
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
          const blob = new Blob([pdfBytes], { type: 'application/pdf' });
          setStatus(statusEl, T.pdfReady, 'ok');
          showResultBox(resBox, 'images.pdf', `${T.pdfPages(files.length)} · ${fmtBytes(pdfBytes.length)}`, blob);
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
      let outputs = [];

      function clearOutputs() {
        outputs.forEach((o) => URL.revokeObjectURL(o.url));
        outputs = [];
        listEl.innerHTML = '';
        zipBtn.disabled = true;
      }

      wireDropzone(drop, input, (added) => {
        pdfFile = added[0];
        drop.classList.add('has-files');
        clearOutputs();
        setStatus(statusEl, T.selectedFile(pdfFile.name, fmtBytes(pdfFile.size)), 'info');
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
        setStatus(statusEl, T.loadingLib('PDF.js'), 'info');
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
            li.className = 'conv-item ready';
            li.innerHTML = `
              <img class="conv-thumb" src="${url}" alt="">
              <div class="conv-meta">
                <div class="conv-name">${escHtml(name)}</div>
                <div class="conv-size">${fmtBytes(blob.size)}</div>
              </div>
              <div class="conv-item-actions">
                <button type="button" class="btn success" data-dl="${outputs.length - 1}">${T.download}</button>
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
        setStatus(statusEl, T.zipPacking, 'info');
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
      const resBox = $('[data-result]', sp);
      let files = [];

      function render() {
        listEl.innerHTML = '';
        drop.classList.toggle('has-files', files.length > 0);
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

      wireDropzone(drop, input, (added) => {
        files.push(...added);
        showResultBox(resBox, '', '', null);
        setStatus(statusEl, files.length < 2 ? T.pdfNeedTwo : T.selectedFiles(files.length), 'info');
        render();
      });
      clearBtn.addEventListener('click', () => {
        files = [];
        setStatus(statusEl, '');
        showResultBox(resBox, '', '', null);
        render();
      });

      runBtn.addEventListener('click', async () => {
        if (files.length < 2) return setStatus(statusEl, T.pdfNeedTwo, 'err');
        runBtn.disabled = true;
        setStatus(statusEl, T.loadingLib('PDF'), 'info');
        try {
          const { PDFDocument } = await getPDFLib();
          const merged = await PDFDocument.create();
          for (const f of files) {
            const src = await PDFDocument.load(await f.arrayBuffer());
            const copied = await merged.copyPages(src, src.getPageIndices());
            copied.forEach((p) => merged.addPage(p));
          }
          const bytes = await merged.save();
          const blob = new Blob([bytes], { type: 'application/pdf' });
          setStatus(statusEl, T.pdfReady, 'ok');
          showResultBox(resBox, 'merged.pdf', `${T.pdfPages(merged.getPageCount())} · ${fmtBytes(bytes.length)}`, blob);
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
      const resBox = $('[data-result]', sp);

      let pdfFile = null;
      let pageCount = 0;

      wireDropzone(drop, input, async (added) => {
        pdfFile = added[0];
        drop.classList.add('has-files');
        showResultBox(resBox, '', '', null);
        setStatus(statusEl, T.loadingLib('PDF'), 'info');
        try {
          const { PDFDocument } = await getPDFLib();
          const doc = await PDFDocument.load(await pdfFile.arrayBuffer());
          pageCount = doc.getPageCount();
          rangeIn.placeholder = `1-${pageCount}`;
          setStatus(statusEl, `${pdfFile.name} — ${T.pdfPages(pageCount)} (${fmtBytes(pdfFile.size)})`, 'info');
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
        setStatus(statusEl, T.converting, 'info');
        try {
          const { PDFDocument } = await getPDFLib();
          const src = await PDFDocument.load(await pdfFile.arrayBuffer());
          const prefix = baseName(pdfFile.name);

          if (modeSel.value === 'single') {
            const out = await PDFDocument.create();
            const copied = await out.copyPages(src, indices);
            copied.forEach((p) => out.addPage(p));
            const bytes = await out.save();
            const blob = new Blob([bytes], { type: 'application/pdf' });
            setStatus(statusEl, T.pdfReady, 'ok');
            showResultBox(resBox, `${prefix}-split.pdf`, `${T.pdfPages(indices.length)} · ${fmtBytes(bytes.length)}`, blob);
          } else {
            const JSZip = await getJSZip();
            const zip = new JSZip();
            for (const idx of indices) {
              const out = await PDFDocument.create();
              const [copied] = await out.copyPages(src, [idx]);
              out.addPage(copied);
              zip.file(`${prefix}-p${String(idx + 1).padStart(2, '0')}.pdf`, await out.save());
            }
            const blob = await zip.generateAsync({ type: 'blob' });
            setStatus(statusEl, T.done, 'ok');
            showResultBox(resBox, `${prefix}-pages.zip`, `${T.pdfPages(indices.length)} · ${fmtBytes(blob.size)}`, blob);
          }
        } catch (err) {
          setStatus(statusEl, T.errorPrefix + err.message, 'err');
        } finally {
          runBtn.disabled = false;
        }
      });
    })();

    /* --- 3e. Compress PDF (Smart comparison so output never gets unexpectedly larger) --- */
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
      const resBox = $('[data-result]', sp);

      let pdfFile = null;

      qualIn.addEventListener('input', () => { qualOut.textContent = `${qualIn.value}%`; });
      modeSel.addEventListener('change', () => {
        qualIn.disabled = modeSel.value === 'lossless';
      });

      wireDropzone(drop, input, (added) => {
        pdfFile = added[0];
        drop.classList.add('has-files');
        showResultBox(resBox, '', '', null);
        setStatus(statusEl, T.selectedFile(pdfFile.name, fmtBytes(pdfFile.size)), 'info');
        runBtn.disabled = false;
      });

      runBtn.addEventListener('click', async () => {
        if (!pdfFile) return setStatus(statusEl, T.noFiles, 'err');
        runBtn.disabled = true;
        showResultBox(resBox, '', '', null);
        try {
          const { PDFDocument } = await getPDFLib();
          const origBytes = await pdfFile.arrayBuffer();

          // Always compute lossless version first as a safe baseline
          setStatus(statusEl, T.converting, 'info');
          const baseDoc = await PDFDocument.load(origBytes);
          baseDoc.setTitle(''); baseDoc.setAuthor(''); baseDoc.setSubject(''); baseDoc.setKeywords([]);
          baseDoc.setProducer(''); baseDoc.setCreator('');
          const losslessBytes = await baseDoc.save({ useObjectStreams: true });

          let bestBytes = losslessBytes.length < pdfFile.size ? losslessBytes : new Uint8Array(origBytes);
          let fallbackMsg = '';

          if (modeSel.value !== 'lossless') {
            setStatus(statusEl, T.loadingLib('PDF.js'), 'info');
            const pdfjs = await getPDFJS();
            const pdf = await pdfjs.getDocument({ data: new Uint8Array(origBytes) }).promise;
            const outDoc = await PDFDocument.create();
            const scale = modeSel.value === 'strong' ? 1.0 : 1.35;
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
            const rasterBytes = await outDoc.save({ useObjectStreams: true });
            if (rasterBytes.length < bestBytes.length) {
              bestBytes = rasterBytes;
            } else {
              fallbackMsg = T.pdfAlreadySmall;
            }
          }

          setProgress(progEl, T.done, 100);
          setTimeout(() => setProgress(progEl, '', null), 900);
          const blob = new Blob([bestBytes], { type: 'application/pdf' });
          const outName = `${baseName(pdfFile.name)}-compressed.pdf`;
          setStatus(statusEl, fallbackMsg || T.pdfReady, fallbackMsg ? 'info' : 'ok');
          showResultBox(
            resBox,
            outName,
            `${fmtBytes(pdfFile.size)} → <b>${fmtBytes(bestBytes.length)}</b> ${savingsBadge(pdfFile.size, bestBytes.length)}`,
            blob
          );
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
      const sampleBtn = $('[data-data-sample]', sp);
      const swapBtn = $('[data-data-swap]', sp);
      const inArea = $('[data-data-in]', sp);
      const outArea = $('[data-data-out]', sp);
      const runBtn = $('[data-data-run]', sp);
      const copyBtn = $('[data-data-copy]', sp);
      const dlBtn = $('[data-data-dl]', sp);
      const statusEl = $('[data-status]', sp);
      const mdPrevWrap = $('[data-md-preview-wrap]', sp);
      const mdPrev = $('[data-md-preview]', sp);

      const SAMPLES = {
        json: '[\n  { "ad": "Emir", "sehir": "Torino", "rol": "iOS" },\n  { "ad": "Ayse", "sehir": "Istanbul", "rol": "Web" }\n]',
        csv: 'ad,sehir,rol\nEmir,Torino,iOS\nAyse,Istanbul,Web',
        yaml: '- ad: Emir\n  sehir: Torino\n  rol: iOS\n- ad: Ayse\n  sehir: Istanbul\n  rol: Web',
        xml: '<kisiler>\n  <kisi><ad>Emir</ad><sehir>Torino</sehir></kisi>\n  <kisi><ad>Ayse</ad><sehir>Istanbul</sehir></kisi>\n</kisiler>',
        md: '# Merhaba Dünya\n\nBu bir **Markdown** örneğidir.\n\n- Hızlı\n- Tarayıcıda çalışır',
        html: '<h1>Merhaba</h1><p>Bu bir <strong>HTML</strong> paragrafıdır.</p>'
      };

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
          if (v && typeof v === 'object') return `${pad}${k}:\n${toYAML(v, indent + 1)}`;
          return `${pad}${k}: ${toYAML(v, indent + 1)}`;
        }).join('\n');
      }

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

      if (sampleBtn) {
        sampleBtn.addEventListener('click', () => {
          inArea.value = SAMPLES[fromSel.value] || SAMPLES.json;
          runBtn.click();
        });
      }

      if (swapBtn) {
        swapBtn.addEventListener('click', () => {
          const prevFrom = fromSel.value;
          const prevTo = toSel.value;
          if ([...fromSel.options].some((o) => o.value === prevTo)) fromSel.value = prevTo;
          if ([...toSel.options].some((o) => o.value === prevFrom)) toSel.value = prevFrom;
          if (outArea.value.trim()) {
            inArea.value = outArea.value;
            outArea.value = '';
          }
        });
      }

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
        downloadBlob(new Blob([outArea.value], { type: 'text/plain;charset=utf-8' }), `converted.${toSel.value}`);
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
      const createResBox = $('[data-zip-result]', sp);

      const openDrop = $('[data-zip-open-drop]', sp);
      const openInput = $('input[type="file"]', openDrop);
      const openList = $('[data-zip-open-list]', sp);
      const openStatus = $('[data-zip-open-status]', sp);

      let packFiles = [];
      let extractedEntries = [];

      function renderPack() {
        createList.innerHTML = '';
        createDrop.classList.toggle('has-files', packFiles.length > 0);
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
        showResultBox(createResBox, '', '', null);
        setStatus(createStatus, T.selectedFiles(packFiles.length), 'info');
        renderPack();
      });

      clearBtn.addEventListener('click', () => {
        packFiles = [];
        setStatus(createStatus, '');
        showResultBox(createResBox, '', '', null);
        renderPack();
      });

      createBtn.addEventListener('click', async () => {
        if (!packFiles.length) return setStatus(createStatus, T.noFiles, 'err');
        createBtn.disabled = true;
        setStatus(createStatus, T.zipPacking, 'info');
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
          setStatus(createStatus, T.done, 'ok');
          showResultBox(
            createResBox,
            'archive.zip',
            `${fmtBytes(origTotal)} → <b>${fmtBytes(blob.size)}</b> ${savingsBadge(origTotal, blob.size)}`,
            blob
          );
        } catch (err) {
          setStatus(createStatus, T.errorPrefix + err.message, 'err');
        } finally {
          createBtn.disabled = false;
        }
      });

      wireDropzone(openDrop, openInput, async (added) => {
        const f = added[0];
        openDrop.classList.add('has-files');
        openList.innerHTML = '';
        extractedEntries = [];
        setStatus(openStatus, T.loadingLib('ZIP'), 'info');
        try {
          const JSZip = await getJSZip();
          const zip = await JSZip.loadAsync(f);
          zip.forEach((relPath, entry) => {
            if (!entry.dir) extractedEntries.push({ path: relPath, entry });
          });
          if (!extractedEntries.length) {
            return setStatus(openStatus, T.zipEmpty, 'info');
          }
          extractedEntries.forEach((item, idx) => {
            const li = document.createElement('li');
            li.className = 'conv-item ready';
            li.innerHTML = `
              <div class="conv-meta">
                <div class="conv-name">${escHtml(item.path)}</div>
              </div>
              <div class="conv-item-actions">
                <button type="button" class="btn success" data-unzip="${idx}">${T.download}</button>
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

  /* ==========================================================================
     5. AI BACKGROUND REMOVER (@imgly/background-removal, 100% in-browser)
     ========================================================================== */
  (() => {
    const panel = $('[data-panel="bg"]');
    if (!panel) return;

    const drop = $('[data-drop]', panel);
    const input = $('input[type="file"]', drop);
    const modeSel = $('[name="bgOutMode"]', panel);
    const colorField = $('[data-bg-color-field]', panel);
    const colorIn = $('[name="bgFillColor"]', panel);
    const modelSel = $('[name="bgModel"]', panel);
    const runBtn = $('[data-bg-run]', panel);
    const clearBtn = $('[data-bg-clear]', panel);
    const progEl = $('[data-bg-progress]', panel);
    const statusEl = $('[data-bg-status]', panel);
    const resBox = $('[data-bg-result]', panel);
    const compareEl = $('[data-bg-compare]', panel);
    const beforeImg = $('[data-bg-before]', panel);
    const afterImg = $('[data-bg-after]', panel);

    let bgModulePromise = null;
    function getBgRemover() {
      if (!bgModulePromise) {
        bgModulePromise = import('https://esm.sh/@imgly/background-removal@1.5.5');
      }
      return bgModulePromise;
    }

    let currentFile = null;
    let beforeUrl = '';
    let cutoutBlob = null;     // transparent PNG from AI
    let cutoutImg = null;      // cached HTMLImageElement for instant re-coloring
    let finalBlob = null;
    let afterUrl = '';

    function updateColorField() {
      colorField.style.display = modeSel.value === 'solid' ? '' : 'none';
    }
    modeSel.addEventListener('change', () => {
      updateColorField();
      if (cutoutImg) renderComposite();
    });
    colorIn.addEventListener('input', () => {
      if (cutoutImg && modeSel.value === 'solid') renderComposite();
    });
    updateColorField();

    async function renderComposite() {
      if (!cutoutImg || !currentFile) return;
      if (modeSel.value === 'transparent') {
        finalBlob = cutoutBlob;
      } else {
        const c = document.createElement('canvas');
        c.width = cutoutImg.naturalWidth || cutoutImg.width;
        c.height = cutoutImg.naturalHeight || cutoutImg.height;
        const ctx = c.getContext('2d');
        ctx.fillStyle = colorIn.value || '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(cutoutImg, 0, 0);
        finalBlob = await new Promise((res) => c.toBlob(res, 'image/png'));
      }

      if (afterUrl) URL.revokeObjectURL(afterUrl);
      afterUrl = URL.createObjectURL(finalBlob);
      afterImg.src = afterUrl;
      compareEl.classList.add('show');

      const outName = `${baseName(currentFile.name)}-nobg.png`;
      showResultBox(
        resBox,
        outName,
        `${fmtBytes(currentFile.size)} → <b>${fmtBytes(finalBlob.size)}</b>`,
        finalBlob
      );
    }

    function resetAll() {
      currentFile = null;
      cutoutBlob = null;
      cutoutImg = null;
      finalBlob = null;
      if (beforeUrl) { URL.revokeObjectURL(beforeUrl); beforeUrl = ''; }
      if (afterUrl) { URL.revokeObjectURL(afterUrl); afterUrl = ''; }
      beforeImg.removeAttribute('src');
      afterImg.removeAttribute('src');
      compareEl.classList.remove('show');
      drop.classList.remove('has-files');
      showResultBox(resBox, '', '', null);
      setStatus(statusEl, '');
      setProgress(progEl, '', null);
      runBtn.disabled = true;
      clearBtn.disabled = true;
    }

    wireDropzone(drop, input, (files) => {
      resetAll();
      currentFile = files[0];
      drop.classList.add('has-files');
      const isHeic = /heic|heif/i.test(extOf(currentFile.name));
      if (!isHeic) {
        beforeUrl = URL.createObjectURL(currentFile);
        beforeImg.src = beforeUrl;
      }
      setStatus(statusEl, T.selectedFile(currentFile.name, fmtBytes(currentFile.size)), 'info');
      runBtn.disabled = false;
      clearBtn.disabled = false;
    });

    clearBtn.addEventListener('click', resetAll);

    runBtn.addEventListener('click', async () => {
      if (!currentFile) return setStatus(statusEl, T.noFiles, 'err');
      runBtn.disabled = true;
      showResultBox(resBox, '', '', null);
      try {
        let srcBlob = currentFile;
        const ext = extOf(currentFile.name);
        if (ext === 'heic' || ext === 'heif' || /heic|heif/i.test(currentFile.type)) {
          setStatus(statusEl, T.heicLoading, 'info');
          const heic2any = await getHeic2Any();
          const conv = await heic2any({ blob: currentFile, toType: 'image/png' });
          srcBlob = Array.isArray(conv) ? conv[0] : conv;
          if (!beforeUrl) {
            beforeUrl = URL.createObjectURL(srcBlob);
            beforeImg.src = beforeUrl;
          }
        }

        setStatus(statusEl, T.bgDownloading(0), 'info');
        setProgress(progEl, T.bgDownloading(0), 5);
        const mod = await getBgRemover();

        cutoutBlob = await mod.removeBackground(srcBlob, {
          model: modelSel.value || 'isnet_quint8',
          progress: (key, current, total) => {
            if (key.startsWith('fetch:') && total > 0) {
              const pct = Math.min(95, Math.round((current / total) * 100));
              setProgress(progEl, T.bgDownloading(pct), pct);
            } else if (key.startsWith('compute:')) {
              setStatus(statusEl, T.bgRunning, 'info');
              setProgress(progEl, T.bgRunning, 90);
            }
          }
        });

        const tmpUrl = URL.createObjectURL(cutoutBlob);
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = tmpUrl; });
        URL.revokeObjectURL(tmpUrl);
        cutoutImg = img;

        await renderComposite();
        setProgress(progEl, T.done, 100);
        setTimeout(() => setProgress(progEl, '', null), 900);
        setStatus(statusEl, T.bgReady, 'ok');
      } catch (err) {
        setProgress(progEl, '', null);
        setStatus(statusEl, T.errorPrefix + (err && err.message ? err.message : err), 'err');
      } finally {
        runBtn.disabled = !currentFile;
      }
    });
  })();
})();
