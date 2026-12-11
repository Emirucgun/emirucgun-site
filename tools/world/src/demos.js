// The working demos inside the project sections. They are plain HTML controls and work without
// the 3D chip; they write what they are doing into `state`, and the chip reacts to it.
//   White Noise      → a procedural ambient mixer (no recordings: noise, filters, oscillators)
//   Harmonica Tuner  → YIN pitch detection on the microphone, mapped to a C harmonica
//   Ghosted          → sample messages and polite replies, typed out (the app itself uses an LLM)
//   SubSafe          → a subscription list whose data never leaves the device
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const tr = document.documentElement.lang.startsWith('tr');

export const state = {
  levels: new Float32Array(24),   // audio spectrum, 0..1
  audioOn: false,
  hole: -1, blow: true, tunerOn: false, cents: 0,
  tokenAt: 0,                     // time of the last typed character
  packets: [],                    // { born } for SubSafe
};

let ctx = null;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function noiseBuffer(c, seconds, kind) {
  const buf = c.createBuffer(2, c.sampleRate * seconds, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
      else if (kind === 'pink') { b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .2; }
      else d[i] = w;
    }
  }
  return buf;
}

/* ============================================================
   White Noise: rain, wind and a binaural beat, generated live
   ============================================================ */
function whiteNoise(root) {
  let graph = null;
  const play = $('[data-play]', root);
  const sliders = Object.fromEntries($$('input[type=range]', root).map((r) => [r.name, r]));

  function build() {
    const c = audio();
    const master = c.createGain(); master.gain.value = 0;
    const analyser = c.createAnalyser(); analyser.fftSize = 64; analyser.smoothingTimeConstant = .75;
    master.connect(analyser).connect(c.destination);

    // rain: pink noise, high-passed, plus random drops
    const rain = c.createGain();
    const rainSrc = c.createBufferSource(); rainSrc.buffer = noiseBuffer(c, 3, 'pink'); rainSrc.loop = true;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    rainSrc.connect(hp).connect(rain).connect(master); rainSrc.start();
    const dropBuf = noiseBuffer(c, .05, 'white');
    const dropTimer = setInterval(() => {
      if (!graph || rain.gain.value < .02) return;
      for (let k = 0; k < 3; k++) {
        const s = c.createBufferSource(); s.buffer = dropBuf;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 4000; bp.Q.value = 6;
        const g = c.createGain(); const t = c.currentTime + Math.random() * .08;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35 * Math.random(), t + .002); g.gain.exponentialRampToValueAtTime(.001, t + .04);
        s.connect(bp).connect(g).connect(rain); s.start(t); s.stop(t + .06);
      }
    }, 70);

    // wind: brown noise through a band-pass that slowly sweeps
    const wind = c.createGain();
    const windSrc = c.createBufferSource(); windSrc.buffer = noiseBuffer(c, 4, 'brown'); windSrc.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .8;
    const lfo = c.createOscillator(); lfo.frequency.value = .09;
    const lfoAmt = c.createGain(); lfoAmt.gain.value = 320;
    lfo.connect(lfoAmt).connect(bp.frequency);
    windSrc.connect(bp).connect(wind).connect(master); windSrc.start(); lfo.start();

    // binaural: 200 Hz in the left ear, 200 + beat in the right
    const bin = c.createGain();
    const merger = c.createChannelMerger(2);
    const L = c.createOscillator(), R = c.createOscillator();
    L.frequency.value = 200; R.frequency.value = 206;
    const lg = c.createGain(), rg = c.createGain(); lg.gain.value = rg.gain.value = .18;
    L.connect(lg).connect(merger, 0, 0); R.connect(rg).connect(merger, 0, 1);
    merger.connect(bin).connect(master); L.start(); R.start();

    graph = { master, analyser, rain, wind, bin, R, dropTimer, data: new Uint8Array(analyser.frequencyBinCount) };
    apply();
  }
  function apply() {
    if (!graph) return;
    const t = audio().currentTime;
    graph.rain.gain.setTargetAtTime(+sliders.rain.value / 100, t, .1);
    graph.wind.gain.setTargetAtTime(+sliders.wind.value / 100 * 1.4, t, .1);
    graph.bin.gain.setTargetAtTime(+sliders.binaural.value / 100, t, .1);
  }
  Object.values(sliders).forEach((s) => s.addEventListener('input', apply));
  play.addEventListener('click', () => {
    if (!graph) build();
    state.audioOn = !state.audioOn;
    graph.master.gain.setTargetAtTime(state.audioOn ? .6 : 0, audio().currentTime, .25);
    play.setAttribute('aria-pressed', String(state.audioOn));
    root.classList.toggle('on', state.audioOn);
  });
  // the spectrum, for the chip and the little meter in the card
  const meter = $('.meter', root);
  const bars = meter ? Array.from({ length: 24 }, () => meter.appendChild(document.createElement('i'))) : [];
  (function tick() {
    if (graph) {
      graph.analyser.getByteFrequencyData(graph.data);
      for (let i = 0; i < 24; i++) {
        const v = state.audioOn ? graph.data[Math.min(graph.data.length - 1, i + 1)] / 255 : 0;
        state.levels[i] += (v - state.levels[i]) * .35;
        if (bars[i]) bars[i].style.transform = `scaleY(${.06 + state.levels[i] * .94})`;
      }
    }
    requestAnimationFrame(tick);
  })();
  return () => { if (graph && state.audioOn) play.click(); };
}

