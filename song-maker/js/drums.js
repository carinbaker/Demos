// Percussion rows. Song Maker has two drum rows; this has nineteen.
// All synthesized with Tone.js (no sample files).
window.SM = window.SM || {};

(function () {
  function noise(type, filterFreq, filterType, decay, volume) {
    return function (out) {
      const f = new Tone.Filter(filterFreq, filterType);
      const n = new Tone.NoiseSynth({ noise: { type }, envelope: { attack: 0.001, decay, sustain: 0 } });
      n.volume.value = volume;
      n.chain(f, out);
      return { play(time) { n.triggerAttackRelease(decay, time); } };
    };
  }
  function membrane(note, decay, octaves, volume) {
    return function (out) {
      const m = new Tone.MembraneSynth({ pitchDecay: 0.05, octaves,
        envelope: { attack: 0.001, decay, sustain: 0, release: 0.1 } });
      m.volume.value = volume;
      m.connect(out);
      return { play(time) { m.triggerAttackRelease(note, decay, time); } };
    };
  }

  function metal(freq, decay, harmonicity, modIndex, resonance, volume) {
    return function (out) {
      const m = new Tone.MetalSynth({ envelope: { attack: 0.001, decay, release: 0.05 },
        harmonicity, modulationIndex: modIndex, resonance, octaves: 1.5 });
      m.frequency.value = freq;
      m.volume.value = volume;
      m.connect(out);
      return { play(time) { m.triggerAttackRelease(freq, decay, time); } };
    };
  }
  function tone(type, note, decay, volume, filter) {
    return function (out) {
      const s = new Tone.Synth({ oscillator: { type }, envelope: { attack: 0.001, decay, sustain: 0, release: 0.02 } });
      s.volume.value = volume;
      if (filter) { const f = new Tone.Filter(filter[0], filter[1]); s.chain(f, out); } else s.connect(out);
      return { play(time) { s.triggerAttackRelease(note, decay, time); } };
    };
  }
  function both(a, b) {
    return function (out) { const x = a(out), y = b(out); return { play(t) { x.play(t); y.play(t); } }; };
  }

  // Listed top to bottom as shown in the grid.
  SM.DRUMS = [
    { id: 'crash', name: 'Crash', group: 'Cymbals', make: metal(300, 1.4, 5.1, 32, 4000, -22) },
    { id: 'ride', name: 'Ride', group: 'Cymbals', make: metal(450, 0.6, 3.1, 16, 6000, -24) },
    { id: 'triangle', name: 'Triangle', group: 'Hand percussion', make: tone('sine', 'E7', 0.8, -14) },
    { id: 'tambourine', name: 'Tambourine', group: 'Hand percussion',
      make: both(metal(700, 0.18, 8, 20, 7000, -26), noise('white', 9000, 'highpass', 0.15, -20)) },
    { id: 'claves', name: 'Claves', group: 'Hand percussion', make: tone('sine', 'D#6', 0.06, -6, [2500, 'bandpass']) },
    { id: 'snap', name: 'Finger Snap', group: 'Hand percussion', make: noise('white', 3000, 'bandpass', 0.04, 0) },
    { id: 'cowbell', name: 'Cowbell', make(out) {
        const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square' },
          envelope: { attack: 0.001, decay: 0.25, sustain: 0, release: 0.05 } });
        const f = new Tone.Filter(2500, 'bandpass'); s.volume.value = -20; s.chain(f, out);
        return { play(time) { s.triggerAttackRelease([540, 800], 0.25, time); } };
      } },
    { id: 'shaker', name: 'Shaker', make: noise('white', 6000, 'highpass', 0.07, -16) },
    { id: 'openhat', name: 'Open Hat', make: noise('white', 8000, 'highpass', 0.35, -16) },
    { id: 'hat', name: 'Closed Hat', make: noise('white', 8000, 'highpass', 0.05, -12) },
    { id: 'clap', name: 'Clap', make: noise('pink', 1500, 'bandpass', 0.15, -4) },
    { id: 'snare', name: 'Snare', make(out) {
        const body = membrane('G3', 0.1, 2, -10)(out);
        const rattle = noise('white', 1800, 'highpass', 0.18, -8)(out);
        return { play(time) { body.play(time); rattle.play(time); } };
      } },
    { id: 'rim', name: 'Wood Block', make: membrane('C6', 0.05, 1, -10) },
    { id: 'bongo', name: 'Bongo', make: membrane('E4', 0.12, 1.5, -10) },
    { id: 'conga', name: 'Conga', make: membrane('A3', 0.25, 1.5, -8) },
    { id: 'tomhi', name: 'High Tom', make: membrane('A2', 0.35, 3, -8) },
    { id: 'tomlo', name: 'Low Tom', make: membrane('D2', 0.45, 3, -8) },
    { id: 'kick808', name: '808 Boom', make: membrane('A0', 1.2, 4, -4) },
    { id: 'kick', name: 'Kick', make: membrane('C1', 0.45, 6, -2) },
  ];
})();
