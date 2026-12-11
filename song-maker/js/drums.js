// Percussion rows. Song Maker has two drum rows; this has thirty-one.
// Most rows play real recordings (see README "Sound credits"). Each row also
// has a synthesized stand-in that plays until the recording has loaded, or if
// it can't load (for example when index.html is opened straight from disk).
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
  const cowbellSynth = function (out) {
    const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square' },
      envelope: { attack: 0.001, decay: 0.25, sustain: 0, release: 0.05 } });
    const f = new Tone.Filter(2500, 'bandpass'); s.volume.value = -20; s.chain(f, out);
    return { play(time) { s.triggerAttackRelease([540, 800], 0.25, time); } };
  };

  // A recorded hit. `fallback` plays until (or unless) the recording loads.
  function rec(id, volume, fallback) {
    const make = function (out) {
      const stand_in = fallback(out);
      const file = SM.SAMPLES && SM.SAMPLES.drums[id];
      if (!file) return stand_in;
      let ready = false;
      // A small pool so fast repeats don't cut each other off.
      const pool = [];
      const vol = new Tone.Volume(volume || 0).connect(out);
      const buffer = new Tone.ToneAudioBuffer('samples/drums/' + file,
        () => { ready = true; }, () => {});
      for (let i = 0; i < 3; i++) pool.push(new Tone.Player(buffer).connect(vol));
      let next = 0;
      return {
        play(time) {
          if (!ready) return stand_in.play(time);
          try { pool[next].start(time); } catch (e) { /* same-time retrigger */ }
          next = (next + 1) % pool.length;
        },
      };
    };
    return make;
  }

  // Listed top to bottom as shown in the grid.
  SM.DRUMS = [
    { id: 'crash', icon: '💥', name: 'Crash', make: rec('crash', -6, metal(300, 1.4, 5.1, 32, 4000, -22)) },
    { id: 'splash', icon: '💦', name: 'Splash', make: rec('splash', -6, metal(500, 0.8, 5.1, 32, 5000, -24)) },
    { id: 'ride', icon: '🔆', name: 'Ride', make: rec('ride', -6, metal(450, 0.6, 3.1, 16, 6000, -24)) },
    { id: 'openhat', icon: '🎩', name: 'Open Hat', make: rec('openhat', -6, noise('white', 8000, 'highpass', 0.35, -16)) },
    { id: 'pedalhat', icon: '🦶', name: 'Pedal Hat', make: rec('pedalhat', -4, noise('white', 8000, 'highpass', 0.08, -14)) },
    { id: 'hat', icon: '🧢', name: 'Closed Hat', make: rec('hat', -4, noise('white', 8000, 'highpass', 0.05, -12)) },
    { id: 'chime', icon: '🔔', name: 'Chime Bell', make: rec('bell', -8, tone('sine', 'E6', 1.2, -14)) },
    { id: 'triangle', icon: '🔺', name: 'Triangle', make: tone('sine', 'E7', 0.8, -14) },
    { id: 'tambourine', icon: '🎉', name: 'Tambourine',
      make: both(metal(700, 0.18, 8, 20, 7000, -26), noise('white', 9000, 'highpass', 0.15, -20)) },
    { id: 'shaker', icon: '🪇', name: 'Shaker', make: rec('shaker', -4, noise('white', 6000, 'highpass', 0.07, -16)) },
    { id: 'cowbell', icon: '🐮', name: 'Cowbell', make: rec('cowbell', -6, cowbellSynth) },
    { id: 'claves', icon: '🥢', name: 'Claves', make: rec('claves', -6, tone('sine', 'D#6', 0.06, -6, [2500, 'bandpass'])) },
    { id: 'snap', icon: '🫰', name: 'Finger Snap', make: rec('snap', -2, noise('white', 3000, 'bandpass', 0.04, 0)) },
    { id: 'clap', icon: '👏', name: 'Clap', make: rec('clap', -4, noise('pink', 1500, 'bandpass', 0.15, -4)) },
    { id: 'rim', icon: '🎯', name: 'Rim Shot', make: rec('rim', -6, membrane('C6', 0.05, 1, -10)) },
    { id: 'woodblock', icon: '🪵', name: 'Wood Block', make: membrane('C6', 0.05, 1, -10) },
    { id: 'snare', icon: '🥁', name: 'Snare', make: rec('snare', -2, both(membrane('G3', 0.1, 2, -10), noise('white', 1800, 'highpass', 0.18, -8))) },
    { id: 'snaresoft', icon: '🪶', name: 'Soft Snare', make: rec('snaresoft', -2, noise('white', 1800, 'highpass', 0.12, -14)) },
    { id: 'tablate', icon: '🪘', name: 'Tabla Te', make: rec('tablate', -2, membrane('A4', 0.08, 1, -10)) },
    { id: 'tablana', icon: '🪘', name: 'Tabla Na', make: rec('tablana', -2, membrane('E4', 0.2, 1, -10)) },
    { id: 'tablatun', icon: '🪘', name: 'Tabla Tun', make: rec('tablatun', -2, membrane('C4', 0.4, 1, -10)) },
    { id: 'tablaghe', icon: '🪘', name: 'Tabla Ghe', make: rec('tablaghe', -2, membrane('G2', 0.4, 3, -8)) },
    { id: 'bongo', icon: '🪘', name: 'Bongo', make: membrane('E4', 0.12, 1.5, -10) },
    { id: 'conga', icon: '🪘', name: 'High Conga', make: rec('congahi', -4, membrane('A3', 0.25, 1.5, -8)) },
    { id: 'congalo', icon: '🪘', name: 'Low Conga', make: rec('congalo', -4, membrane('E3', 0.3, 1.5, -8)) },
    { id: 'tomhi', icon: '🥁', name: 'High Tom', make: rec('tomhi', -4, membrane('A2', 0.35, 3, -8)) },
    { id: 'tommid', icon: '🥁', name: 'Mid Tom', make: rec('tommid', -4, membrane('F2', 0.4, 3, -8)) },
    { id: 'tomlo', icon: '🥁', name: 'Low Tom', make: rec('tomlo', -4, membrane('D2', 0.45, 3, -8)) },
    { id: 'kick808', icon: '🔊', name: '808 Boom', make: rec('kick808', -2, membrane('A0', 1.2, 4, -4)) },
    { id: 'kick', icon: '🦵', name: 'Kick', make: rec('kick', 0, membrane('C1', 0.45, 6, -2)) },
    { id: 'heavykick', icon: '💪', name: 'Heavy Kick', make: rec('heavykick', 0, membrane('A0', 0.5, 6, 0)) },
  ];
})();
