// Scales, note names and pitch-row helpers.
// Loaded as a classic script (not a module) so the app also works when you
// just double-click index.html, without running a local server.
window.SM = window.SM || {};

SM.NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Each scale is a list of semitone steps above the root, inside one octave.
SM.SCALES = {
  'Major': [0, 2, 4, 5, 7, 9, 11],
  'Natural minor': [0, 2, 3, 5, 7, 8, 10],
  'Harmonic minor': [0, 2, 3, 5, 7, 8, 11],
  'Melodic minor': [0, 2, 3, 5, 7, 9, 11],
  'Major pentatonic': [0, 2, 4, 7, 9],
  'Minor pentatonic': [0, 3, 5, 7, 10],
  'Blues': [0, 3, 5, 6, 7, 10],
  'Dorian': [0, 2, 3, 5, 7, 9, 10],
  'Phrygian': [0, 1, 3, 5, 7, 8, 10],
  'Lydian': [0, 2, 4, 6, 7, 9, 11],
  'Mixolydian': [0, 2, 4, 5, 7, 9, 10],
  'Locrian': [0, 1, 3, 5, 6, 8, 10],
  'Whole tone': [0, 2, 4, 6, 8, 10],
  'Japanese (In)': [0, 1, 5, 7, 8],
  'Hirajoshi': [0, 2, 3, 7, 8],
  'Hungarian minor': [0, 2, 3, 6, 7, 8, 11],
  'Double harmonic': [0, 1, 4, 5, 7, 8, 11],
  'Chromatic (all 12)': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

SM.midiToName = function (midi) {
  return SM.NOTE_NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
};

// Build the list of MIDI notes shown as rows, lowest first.
// Like Song Maker, the root of the octave above the range is added on top.
SM.buildPitchRows = function (scaleName, rootIndex, startOctave, octaves) {
  const steps = SM.SCALES[scaleName] || SM.SCALES['Major'];
  const base = (startOctave + 1) * 12 + rootIndex; // MIDI of the lowest root
  const rows = [];
  for (let o = 0; o < octaves; o++) {
    for (const s of steps) rows.push(base + o * 12 + s);
  }
  rows.push(base + octaves * 12);
  return rows.filter((m) => m >= 12 && m <= 120);
};
