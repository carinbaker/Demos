// Song Maker+ : simple sample songs (all old public-domain tunes) to load, play and change.
// Melodies are written as "Note:beats" (C4:1 is a one-beat C, "-:1" is a one-beat rest).
// Drums are written per bar as { drumId: [beats] }, where 1 is the first beat and 1.5 is the "and".
window.SM = window.SM || {};
(function () {
  const STEPS_PER_BEAT = 2; // songs use the default grid: each beat split in two
  const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (n) => 12 * (+n.slice(-1) + 1) + NAMES[n[0]] + (n[1] === '#' ? 1 : 0);

  function melody(text, inst, style) {
    const out = [];
    let step = 0;
    text.trim().split(/\s+/).forEach((tok) => {
      if (tok === '|') return; // bar lines are just for reading
      const [n, b] = tok.split(':');
      const len = Math.round(parseFloat(b || '1') * STEPS_PER_BEAT);
      if (n !== '-') {
        const note = [step, midi(n), inst];
        if (len > 1 || (style && style !== 'n')) note.push(len, style || 'n');
        out.push(note);
      }
      step += len;
    });
    return out;
  }

  function drumBars(bars, beatsPerBar, pattern) {
    const out = [];
    for (let bar = 0; bar < bars; bar++) {
      Object.entries(pattern).forEach(([id, beats]) => beats.forEach((beat) => {
        out.push([Math.round((bar * beatsPerBar + beat - 1) * STEPS_PER_BEAT), id]);
      }));
    }
    return out;
  }

  const BACKBEAT = { snare: [2, 4] };
  const KICK_SNARE = { kick: [1, 3], snare: [2, 4] };

  SM.SONGS = [
    {
      id: 'buns', icon: '🥯', name: 'Hot Cross Buns', tip: 'Only 3 notes: Mi, Re, Do. Try playing it slower!',
      tempo: 100, bars: 4,
      notes: () => melody('E4:1 D4:1 C4:2 | E4:1 D4:1 C4:2 | C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5 | E4:1 D4:1 C4:2', 'piano'),
      drums: BACKBEAT,
    },
    {
      id: 'mary', icon: '🐑', name: 'Mary Had a Little Lamb', tip: 'Long notes are the stretched ones. They last 2 or 4 beats.',
      tempo: 110, bars: 8,
      notes: () => melody(`E4:1 D4:1 C4:1 D4:1 | E4:1 E4:1 E4:2 | D4:1 D4:1 D4:2 | E4:1 G4:1 G4:2 |
        E4:1 D4:1 C4:1 D4:1 | E4:1 E4:1 E4:1 E4:1 | D4:1 D4:1 E4:1 D4:1 | C4:4`, 'piano'),
      drums: BACKBEAT,
    },
    {
      id: 'twinkle', icon: '⭐', name: 'Twinkle Twinkle Little Star', tip: 'Notice how the tune climbs up, then steps back down.',
      tempo: 100, bars: 12,
      notes: () => melody(`C4:1 C4:1 G4:1 G4:1 | A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 | D4:1 D4:1 C4:2 |
        G4:1 G4:1 F4:1 F4:1 | E4:1 E4:1 D4:2 | G4:1 G4:1 F4:1 F4:1 | E4:1 E4:1 D4:2 |
        C4:1 C4:1 G4:1 G4:1 | A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 | D4:1 D4:1 C4:2`, 'piano'),
      drums: BACKBEAT,
    },
    {
      id: 'ode', icon: '🎻', name: 'Ode to Joy', tip: 'Played smooth, so the notes flow into each other. See the curvy lines?',
      tempo: 110, bars: 8,
      notes: () => melody(`E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | E4:1.5 D4:.5 D4:2 |
        E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | D4:1.5 C4:.5 C4:2`, 'piano', 's'),
      drums: KICK_SNARE,
    },
    {
      id: 'jingle', icon: '🔔', name: 'Jingle Bells', tip: 'The tambourine plays on every beat, like sleigh bells.',
      tempo: 130, bars: 16,
      notes: () => melody(`E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1 D4:1 | E4:4 |
        F4:1 F4:1 F4:1 F4:1 | F4:1 E4:1 E4:1 E4:1 | E4:1 D4:1 D4:1 E4:1 | D4:2 G4:2 |
        E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1 D4:1 | E4:4 |
        F4:1 F4:1 F4:1 F4:1 | F4:1 E4:1 E4:1 E4:1 | G4:1 G4:1 F4:1 D4:1 | C4:4`, 'piano'),
      drums: { tambourine: [1, 2, 3, 4], kick: [1, 3], snare: [2, 4] },
    },
    {
      id: 'rock', icon: '🥁', name: 'Rock Drum Beat', tip: 'Just drums! Boom on 1 and 3, crack on 2 and 4, hi-hat on every half beat.',
      tempo: 100, bars: 4,
      notes: () => [],
      drums: { hat: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5], kick: [1, 3, 3.5], snare: [2, 4] },
    },
  ];

  // The song in the same shape as a saved song file.
  SM.sampleSongData = function (song, keep) {
    return {
      v: 1,
      settings: { ...keep, bars: song.bars, beatsPerBar: 4, subdivision: STEPS_PER_BEAT,
        scale: 'Major', root: 0, startOctave: 4, octaves: 1, tempo: song.tempo },
      notes: song.notes(),
      drums: drumBars(song.bars, 4, song.drums),
    };
  };
})();
