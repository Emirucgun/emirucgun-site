// Optional sound, off until the visitor turns it on. Nothing is a recording: the city hum is
// filtered noise and the tram bell is two decaying sine partials.
let ctx = null, master = null, hum = null, enabled = false;

function start() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // the city: brown noise through a low-pass filter, slowly breathing
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 520;
  hum = ctx.createGain(); hum.gain.value = .32;
  const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
  lfo.frequency.value = .07; lfoGain.gain.value = .08;
  lfo.connect(lfoGain).connect(hum.gain);
  src.connect(lp).connect(hum).connect(master);
  src.start(); lfo.start();
}

export function setSound(on) {
  enabled = on;
  if (on && !ctx) start();
  if (!ctx) return;
  if (on) ctx.resume();
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(on ? .5 : 0, t, .4);
}

export function bell() {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime;
  for (const [hit, f] of [[0, 1], [.32, 1]]) {
    for (const [ratio, amp, decay] of [[1, .32, 1.4], [2.76, .14, .7], [5.4, .05, .35]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 1318.5 * ratio * f;
      g.gain.setValueAtTime(0, t + hit);
      g.gain.linearRampToValueAtTime(amp, t + hit + .005);
      g.gain.exponentialRampToValueAtTime(.0001, t + hit + decay);
      o.connect(g).connect(master);
      o.start(t + hit); o.stop(t + hit + decay + .05);
    }
  }
}

// a soft rumble while the tram moves
export function rolling(speed) {
  if (!hum || !ctx) return;
  hum.gain.setTargetAtTime(.32 + Math.min(speed / 20, 1) * .25, ctx.currentTime, .3);
}
