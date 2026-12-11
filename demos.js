/* ==========================================================================
   demos.js — the four small demos in the "Projects" section.

   Nothing here starts on its own: every demo waits until you press a button.

     1. White Noise      a sound mixer: rain, wind and a binaural beat, all made by code
                         (no recordings), using the browser's Web Audio API
     2. Harmonica Tuner  listens to the microphone (or plays a sample melody), finds the note
                         with the YIN algorithm and shows which harmonica hole plays it
     3. Ghosted          pick a message; a polite reply is typed back (prepared examples)
     4. SubSafe          tick some subscriptions; the monthly total adds up, nothing is sent anywhere

   Each demo is a function that gets its box in the page (the element with data-demo="…").
   At the bottom of the file, startDemos() finds the boxes and starts each one.
   ========================================================================== */

(function () {
  const isTurkish = document.documentElement.lang.startsWith('tr');
  const prefersLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Pick the Turkish or the English text.
  function t(turkish, english) {
    return isTurkish ? turkish : english;
  }

  /* ---------- sound: one shared AudioContext ----------
     The browser only allows sound after a click, so we create it the first time a demo needs it. */
  let audioContext = null;

  function getAudio() {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    return audioContext;
  }

  /* Makes a few seconds of random "noise" sound, in stereo.
       'white': plain random values (a hiss)
       'pink':  softer, with less treble (sounds like rain)
       'brown': deep and rumbly (sounds like wind)
     The pink and brown formulas are well-known filters that smooth the random values. */
  function makeNoise(audio, seconds, kind) {
    const buffer = audio.createBuffer(2, audio.sampleRate * seconds, audio.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const samples = buffer.getChannelData(channel);
      let last = 0;
      let b0 = 0, b1 = 0, b2 = 0;

      for (let i = 0; i < samples.length; i++) {
        const white = Math.random() * 2 - 1;   // a random number between -1 and 1

        if (kind === 'brown') {
          last = (last + 0.02 * white) / 1.02;
          samples[i] = last * 3.5;
        } else if (kind === 'pink') {
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.963 * b1 + white * 0.2965164;
          b2 = 0.57 * b2 + white * 1.0526913;
          samples[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
        } else {
          samples[i] = white;
        }
      }
    }
    return buffer;
  }

  /* ==========================================================================
     1. White Noise: rain, wind and a binaural beat
     ========================================================================== */
  function whiteNoiseDemo(box) {
    const playButton = box.querySelector('[data-play]');
    const sliders = {
      rain: box.querySelector('input[name=rain]'),
      wind: box.querySelector('input[name=wind]'),
      binaural: box.querySelector('input[name=binaural]'),
    };

    let sounds = null;       // built the first time Play is pressed
    let isPlaying = false;

    function buildSounds() {
      const audio = getAudio();

      // Everything goes through one main volume knob, which starts silent.
      const mainVolume = audio.createGain();
      mainVolume.gain.value = 0;
      mainVolume.connect(audio.destination);

      // --- Rain: pink noise with the low sounds cut off, plus little random drops ---
      const rainVolume = audio.createGain();
      rainVolume.connect(mainVolume);

      const rainNoise = audio.createBufferSource();
      rainNoise.buffer = makeNoise(audio, 3, 'pink');
      rainNoise.loop = true;
      const cutLows = audio.createBiquadFilter();
      cutLows.type = 'highpass';
      cutLows.frequency.value = 900;
      rainNoise.connect(cutLows).connect(rainVolume);
      rainNoise.start();

      const dropSound = makeNoise(audio, 0.05, 'white');
      setInterval(() => {
        if (!isPlaying || rainVolume.gain.value < 0.02) return;   // paused, or rain slider at zero: no drops
        for (let k = 0; k < 3; k++) {
          playDrop(audio, dropSound, rainVolume);
        }
      }, 70);

      // --- Wind: brown noise through a filter that slowly moves up and down ---
      const windVolume = audio.createGain();
      windVolume.connect(mainVolume);

      const windNoise = audio.createBufferSource();
      windNoise.buffer = makeNoise(audio, 4, 'brown');
      windNoise.loop = true;
      const windFilter = audio.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 500;
      windFilter.Q.value = 0.8;
      windNoise.connect(windFilter).connect(windVolume);

      // A very slow wave (one cycle every ~11 seconds) moves the filter: the wind "breathes".
      const slowWave = audio.createOscillator();
      slowWave.frequency.value = 0.09;
      const waveSize = audio.createGain();
      waveSize.gain.value = 320;
      slowWave.connect(waveSize).connect(windFilter.frequency);

      windNoise.start();
      slowWave.start();

      // --- Binaural beat: 200 Hz in the left ear, 206 Hz in the right ---
      const binauralVolume = audio.createGain();
      binauralVolume.connect(mainVolume);
      const leftAndRight = audio.createChannelMerger(2);
      leftAndRight.connect(binauralVolume);

      const leftTone = audio.createOscillator();
      leftTone.frequency.value = 200;
      const leftVolume = audio.createGain();
      leftVolume.gain.value = 0.18;
      leftTone.connect(leftVolume).connect(leftAndRight, 0, 0);   // into the left channel

      const rightTone = audio.createOscillator();
      rightTone.frequency.value = 206;
      const rightVolume = audio.createGain();
      rightVolume.gain.value = 0.18;
      rightTone.connect(rightVolume).connect(leftAndRight, 0, 1);  // into the right channel

      leftTone.start();
      rightTone.start();

      sounds = { mainVolume, rainVolume, windVolume, binauralVolume };
      applySliders();
    }

    // One short "tick" of a rain drop, at a random pitch and loudness.
    function playDrop(audio, dropSound, output) {
      const drop = audio.createBufferSource();
      drop.buffer = dropSound;

      const pitch = audio.createBiquadFilter();
      pitch.type = 'bandpass';
      pitch.frequency.value = 1800 + Math.random() * 4000;
      pitch.Q.value = 6;

      const volume = audio.createGain();
      const when = audio.currentTime + Math.random() * 0.08;
      volume.gain.setValueAtTime(0, when);
      volume.gain.linearRampToValueAtTime(0.35 * Math.random(), when + 0.002);   // quick start
      volume.gain.exponentialRampToValueAtTime(0.001, when + 0.04);              // quick fade

      drop.connect(pitch).connect(volume).connect(output);
      drop.start(when);
      drop.stop(when + 0.06);
    }

    // Read the three sliders (0–100) and set the volumes. The change is smoothed over 0.1 s.
    function applySliders() {
      if (!sounds) return;
      const now = getAudio().currentTime;
      sounds.rainVolume.gain.setTargetAtTime(sliders.rain.value / 100, now, 0.1);
      sounds.windVolume.gain.setTargetAtTime((sliders.wind.value / 100) * 1.4, now, 0.1);
      sounds.binauralVolume.gain.setTargetAtTime(sliders.binaural.value / 100, now, 0.1);
    }

    Object.values(sliders).forEach((slider) => slider.addEventListener('input', applySliders));

    function togglePlay() {
      if (!sounds) buildSounds();
      isPlaying = !isPlaying;
      const targetVolume = isPlaying ? 0.6 : 0;
      sounds.mainVolume.gain.setTargetAtTime(targetVolume, getAudio().currentTime, 0.25);   // fade in or out
      playButton.setAttribute('aria-pressed', String(isPlaying));
      box.classList.toggle('on', isPlaying);
    }

    playButton.addEventListener('click', togglePlay);

    // Returned so the page can stop the sound when you switch tabs.
    return function stopSound() {
      if (isPlaying) togglePlay();
    };
  }

  /* ==========================================================================
     2. Harmonica Tuner: which note are you playing, and which hole is it?
     ========================================================================== */

  const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

  // A C harmonica (Richter tuning). The notes of holes 1–10, as MIDI numbers (60 = middle C).
  const BLOW_NOTES = [60, 64, 67, 72, 76, 79, 84, 88, 91, 96];
  const DRAW_NOTES = [62, 67, 71, 74, 77, 81, 83, 86, 89, 93];

  // MIDI note number → frequency in Hz (69 is A4 = 440 Hz; each step is a semitone).
  function midiToFrequency(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Frequency in Hz → MIDI note number, with decimals (69.3 means "A4, 30 cents sharp").
  function frequencyToMidi(frequency) {
    return 69 + 12 * Math.log2(frequency / 440);
  }

  /* YIN (de Cheveigné & Kawahara, 2002): finds the pitch of a short piece of sound.
     The idea: a note repeats itself every N samples. Try many N ("tau"), measure how different the sound
     is from itself shifted by N, and pick the first N where it is almost the same.
     Returns the frequency in Hz, or -1 if there is no clear note. */
  function findPitch(samples, sampleRate, threshold = 0.12) {
    const half = Math.floor(samples.length / 2);
    const smallestTau = Math.floor(sampleRate / 2400);                     // highest note we look for: 2400 Hz
    const largestTau = Math.min(half - 2, Math.floor(sampleRate / 70));    // lowest note we look for: 70 Hz
    const difference = new Float32Array(largestTau + 2);

    // Step 1: how different is the sound from itself, shifted by tau samples?
    for (let tau = 1; tau <= largestTau + 1; tau++) {
      let sum = 0;
      for (let i = 0; i < half; i++) {
        const delta = samples[i] - samples[i + tau];
        sum += delta * delta;
      }
      difference[tau] = sum;
    }

    // Step 2: normalise, so the values are comparable (the "cumulative mean normalised difference").
    difference[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau <= largestTau + 1; tau++) {
      runningSum += difference[tau];
      difference[tau] = (difference[tau] * tau) / (runningSum || 1);
    }

    // Step 3: the first tau under the threshold, then walk down to the bottom of that dip.
    let bestTau = -1;
    for (let tau = Math.max(2, smallestTau); tau < largestTau; tau++) {
      if (difference[tau] < threshold) {
        while (tau + 1 < largestTau && difference[tau + 1] < difference[tau]) {
          tau++;
        }
        bestTau = tau;
        break;
      }
    }
    if (bestTau < 0) return -1;

    // Step 4: fine-tune between samples by fitting a curve through the three values around the dip.
    const before = difference[bestTau - 1];
    const here = difference[bestTau];
    const after = difference[bestTau + 1];
    let shift = (before - after) / (2 * (before - 2 * here + after) || 1);
    if (!Number.isFinite(shift)) shift = 0;

    return sampleRate / (bestTau + shift);
  }

  function tunerDemo(box) {
    const noteText = box.querySelector('.note');
    const centsText = box.querySelector('.cents');
    const holeText = box.querySelector('.hole-text');
    const needle = box.querySelector('.needle i');
    const holes = box.querySelectorAll('.holes i');
    const micButton = box.querySelector('[data-mic]');
    const melodyButton = box.querySelector('[data-melody]');

    let analyser = null;       // reads the sound we are listening to
    let samples = null;        // where the analyser puts the latest sound
    let microphone = null;     // the microphone stream, while it is on
    let melody = null;         // the sample melody, while it is playing
    let isChecking = false;    // true while checkPitch() is running

    // Start listening to a sound source (the microphone or the melody).
    function listenTo(source) {
      analyser = getAudio().createAnalyser();
      analyser.fftSize = 2048;
      samples = new Float32Array(analyser.fftSize);
      source.connect(analyser);
      box.classList.add('on');
      if (!isChecking) {
        isChecking = true;
        requestAnimationFrame(checkPitch);
      }
    }

    function stopListening() {
      if (microphone) {
        microphone.getTracks().forEach((track) => track.stop());
        microphone = null;
      }
      if (melody) {
        melody.stop();
        melody = null;
      }
      analyser = null;
      box.classList.remove('on');
      micButton.setAttribute('aria-pressed', 'false');
      melodyButton.setAttribute('aria-pressed', 'false');
    }

    micButton.addEventListener('click', async () => {
      if (microphone) {           // already on: turn it off
        stopListening();
        return;
      }
      stopListening();
      try {
        // Ask for the microphone, with the browser's voice "improvements" switched off.
        microphone = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        listenTo(getAudio().createMediaStreamSource(microphone));
        micButton.setAttribute('aria-pressed', 'true');
        holeText.textContent = t('Islık çal, mırıldan ya da mızıkanı üfle.', 'Whistle, hum, or play your harmonica.');
      } catch (error) {
        holeText.textContent = t('Mikrofona izin verilmedi. Örnek melodiyi deneyebilirsin.', 'No microphone access. Try the sample melody instead.');
      }
    });

    // Play a short tune out loud, and feed it to the same note finder.
    melodyButton.addEventListener('click', () => {
      if (melody) {               // already playing: stop it
        stopListening();
        return;
      }
      stopListening();

      const audio = getAudio();
      const tone = audio.createOscillator();
      tone.type = 'triangle';
      const volume = audio.createGain();
      volume.gain.value = 0;
      tone.connect(volume);
      volume.connect(audio.destination);

      const TUNE = [60, 62, 64, 67, 67, 71, 72, 74, 76, 72];   // MIDI notes
      const NOTE_LENGTH = 0.55;                               // seconds
      const startTime = audio.currentTime + 0.05;

      TUNE.forEach((midi, index) => {
        const when = startTime + index * NOTE_LENGTH;
        // A few cents out of tune, like a real harmonica reed.
        const centsOff = Math.random() * 16 - 8;
        const frequency = midiToFrequency(midi + centsOff / 100);
        tone.frequency.setValueAtTime(frequency, when);

        volume.gain.setValueAtTime(0, when);
        volume.gain.linearRampToValueAtTime(0.22, when + 0.03);
        volume.gain.setValueAtTime(0.22, when + 0.42);
        volume.gain.linearRampToValueAtTime(0, when + 0.5);
      });

      tone.start(startTime);
      tone.stop(startTime + TUNE.length * NOTE_LENGTH);
      tone.onended = () => {
        if (melody) stopListening();
      };

      melody = tone;
      listenTo(volume);
      melodyButton.setAttribute('aria-pressed', 'true');
    });

    // Runs about 60 times a second while listening.
    function checkPitch() {
      if (!analyser) {           // stopped
        isChecking = false;
        return;
      }
      analyser.getFloatTimeDomainData(samples);

      // How loud is it? (root mean square). Too quiet: don't guess a note.
      let sumOfSquares = 0;
      for (const value of samples) sumOfSquares += value * value;
      const loudness = Math.sqrt(sumOfSquares / samples.length);

      const frequency = loudness > 0.01 ? findPitch(samples, getAudio().sampleRate) : -1;
      if (frequency > 0) showNote(frequency);

      requestAnimationFrame(checkPitch);
    }

    function showNote(frequency) {
      const exactMidi = frequencyToMidi(frequency);
      const midi = Math.round(exactMidi);                    // the nearest note
      const cents = Math.round((exactMidi - midi) * 100);    // how far off it is (-50 to +50)

      const name = NOTE_NAMES[((midi % 12) + 12) % 12];
      const octave = Math.floor(midi / 12) - 1;
      noteText.textContent = `${name}${octave}`;
      centsText.textContent = `${cents > 0 ? '+' : ''}${cents} ${t('sent', 'cents')}`;

      const needlePosition = Math.max(-50, Math.min(50, cents));
      needle.style.transform = `translateX(${needlePosition}%)`;

      // Which hole? Look in the blow notes first, then the draw notes.
      let hole = BLOW_NOTES.indexOf(midi);
      let isBlow = true;
      if (hole < 0) {
        hole = DRAW_NOTES.indexOf(midi);
        isBlow = false;
      }

      holes.forEach((holeBox, index) => {
        holeBox.classList.toggle('on', index === hole);
        holeBox.classList.toggle('draw', index === hole && !isBlow);
      });

      if (hole < 0) {
        holeText.textContent = t('Bu nota C mızıkada yok.', "That note isn't on a C harmonica.");
      } else {
        const action = isBlow ? t('üfle', 'blow') : t('çek', 'draw');
        holeText.textContent = `${t('Delik', 'Hole')} ${hole + 1} · ${action}`;
      }
    }

    return stopListening;
  }

  /* ==========================================================================
     3. Ghosted: a message comes in, a polite way out is typed back
     ========================================================================== */
  function ghostedDemo(box) {
    const conversation = box.querySelector('.thread');
    const messageButtons = box.querySelectorAll('[data-msg]');
    let typingTimer = null;

    function addBubble(className, text) {
      const bubble = document.createElement('p');
      bubble.className = className;
      bubble.textContent = text;
      conversation.appendChild(bubble);
      return bubble;
    }

    messageButtons.forEach((button) => {
      button.addEventListener('click', () => {
        clearInterval(typingTimer);
        messageButtons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));

        // Start a fresh conversation: their message, then "…" while "typing".
        conversation.innerHTML = '';
        addBubble('in', button.dataset.msg);
        const typingDots = addBubble('out dots', '');
        typingDots.innerHTML = '<i></i><i></i><i></i>';

        const reply = button.dataset.reply;
        const waitMs = prefersLessMotion ? 0 : 900;

        setTimeout(() => {
          typingDots.remove();
          const answer = addBubble('out', '');

          // "Reduce motion" setting: show the whole reply at once.
          if (prefersLessMotion) {
            answer.textContent = reply;
            return;
          }

          // Otherwise type it one letter at a time.
          let letters = 0;
          typingTimer = setInterval(() => {
            letters++;
            answer.textContent = reply.slice(0, letters);
            if (letters >= reply.length) clearInterval(typingTimer);
          }, 22);
        }, waitMs);
      });
    });
  }

  /* ==========================================================================
     4. SubSafe: add up subscriptions; nothing leaves the device
     ========================================================================== */
  function subsafeDemo(box) {
    const totalText = box.querySelector('.total b');
    const sentText = box.querySelector('.sent b');
    const buttons = box.querySelectorAll('[data-price]');
    const euros = new Intl.NumberFormat(t('tr-TR', 'en-GB'), { style: 'currency', currency: 'EUR' });

    function updateTotal() {
      let total = 0;
      buttons.forEach((button) => {
        const isChosen = button.getAttribute('aria-pressed') === 'true';
        if (isChosen) total += Number(button.dataset.price);
      });
      totalText.textContent = euros.format(total);
      sentText.textContent = '0';   // the whole point: no data is ever sent
    }

    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const wasChosen = button.getAttribute('aria-pressed') === 'true';
        button.setAttribute('aria-pressed', String(!wasChosen));
        updateTotal();
      });
    });

    updateTotal();
  }

  /* ==========================================================================
     Start the demos that are on the page
     ========================================================================== */
  function startDemos() {
    const stopFunctions = [];

    const noiseBox = document.querySelector('[data-demo="noise"]');
    if (noiseBox) stopFunctions.push(whiteNoiseDemo(noiseBox));

    const tunerBox = document.querySelector('[data-demo="tuner"]');
    if (tunerBox) stopFunctions.push(tunerDemo(tunerBox));

    const ghostedBox = document.querySelector('[data-demo="ghosted"]');
    if (ghostedBox) ghostedDemo(ghostedBox);

    const subsafeBox = document.querySelector('[data-demo="subsafe"]');
    if (subsafeBox) subsafeDemo(subsafeBox);

    // Switching tabs or leaving the page stops the sound and the microphone.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopFunctions.forEach((stop) => stop());
    });
  }

  startDemos();
})();
