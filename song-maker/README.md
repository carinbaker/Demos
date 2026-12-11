# Song Maker+

A grid music maker inspired by Chrome Music Lab's Song Maker, with many more sounds:

- **28 melody instruments** in 5 families (keys, mallets & bells, strings, winds & voices, synths).
  Pick an instrument, then paint notes; each note keeps its instrument, so one song can mix many sounds.
- **19 percussion sounds** (Song Maker has 2 drum rows).
- **18 scales**, any starting note, up to 5 octaves, 1–16 bars, 2–7 beats per bar, up to 16th notes.
- Undo, clear, autosave, share link, save/open a song file.
- Works with a mouse or touch, including iPhone and iPad (one finger paints, two fingers scroll).
  Sound plays even when the iPhone silent switch is on. Can be added to the Home Screen.

All sounds are synthesized live with [Tone.js](https://tonejs.github.io/) (v15, vendored in `vendor/`, MIT license),
so there are no sample files and it works offline.

## Run it

- **On a computer:** open `index.html` in a browser (double-clicking works).
- **On iPhone/iPad:** it needs to be hosted at a web address (for example GitHub Pages or Netlify),
  then open it in Safari and use Share → Add to Home Screen.
- **One-file version:** `python3 build-single-file.py` writes `dist/song-maker-plus.html` with everything inlined.

## Add your own instrument

Add an entry to `SM.INSTRUMENTS` in `js/instruments.js` (name, family, color, and a Tone.js synth recipe).
Percussion lives in `js/drums.js`.