/* ============================================================
   Harmonica Tuner: YIN on the microphone (or on a sample melody)
   ============================================================ */
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
// a C diatonic harmonica, Richter tuning: MIDI notes for holes 1–10
const BLOW = [60, 64, 67, 72, 76, 79, 84, 88, 91, 96];
const DRAW = [62, 67, 71, 74, 77, 81, 83, 86, 89, 93];

// YIN (de Cheveigné & Kawahara, 2002): the fundamental frequency of a buffer, or -1.
export function yin(buf, sampleRate, threshold = .12) {
  const half = Math.floor(buf.length / 2);
  const minTau = Math.floor(sampleRate / 2400), maxTau = Math.min(half - 2, Math.floor(sampleRate / 70));
  const d = new Float32Array(maxTau + 2);
  for (let tau = 1; tau <= maxTau + 1; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) { const x = buf[i] - buf[i + tau]; sum += x * x; }
    d[tau] = sum;
  }
  // cumulative mean normalised difference
  d[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= maxTau + 1; tau++) { run += d[tau]; d[tau] = d[tau] * tau / (run || 1); }
  let tau = -1;
  for (let t = Math.max(2, minTau); t < maxTau; t++) {
    if (d[t] < threshold) { while (t + 1 < maxTau && d[t + 1] < d[t]) t++; tau = t; break; }
  }
  if (tau < 0) return -1;
  // parabolic interpolation around the minimum
  const a = d[tau - 1], b = d[tau], c = d[tau + 1];
  const shift = (a - c) / (2 * (a - 2 * b + c) || 1);
  return sampleRate / (tau + (Number.isFinite(shift) ? shift : 0));
}

