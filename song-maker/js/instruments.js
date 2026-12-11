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

  const lp = (f, q) => () => [new Tone.Filter(f, 'lowpass', -12).set({ Q: q || 1 })];
  const chorus = (rate, depth) => () => [new Tone.Chorus(rate || 2, 2.5, depth || 0.5).start()];
  const vibrato = (rate, depth) => () => [new Tone.Vibrato(rate || 5, depth || 0.1)];
  const tremolo = (rate, depth) => () => [new Tone.Tremolo(rate || 5, depth || 0.4).start()];

  SM.INSTRUMENTS = [
    // ---- Keys ----
    { id: 'piano', name: 'Soft Piano', family: 'Keys', color: '#e94f64',
      make: poly(Tone.Synth, { oscillator: { partials: [1, 0.45, 0.25, 0.12, 0.08, 0.04] },
        envelope: { attack: 0.004, decay: 1.2, sustain: 0.15, release: 1.2 } }, -8) },
    { id: 'epiano', name: 'Electric Piano', family: 'Keys', color: '#f07a3e',
      make: poly(Tone.FMSynth, { harmonicity: 3, modulationIndex: 8,
        envelope: { attack: 0.005, decay: 1.4, sustain: 0.2, release: 1 },
        modulationEnvelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.2 } }, -10, tremolo(4, 0.3)) },
    { id: 'organ', name: 'Organ', family: 'Keys', color: '#c0832b',
      make: poly(Tone.Synth, { oscillator: { partials: [1, 1, 0.6, 0.5, 0, 0.3, 0, 0.25] },
        envelope: { attack: 0.01, decay: 0.05, sustain: 0.9, release: 0.08 } }, -16, chorus(1.5, 0.3)) },
    { id: 'harpsichord', name: 'Harpsichord', family: 'Keys', color: '#a8643a',
      make: poly(Tone.Synth, { oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.001, decay: 0.6, sustain: 0, release: 0.3 } }, -16, lp(3800)) },

    // ---- Mallets & bells ----
    { id: 'marimba', name: 'Marimba', family: 'Mallets & Bells', color: '#d9a400',
      make: poly(Tone.FMSynth, { harmonicity: 4, modulationIndex: 2,
        oscillator: { type: 'sine' }, modulation: { type: 'sine' },
        envelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.4 },
        modulationEnvelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.05 } }, -6) },
    { id: 'vibes', name: 'Vibraphone', family: 'Mallets & Bells', color: '#b9b100',
      make: poly(Tone.FMSynth, { harmonicity: 4, modulationIndex: 1.2,
        envelope: { attack: 0.002, decay: 2.2, sustain: 0, release: 2 },
        modulationEnvelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.2 } }, -8, tremolo(5.5, 0.45)) },
    { id: 'glock', name: 'Glockenspiel', family: 'Mallets & Bells', color: '#8fbf00',
      make: poly(Tone.FMSynth, { harmonicity: 8, modulationIndex: 3,
        envelope: { attack: 0.001, decay: 1.4, sustain: 0, release: 1.4 },
        modulationEnvelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.1 } }, -12) },
    { id: 'kalimba', name: 'Kalimba', family: 'Mallets & Bells', color: '#5dbb3a',
      make: poly(Tone.FMSynth, { harmonicity: 5.07, modulationIndex: 4,
        envelope: { attack: 0.001, decay: 0.9, sustain: 0, release: 0.8 },
        modulationEnvelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.04 } }, -8) },
    { id: 'musicbox', name: 'Music Box', family: 'Mallets & Bells', color: '#2fae6f',
      make: poly(Tone.FMSynth, { harmonicity: 6.5, modulationIndex: 1.5,
        envelope: { attack: 0.001, decay: 1.6, sustain: 0, release: 1.6 },
        modulationEnvelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 0.3 } }, -12) },
    { id: 'bells', name: 'Tubular Bells', family: 'Mallets & Bells', color: '#18a39a',
      make: poly(Tone.FMSynth, { harmonicity: 3.5, modulationIndex: 12,
        envelope: { attack: 0.001, decay: 3, sustain: 0, release: 3 },
        modulationEnvelope: { attack: 0.001, decay: 1.5, sustain: 0, release: 1.5 } }, -16) },
    { id: 'steeldrum', name: 'Steel Drum', family: 'Mallets & Bells', color: '#1a95c7',
      make: poly(Tone.FMSynth, { harmonicity: 2.5, modulationIndex: 3,
        envelope: { attack: 0.002, decay: 0.7, sustain: 0, release: 0.5 },
        modulationEnvelope: { attack: 0.002, decay: 0.2, sustain: 0.1, release: 0.3 } }, -9) },

    // ---- Strings ----
    { id: 'guitar', name: 'Nylon Guitar', family: 'Strings', color: '#2f7fd8',
      make: plucked({ attackNoise: 1, dampening: 3500, resonance: 0.96, release: 1 }, 0) },
    { id: 'steelguitar', name: 'Steel Guitar', family: 'Strings', color: '#3d68e0',
      make: plucked({ attackNoise: 2, dampening: 6500, resonance: 0.985, release: 1 }, -2) },
    { id: 'harp', name: 'Harp', family: 'Strings', color: '#5a5ae6',
      make: poly(Tone.Synth, { oscillator: { partials: [1, 0.3, 0.12, 0.05] },
        envelope: { attack: 0.003, decay: 2, sustain: 0, release: 2 } }, -6) },
    { id: 'pizz', name: 'Pizzicato', family: 'Strings', color: '#7550e0',
      make: poly(Tone.Synth, { oscillator: { type: 'fattriangle', count: 3, spread: 15 },
        envelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.2 } }, -8) },
    { id: 'strings', name: 'String Section', family: 'Strings', color: '#8f45d6',
      make: poly(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 25 },
        envelope: { attack: 0.18, decay: 0.2, sustain: 0.8, release: 0.6 } }, -20, lp(2200)) },
    { id: 'banjo', name: 'Banjo', family: 'Strings', color: '#a43fc8',
      make: plucked({ attackNoise: 3, dampening: 8000, resonance: 0.9, release: 0.5 }, -2) },

    // ---- Winds & voices ----
    { id: 'flute', name: 'Flute', family: 'Winds & Voices', color: '#c23fb6',
      make: poly(Tone.Synth, { oscillator: { partials: [1, 0.15, 0.05] },
        envelope: { attack: 0.06, decay: 0.1, sustain: 0.8, release: 0.25 } }, -8, vibrato(5, 0.06)) },
    { id: 'clarinet', name: 'Clarinet', family: 'Winds & Voices', color: '#d0469a',
      make: poly(Tone.Synth, { oscillator: { partials: [1, 0, 0.5, 0, 0.3, 0, 0.15, 0, 0.08] },
        envelope: { attack: 0.04, decay: 0.1, sustain: 0.8, release: 0.2 } }, -10) },
    { id: 'brass', name: 'Brass', family: 'Winds & Voices', color: '#dc4f7c',
      make: poly(Tone.MonoSynth, { oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.04, decay: 0.2, sustain: 0.7, release: 0.2 },
        filter: { Q: 1, type: 'lowpass', rolloff: -24 },
        filterEnvelope: { attack: 0.05, decay: 0.25, sustain: 0.5, release: 0.3, baseFrequency: 300, octaves: 3.5 } }, -14) },
    { id: 'choir', name: 'Choir "Aah"', family: 'Winds & Voices', color: '#b24a5a',
      make: poly(Tone.Synth, { oscillator: { type: 'fattriangle', count: 4, spread: 30 },
        envelope: { attack: 0.25, decay: 0.2, sustain: 0.8, release: 0.8 } }, -12,
        () => [new Tone.Filter(1100, 'bandpass').set({ Q: 0.7 }), new Tone.Chorus(1, 3, 0.6).start()]) },

    // ---- Synths ----
    { id: 'chip', name: 'Chiptune', family: 'Synths', color: '#4a4a6a',
      make: poly(Tone.Synth, { oscillator: { type: 'square' },
        envelope: { attack: 0.001, decay: 0.1, sustain: 0.5, release: 0.05 } }, -20) },
    { id: 'sawlead', name: 'Saw Lead', family: 'Synths', color: '#5d5d85',
      make: poly(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 2, spread: 12 },
        envelope: { attack: 0.005, decay: 0.15, sustain: 0.6, release: 0.15 } }, -18, lp(3500, 2)) },
    { id: 'pad', name: 'Warm Pad', family: 'Synths', color: '#6f74a8',
      make: poly(Tone.Synth, { oscillator: { type: 'fatsine', count: 4, spread: 40 },
        envelope: { attack: 0.4, decay: 0.3, sustain: 0.9, release: 1.5 } }, -14, chorus(0.7, 0.7)) },
    { id: 'synthpluck', name: 'Synth Pluck', family: 'Synths', color: '#7e8bc4',
      make: poly(Tone.MonoSynth, { oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.3 },
        filterEnvelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.2, baseFrequency: 400, octaves: 4 } }, -12) },
    { id: 'bass', name: 'Synth Bass', family: 'Synths', color: '#3b3f63',
      make: poly(Tone.MonoSynth, { oscillator: { type: 'square' },
        envelope: { attack: 0.005, decay: 0.3, sustain: 0.4, release: 0.15 },
        filterEnvelope: { attack: 0.002, decay: 0.2, sustain: 0.2, release: 0.2, baseFrequency: 120, octaves: 3 } }, -10) },
    { id: 'subbass', name: 'Sub Bass', family: 'Synths', color: '#2b2d48',
      make: poly(Tone.Synth, { oscillator: { type: 'sine' },
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.8, release: 0.2 } }, -4) },
    { id: 'wobble', name: 'Wobble', family: 'Synths', color: '#565aa0',
      make: poly(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 2, spread: 20 },
        envelope: { attack: 0.01, decay: 0.1, sustain: 0.9, release: 0.2 } }, -14,
        () => [new Tone.AutoFilter('8n', 200, 3).start()]) },
  ];

  SM.INSTRUMENT_BY_ID = {};
  SM.INSTRUMENTS.forEach((i) => { SM.INSTRUMENT_BY_ID[i.id] = i; });
})();
