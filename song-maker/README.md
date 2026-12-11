# Song Maker+

A grid music maker inspired by Chrome Music Lab's Song Maker, with many more sounds:

- **41 melody instruments** in 8 families. 20 are real recordings (grand piano, guitars, bass, violin, cello, harp,
  flute, clarinet, sax, bassoon, trumpet, trombone, French horn, tuba, xylophone, organ, harmonium...);
  the rest are synthesized. Pick an instrument, then paint notes; each note keeps its instrument, so one song can mix many sounds.
- **31 percussion sounds** (Song Maker has 2 drum rows), mostly recordings: acoustic kit, cymbals, tabla, congas, 808 and more.
- **18 scales**, any starting note, up to 5 octaves, 1–16 bars, 2–7 beats per bar, up to 16th notes.
- Undo, clear, autosave, share link, save/open a song file.
- Works with a mouse or touch, including iPhone and iPad (one finger paints, two fingers scroll).
  Sound plays even when the iPhone silent switch is on. Can be added to the Home Screen.

Built with [Tone.js](https://tonejs.github.io/) (v15, vendored in `vendor/`, MIT license).
Recordings live in `samples/` (about 9 MB in total), and each instrument downloads only when it's first used.
While a recording loads (or if it can't, e.g. when `index.html` is opened straight from disk) a synthesized
stand-in plays instead, so the app always makes sound.

## Run it

- **On a computer:** open `index.html` in a browser. Double-clicking works, but browsers block recordings
  from local files, so you'll hear the synth stand-ins. Serve the folder (e.g. `python3 -m http.server`) to hear the recordings.
- **On iPhone/iPad:** it needs to be hosted at a web address (for example GitHub Pages or Netlify),
  then open it in Safari and use Share → Add to Home Screen.
- **One-file version:** `python3 build-single-file.py` writes `dist/song-maker-plus.html` with everything inlined.

## Add your own instrument

Add an entry to `SM.INSTRUMENTS` in `js/instruments.js` (name, family, color, and a Tone.js synth recipe).
Percussion lives in `js/drums.js`.

To rebuild `samples/` from the original packs, see `tools/prepare_samples.py`.

## Sound credits

- Melody instrument recordings: [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) by Nicholaus Brosowsky,
  licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) (from the npm `tonejs-instrument-*-mp3` packages).
  Shortened, converted to mono and thinned to one sample every three semitones.
- Acoustic drums, cymbals, tabla, finger snap, cowbell and chime: [Sonic Pi](https://sonic-pi.net/) sample pack
  (from freesound.org), public domain ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)).
- Clap, claves, shaker (maracas), rim shot, congas and 808 boom: Roland TR-808 sample set by Michael Fischer (Technopolis, 1994),
  distributed free; via the npm `@fluid-music/tr-808` package.