function tuner(root) {
  const note = $('.note', root), cents = $('.cents', root), where = $('.hole-text', root), needle = $('.needle i', root);
  const holes = $$('.holes i', root);
  const micBtn = $('[data-mic]', root), demoBtn = $('[data-melody]', root);
  let analyser = null, stream = null, melody = null, buf = null;

  function listen(node) {
    const c = audio();
    analyser = c.createAnalyser(); analyser.fftSize = 2048;
    buf = new Float32Array(analyser.fftSize);
    node.connect(analyser);
    state.tunerOn = true;
    root.classList.add('on');
  }
  function stop() {
    stream?.getTracks().forEach((t) => t.stop()); stream = null;
    melody?.stop(); melody = null;
    analyser = null; state.tunerOn = false; state.hole = -1;
    root.classList.remove('on');
    micBtn.setAttribute('aria-pressed', 'false'); demoBtn.setAttribute('aria-pressed', 'false');
  }
  micBtn.addEventListener('click', async () => {
    if (stream) { stop(); return; }
    stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      listen(audio().createMediaStreamSource(stream));
      micBtn.setAttribute('aria-pressed', 'true');
      where.textContent = tr ? 'Islık çal, mırıldan ya da mızıkanı üfle.' : 'Whistle, hum, or play your harmonica.';
    } catch {
      where.textContent = tr ? 'Mikrofona izin verilmedi. Örnek melodiyi deneyebilirsin.' : 'No microphone access. Try the sample melody instead.';
    }
  });
  // a sample melody, played aloud and fed to the same detector
  demoBtn.addEventListener('click', () => {
    if (melody) { stop(); return; }
    stop();
    const c = audio();
    const osc = c.createOscillator(); osc.type = 'triangle';
    const g = c.createGain(); g.gain.value = 0;
    osc.connect(g); g.connect(c.destination);
    const tune = [[60, 1], [62, 0], [64, 1], [67, 1], [67, 0], [71, 0], [72, 1], [74, 0], [76, 1], [72, 1]];
    const t0 = c.currentTime + .05;
    tune.forEach(([m], i) => {
      const t = t0 + i * .55;
      const f = 440 * 2 ** ((m - 69) / 12) * 2 ** ((Math.random() * 16 - 8) / 1200);   // a few cents off, like a real reed
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .03); g.gain.setValueAtTime(.22, t + .42); g.gain.linearRampToValueAtTime(0, t + .5);
    });
    osc.start(t0); osc.stop(t0 + tune.length * .55);
    osc.onended = () => { if (melody) stop(); };
    melody = osc;
    listen(g);
    demoBtn.setAttribute('aria-pressed', 'true');
  });

  (function tick() {
    if (analyser) {
      analyser.getFloatTimeDomainData(buf);
      let rms = 0;
      for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
      rms = Math.sqrt(rms / buf.length);
      const f = rms > .01 ? yin(buf, audio().sampleRate) : -1;
      if (f > 0) {
        const midi = 69 + 12 * Math.log2(f / 440);
        const m = Math.round(midi);
        const c = Math.round((midi - m) * 100);
        note.textContent = `${NAMES[(m % 12 + 12) % 12]}${Math.floor(m / 12) - 1}`;
        cents.textContent = `${c > 0 ? '+' : ''}${c} ${tr ? 'sent' : 'cents'}`;
        needle.style.transform = `translateX(${Math.max(-50, Math.min(50, c))}%)`;
        let hole = BLOW.indexOf(m), blow = true;
        if (hole < 0) { hole = DRAW.indexOf(m); blow = false; }
        state.hole = hole; state.blow = blow; state.cents = c;
        holes.forEach((h, i) => { h.classList.toggle('on', i === hole); h.classList.toggle('draw', i === hole && !blow); });
        where.textContent = hole < 0
          ? (tr ? 'Bu nota C mızıkada yok.' : "That note isn't on a C harmonica.")
          : tr ? `Delik ${hole + 1} · ${blow ? 'üfle' : 'çek'}` : `Hole ${hole + 1} · ${blow ? 'blow' : 'draw'}`;
      }
    }
    requestAnimationFrame(tick);
  })();
  return stop;
}

/* ============================================================
   Ghosted: a message comes in, a polite way out is typed back
   ============================================================ */
function ghosted(root) {
  const thread = $('.thread', root);
  let typing = null;
  $$('[data-msg]', root).forEach((b) => b.addEventListener('click', () => {
    clearInterval(typing);
    $$('[data-msg]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    thread.innerHTML = '';
    const inMsg = document.createElement('p'); inMsg.className = 'in'; inMsg.textContent = b.dataset.msg;
    const dots = document.createElement('p'); dots.className = 'out dots'; dots.innerHTML = '<i></i><i></i><i></i>';
    thread.append(inMsg, dots);
    setTimeout(() => {
      dots.remove();
      const out = document.createElement('p'); out.className = 'out';
      thread.append(out);
      const text = b.dataset.reply;
      let i = 0;
      typing = setInterval(() => {
        out.textContent = text.slice(0, ++i);
        state.tokenAt = performance.now();
        if (i >= text.length) clearInterval(typing);
      }, 22);
    }, 900);
  }));
}

/* ============================================================
   SubSafe: add subscriptions; the total updates, nothing is sent anywhere
   ============================================================ */
function subsafe(root) {
  const total = $('.total b', root), sent = $('.sent b', root);
  const fmt = new Intl.NumberFormat(tr ? 'tr-TR' : 'en-GB', { style: 'currency', currency: 'EUR' });
  const update = () => {
    const sum = $$('[data-price][aria-pressed="true"]', root).reduce((s, b) => s + +b.dataset.price, 0);
    total.textContent = fmt.format(sum);
    sent.textContent = '0';
  };
  $$('[data-price]', root).forEach((b) => b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    state.packets.push({ born: performance.now() });
    update();
  }));
  update();
}

export function initDemos() {
  const stops = [];
  const n = $('[data-demo="noise"]'); if (n) stops.push(whiteNoise(n));
  const t = $('[data-demo="tuner"]'); if (t) stops.push(tuner(t));
  const g = $('[data-demo="ghosted"]'); if (g) ghosted(g);
  const s = $('[data-demo="subsafe"]'); if (s) subsafe(s);
  // leaving the page or hiding the tab stops the sound and the microphone
  document.addEventListener('visibilitychange', () => { if (document.hidden) stops.forEach((f) => f && f()); });
}
