// The melody instruments. Every sound here is synthesized live with Tone.js,
// so the app needs no sample files and works offline.
//
// To add a new instrument, add an entry to SM.INSTRUMENTS with:
//   id, name, family, color, and make(out) which returns an object with
//   play(notes, duration, time).  `out` is the shared effects bus.
window.SM = window.SM || {};

(function () {
  // Helper: a polyphonic voice built from one of Tone's mono synths.
  function poly(Voice, options, volume, chain) {
    return function (out) {
      const synth = new Tone.PolySynth(Voice, options);
      synth.maxPolyphony = 24;
      synth.volume.value = volume || 0;
      const nodes = chain ? chain() : [];
      synth.chain(...nodes, out);
      return {
        play(notes, dur, time) { synth.triggerAttackRelease(notes, dur, time); },
        dispose() { synth.dispose(); nodes.forEach((n) => n.dispose()); },
      };
    };
  }

  // Helper: PluckSynth is not polyphonic, so keep a small round-robin pool.
  function plucked(options, volume, chain) {
    return function (out) {
      const nodes = chain ? chain() : [];
      const vol = new Tone.Volume(volume || 0);
      vol.chain(...nodes, out);
      const pool = [];
      for (let i = 0; i < 10; i++) pool.push(new Tone.PluckSynth(options).connect(vol));
      let next = 0;
      return {
        play(notes, dur, time) {
          notes.forEach((n) => {
            pool[next].triggerAttack(n, time);
            next = (next + 1) % pool.length;
          });
        },
        dispose() { pool.forEach((p) => p.dispose()); vol.dispose(); nodes.forEach((n) => n.dispose()); },
      };
    };
  }

  // Helper: a recorded instrument (Tone.Sampler) that loads its samples the
  // first time it's needed. Until they arrive, or if they can't load (for
  // example when index.html is opened straight from disk), a synth stands in.
  //   ring: let notes ring for at least this many seconds (pianos, guitars...)
  function sampled(folder, opts, fallback) {
    opts = opts || {};
    const make = function (out) {
      const stand_in = fallback(out);
      const urls = (SM.SAMPLES && SM.SAMPLES.instruments[folder]) || {};
      let ready = false;
      const sampler = new Tone.Sampler({
        urls, baseUrl: 'samples/' + folder + '/', release: opts.release || 0.8,
        onload: () => { ready = true; SM.setLoadState && SM.setLoadState(folder, 'ready'); },
        onerror: () => { SM.setLoadState && SM.setLoadState(folder, 'failed'); },
      });
      sampler.volume.value = opts.volume || 0;
      sampler.connect(out);
      SM.setLoadState && SM.setLoadState(folder, 'loading');
      return {
        // exact: play exactly `dur` (used for short "bouncy" staccato notes).
        play(notes, dur, time, exact) {
          if (!ready) return stand_in.play(notes, dur, time);
          sampler.triggerAttackRelease(notes, exact ? dur : Math.max(dur, opts.ring || 0), time);
        },
      };
    };
    make.folder = folder;
    return make;
  }

  const lp = (f, q) => () => [new Tone.Filter(f, 'lowpass', -12).set({ Q: q || 1 })];
  const chorus = (rate, depth) => () => [new Tone.Chorus(rate || 2, 2.5, depth || 0.5).start()];
  const vibrato = (rate, depth) => () => [new Tone.Vibrato(rate || 5, depth || 0.1)];
  const tremolo = (rate, depth) => () => [new Tone.Tremolo(rate || 5, depth || 0.4).start()];

  // Recipes reused as stand-ins while recordings load.
  const softPiano = poly(Tone.Synth, { oscillator: { partials: [1, 0.45, 0.25, 0.12, 0.08, 0.04] },
    envelope: { attack: 0.004, decay: 1.2, sustain: 0.15, release: 1.2 } }, -8);
  const organSynth = poly(Tone.Synth, { oscillator: { partials: [1, 1, 0.6, 0.5, 0, 0.3, 0, 0.25] },
    envelope: { attack: 0.01, decay: 0.05, sustain: 0.9, release: 0.08 } }, -16, chorus(1.5, 0.3));
  const nylon = plucked({ attackNoise: 1, dampening: 3500, resonance: 0.96, release: 1 }, 0);
  const steel = plucked({ attackNoise: 2, dampening: 6500, resonance: 0.985, release: 1 }, -2);
  const harpSynth = poly(Tone.Synth, { oscillator: { partials: [1, 0.3, 0.12, 0.05] },
    envelope: { attack: 0.003, decay: 2, sustain: 0, release: 2 } }, -6);
  const bowed = poly(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 25 },
    envelope: { attack: 0.12, decay: 0.2, sustain: 0.8, release: 0.4 } }, -20, lp(2200));
  const fluteSynth = poly(Tone.Synth, { oscillator: { partials: [1, 0.15, 0.05] },
    envelope: { attack: 0.06, decay: 0.1, sustain: 0.8, release: 0.25 } }, -8, vibrato(5, 0.06));
  const reedSynth = poly(Tone.Synth, { oscillator: { partials: [1, 0, 0.5, 0, 0.3, 0, 0.15, 0, 0.08] },
    envelope: { attack: 0.04, decay: 0.1, sustain: 0.8, release: 0.2 } }, -10);
  const brassSynth = poly(Tone.MonoSynth, { oscillator: { type: 'sawtooth' },
    envelope: { attack: 0.04, decay: 0.2, sustain: 0.7, release: 0.2 },
    filter: { Q: 1, type: 'lowpass', rolloff: -24 },
    filterEnvelope: { attack: 0.05, decay: 0.25, sustain: 0.5, release: 0.3, baseFrequency: 300, octaves: 3.5 } }, -14);
  const bassSynth = poly(Tone.MonoSynth, { oscillator: { type: 'square' },
    envelope: { attack: 0.005, decay: 0.3, sustain: 0.4, release: 0.15 },
    filterEnvelope: { attack: 0.002, decay: 0.2, sustain: 0.2, release: 0.2, baseFrequency: 120, octaves: 3 } }, -10);
  const marimbaSynth = poly(Tone.FMSynth, { harmonicity: 4, modulationIndex: 2,
    oscillator: { type: 'sine' }, modulation: { type: 'sine' },
    envelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.4 },
    modulationEnvelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.05 } }, -6);

  // "rec: true" marks instruments that use real recordings.
  SM.INSTRUMENTS = [
    // ---- Keys ----
    { id: 'piano', icon: '🎹', name: 'Grand Piano', family: 'Keys', color: '#e94f64', rec: true,
      make: sampled('piano', { ring: 1.5, release: 1, volume: -2 }, softPiano) },
    { id: 'epiano', icon: '🎹', name: 'Electric Piano', family: 'Keys', color: '#f07a3e',
      make: poly(Tone.FMSynth, { harmonicity: 3, modulationIndex: 8,
        envelope: { attack: 0.005, decay: 1.4, sustain: 0.2, release: 1 },
        modulationEnvelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.2 } }, -10, tremolo(4, 0.3)) },
    { id: 'organ', icon: 'svg:organ', name: 'Organ', family: 'Keys', color: '#c0832b', rec: true,
      make: sampled('organ', { release: 0.15, volume: -6 }, organSynth) },
    { id: 'harmonium', icon: '🪗', name: 'Harmonium', family: 'Keys', color: '#b86f2a', rec: true,
      make: sampled('harmonium', { release: 0.2, volume: -6 }, organSynth) },
    { id: 'harpsichord', icon: '🎹', name: 'Harpsichord', family: 'Keys', color: '#a8643a',
      make: poly(Tone.Synth, { oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.001, decay: 0.6, sustain: 0, release: 0.3 } }, -16, lp(3800)) },

    // ---- Mallets & bells ----
    { id: 'xylophone', icon: 'svg:xylophone', name: 'Xylophone', family: 'Mallets & Bells', color: '#e0b000', rec: true,
      make: sampled('xylophone', { ring: 1, release: 0.5, volume: -4 }, marimbaSynth) },
    { id: 'marimba', icon: 'svg:xylophone', name: 'Marimba', family: 'Mallets & Bells', color: '#d9a400', make: marimbaSynth },
    { id: 'vibes', icon: 'svg:xylophone', name: 'Vibraphone', family: 'Mallets & Bells', color: '#b9b100',
      make: poly(Tone.FMSynth, { harmonicity: 4, modulationIndex: 1.2,
        envelope: { attack: 0.002, decay: 2.2, sustain: 0, release: 2 },
        modulationEnvelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.2 } }, -8, tremolo(5.5, 0.45)) },
    { id: 'glock', icon: 'svg:xylophone', name: 'Glockenspiel', family: 'Mallets & Bells', color: '#8fbf00',
      make: poly(Tone.FMSynth, { harmonicity: 8, modulationIndex: 3,
        envelope: { attack: 0.001, decay: 1.4, sustain: 0, release: 1.4 },
        modulationEnvelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.1 } }, -12) },
    { id: 'kalimba', icon: 'svg:kalimba', name: 'Kalimba', family: 'Mallets & Bells', color: '#5dbb3a',
      make: poly(Tone.FMSynth, { harmonicity: 5.07, modulationIndex: 4,
        envelope: { attack: 0.001, decay: 0.9, sustain: 0, release: 0.8 },
        modulationEnvelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.04 } }, -8) },
    { id: 'musicbox', icon: '🎶', name: 'Music Box', family: 'Mallets & Bells', color: '#2fae6f',
      make: poly(Tone.FMSynth, { harmonicity: 6.5, modulationIndex: 1.5,
        envelope: { attack: 0.001, decay: 1.6, sustain: 0, release: 1.6 },
        modulationEnvelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 0.3 } }, -12) },
    { id: 'bells', icon: '🔔', name: 'Tubular Bells', family: 'Mallets & Bells', color: '#18a39a',
      make: poly(Tone.FMSynth, { harmonicity: 3.5, modulationIndex: 12,
        envelope: { attack: 0.001, decay: 3, sustain: 0, release: 3 },
        modulationEnvelope: { attack: 0.001, decay: 1.5, sustain: 0, release: 1.5 } }, -16) },
    { id: 'steeldrum', icon: 'svg:steelpan', name: 'Steel Drum', family: 'Mallets & Bells', color: '#1a95c7',
      make: poly(Tone.FMSynth, { harmonicity: 2.5, modulationIndex: 3,
        envelope: { attack: 0.002, decay: 0.7, sustain: 0, release: 0.5 },
        modulationEnvelope: { attack: 0.002, decay: 0.2, sustain: 0.1, release: 0.3 } }, -9) },

    // ---- Guitars & bass ----
    { id: 'steelguitar', icon: '🎸', name: 'Acoustic Guitar', family: 'Guitars & Bass', color: '#2f7fd8', rec: true,
      make: sampled('guitar-acoustic', { ring: 1.5, release: 1 }, steel) },
    { id: 'guitar', icon: '🎸', name: 'Nylon Guitar', family: 'Guitars & Bass', color: '#3d68e0', rec: true,
      make: sampled('guitar-nylon', { ring: 1.5, release: 1 }, nylon) },
    { id: 'eguitar', icon: '🎸', name: 'Electric Guitar', family: 'Guitars & Bass', color: '#4a55d8', rec: true,
      make: sampled('guitar-electric', { ring: 1.2, release: 0.8 }, steel) },
    { id: 'banjo', icon: '🪕', name: 'Banjo', family: 'Guitars & Bass', color: '#5a5ae6',
      make: plucked({ attackNoise: 3, dampening: 8000, resonance: 0.9, release: 0.5 }, -2) },
    { id: 'ebass', icon: '🎸', name: 'Electric Bass', family: 'Guitars & Bass', color: '#3a4a9a', rec: true,
      make: sampled('bass-electric', { ring: 0.8, release: 0.5 }, bassSynth) },
    { id: 'doublebass', icon: '🎻', name: 'Double Bass', family: 'Guitars & Bass', color: '#33407c', rec: true,
      make: sampled('contrabass', { release: 0.4 }, bowed) },

    // ---- Strings ----
    { id: 'violin', icon: '🎻', name: 'Violin', family: 'Strings', color: '#7550e0', rec: true,
      make: sampled('violin', { release: 0.4, volume: -2 }, bowed) },
    { id: 'cello', icon: '🎻', name: 'Cello', family: 'Strings', color: '#8448d8', rec: true,
      make: sampled('cello', { release: 0.4 }, bowed) },
    { id: 'harp', icon: 'svg:harp', name: 'Harp', family: 'Strings', color: '#9a44d0', rec: true,
      make: sampled('harp', { ring: 2, release: 1.5 }, harpSynth) },
    { id: 'pizz', icon: '🎻', name: 'Pizzicato', family: 'Strings', color: '#a43fc8',
      make: poly(Tone.Synth, { oscillator: { type: 'fattriangle', count: 3, spread: 15 },
        envelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.2 } }, -8) },
    { id: 'strings', icon: '🎻', name: 'String Pad', family: 'Strings', color: '#b03fb8',
      make: poly(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 25 },
        envelope: { attack: 0.18, decay: 0.2, sustain: 0.8, release: 0.6 } }, -20, lp(2200)) },

    // ---- Woodwinds ----
    { id: 'flute', icon: 'svg:flute', name: 'Flute', family: 'Woodwinds', color: '#c23fb6', rec: true,
      make: sampled('flute', { release: 0.3 }, fluteSynth) },
    { id: 'clarinet', icon: 'svg:clarinet', name: 'Clarinet', family: 'Woodwinds', color: '#d0469a', rec: true,
      make: sampled('clarinet', { release: 0.3 }, reedSynth) },
    { id: 'sax', icon: '🎷', name: 'Saxophone', family: 'Woodwinds', color: '#d84a88', rec: true,
      make: sampled('saxophone', { release: 0.3 }, reedSynth) },
    { id: 'bassoon', icon: 'svg:bassoon', name: 'Bassoon', family: 'Woodwinds', color: '#c24470', rec: true,
      make: sampled('bassoon', { release: 0.3 }, reedSynth) },

    // ---- Brass ----
    { id: 'trumpet', icon: '🎺', name: 'Trumpet', family: 'Brass', color: '#e0703a', rec: true,
      make: sampled('trumpet', { release: 0.3, volume: -2 }, brassSynth) },
    { id: 'trombone', icon: 'svg:trombone', name: 'Trombone', family: 'Brass', color: '#d0603a', rec: true,
      make: sampled('trombone', { release: 0.3 }, brassSynth) },
    { id: 'horn', icon: 'svg:horn', name: 'French Horn', family: 'Brass', color: '#b8563a', rec: true,
      make: sampled('french-horn', { release: 0.4 }, brassSynth) },
    { id: 'tuba', icon: 'svg:tuba', name: 'Tuba', family: 'Brass', color: '#9c4a34', rec: true,
      make: sampled('tuba', { release: 0.3 }, brassSynth) },
    { id: 'brass', icon: '🎺', name: 'Synth Brass', family: 'Brass', color: '#dc4f7c', make: brassSynth },

    // ---- Synths & pads ----
    { id: 'choir', icon: '🎤', name: 'Choir "Aah"', family: 'Synths & Pads', color: '#b24a5a',
      make: poly(Tone.Synth, { oscillator: { type: 'fattriangle', count: 4, spread: 30 },
        envelope: { attack: 0.25, decay: 0.2, sustain: 0.8, release: 0.8 } }, -12,
        () => [new Tone.Filter(1100, 'bandpass').set({ Q: 0.7 }), new Tone.Chorus(1, 3, 0.6).start()]) },
    { id: 'pad', icon: 'svg:synth', name: 'Warm Pad', family: 'Synths & Pads', color: '#6f74a8',
      make: poly(Tone.Synth, { oscillator: { type: 'fatsine', count: 4, spread: 40 },
        envelope: { attack: 0.4, decay: 0.3, sustain: 0.9, release: 1.5 } }, -14, chorus(0.7, 0.7)) },
    { id: 'chip', icon: '🕹️', name: 'Chiptune', family: 'Synths & Pads', color: '#4a4a6a',
      make: poly(Tone.Synth, { oscillator: { type: 'square' },
        envelope: { attack: 0.001, decay: 0.1, sustain: 0.5, release: 0.05 } }, -20) },
    { id: 'sawlead', icon: 'svg:synth', name: 'Saw Lead', family: 'Synths & Pads', color: '#5d5d85',
      make: poly(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 2, spread: 12 },
        envelope: { attack: 0.005, decay: 0.15, sustain: 0.6, release: 0.15 } }, -18, lp(3500, 2)) },
    { id: 'synthpluck', icon: 'svg:synth', name: 'Synth Pluck', family: 'Synths & Pads', color: '#7e8bc4',
      make: poly(Tone.MonoSynth, { oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.3 },
        filterEnvelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.2, baseFrequency: 400, octaves: 4 } }, -12) },
    { id: 'bass', icon: 'svg:synth', name: 'Synth Bass', family: 'Synths & Pads', color: '#3b3f63', make: bassSynth },
    { id: 'subbass', icon: '🔊', name: 'Sub Bass', family: 'Synths & Pads', color: '#2b2d48',
      make: poly(Tone.Synth, { oscillator: { type: 'sine' },
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.8, release: 0.2 } }, -4) },
    { id: 'wobble', icon: 'svg:synth', name: 'Wobble', family: 'Synths & Pads', color: '#565aa0',
      make: poly(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 2, spread: 20 },
        envelope: { attack: 0.01, decay: 0.1, sustain: 0.9, release: 0.2 } }, -14,
        () => [new Tone.AutoFilter('8n', 200, 3).start()]) },
  ];

  SM.INSTRUMENT_BY_ID = {};
  SM.INSTRUMENTS.forEach((i) => { SM.INSTRUMENT_BY_ID[i.id] = i; });
})();
