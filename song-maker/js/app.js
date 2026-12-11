// Song Maker+ : the grid, playback, painting, saving.
(function () {
  const $ = (sel) => document.querySelector(sel);
  const STORAGE_KEY = 'songmakerplus.song.v1';
  const SUBDIV_NOTATION = { 1: '4n', 2: '8n', 3: '8t', 4: '16n' };

  // ---------------------------------------------------------------- state
  const defaults = {
    bars: 4, beatsPerBar: 4, subdivision: 2,
    scale: 'Major', root: 0, startOctave: 4, octaves: 2,
    tempo: 120,
    noteNames: 'letters', // or 'solfege' (Do Re Mi, with Do on the scale's starting note)
  };

  // A rainbow colour for each of the 12 notes, so each note name always has its own colour.
  const RAINBOW = ['#ff4d6d', '#ff6f59', '#ff9f1c', '#ffbf1f', '#ffd60a', '#7ed957', '#2fbf71',
    '#21b6c2', '#3a86ff', '#5e60ce', '#9b5de5', '#f15bb5'];
  const SOLFEGE = ['Do', 'Di', 'Re', 'Ri', 'Mi', 'Fa', 'Fi', 'Sol', 'Si', 'La', 'Li', 'Ti'];
  let settings = { ...defaults };
  let notes = new Map();  // "step|midi" -> instrument id
  let drums = new Set();  // "step|drumId"
  let current = 'piano';  // selected instrument id, or 'eraser'
  let rows = [];          // MIDI notes, lowest first
  let totalSteps = 0;
  const undoStack = [];

  // ---------------------------------------------------------------- audio
  let audioReady = false;
  let bus = null;
  const voices = {};      // lazily created instrument voices
  let drumVoices = null;

  // iOS: let Web Audio play even when the ring/silent switch is on silent.
  // Safari 16.4+ supports navigator.audioSession; older iOS needs the
  // "play a silent <audio> element" trick, which moves audio to the media channel.
  function unlockIOSAudio() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ }
    const el = $('#silence');
    if (el && el.paused) { el.play().catch(() => {}); }
  }

  async function ensureAudio() {
    unlockIOSAudio();
    if (Tone.getContext().state !== 'running') await Tone.start();
    if (audioReady) return;
    audioReady = true;
    const limiter = new Tone.Limiter(-1).toDestination();
    const reverb = new Tone.Reverb({ decay: 2.2, wet: 0.18 }).connect(limiter);
    bus = new Tone.Gain(0.9).connect(reverb);
    drumVoices = {};
    const drumBus = new Tone.Gain(1).connect(limiter);
    SM.DRUMS.forEach((d) => { drumVoices[d.id] = d.make(drumBus); });
    // Start loading recordings for the instruments this song uses.
    new Set([current, ...notes.values()]).forEach((id) => { if (SM.INSTRUMENT_BY_ID[id]) voice(id); });
  }

  // Recorded instruments report their loading progress here; the chip shows it.
  const loadStates = {};
  SM.setLoadState = function (folder, state) {
    loadStates[folder] = state;
    SM.INSTRUMENTS.forEach((inst) => {
      if (inst.make.folder !== folder) return;
      const chip = document.querySelector('.chip[data-id="' + inst.id + '"]');
      if (!chip) return;
      chip.classList.toggle('loading', state === 'loading');
      chip.classList.toggle('failed', state === 'failed');
      chip.title = state === 'loading' ? 'Loading the recording...' :
        state === 'failed' ? 'Could not load the recording, using a synth instead' : '';
    });
  };

  function voice(id) {
    if (!voices[id]) voices[id] = SM.INSTRUMENT_BY_ID[id].make(bus);
    return voices[id];
  }

  function stepDuration() {
    return Tone.Time(SUBDIV_NOTATION[settings.subdivision]).toSeconds();
  }

  async function preview(midi, instId) {
    await ensureAudio();
    const f = Tone.Frequency(midi, 'midi').toFrequency();
    voice(instId).play([f], Math.max(stepDuration(), 0.25), Tone.now() + 0.01);
  }
  async function previewDrum(id) {
    await ensureAudio();
    drumVoices[id].play(Tone.now() + 0.01);
  }

  // ---------------------------------------------------------------- playback
  let repeatId = null;
  let playStep = 0;
  let playing = false;

  function onStep(time) {
    const step = playStep;
    // Group melody notes by instrument so each voice gets one chord call.
    const byInst = {};
    for (const midi of rows) {
      const inst = notes.get(step + '|' + midi);
      if (inst) (byInst[inst] = byInst[inst] || []).push(Tone.Frequency(midi, 'midi').toFrequency());
    }
    const dur = stepDuration() * 0.95;
    for (const inst in byInst) voice(inst).play(byInst[inst], dur, time);
    for (const d of SM.DRUMS) if (drums.has(step + '|' + d.id)) drumVoices[d.id].play(time);
    Tone.getDraw().schedule(() => { if (playing) showPlayhead(step); }, time);
    playStep = (playStep + 1) % totalSteps;
  }

  async function play() {
    await ensureAudio();
    const t = Tone.getTransport();
    t.bpm.value = settings.tempo;
    playStep = 0;
    if (repeatId !== null) t.clear(repeatId);
    repeatId = t.scheduleRepeat(onStep, SUBDIV_NOTATION[settings.subdivision], 0);
    t.start('+0.05');
    playing = true;
    $('#play').classList.add('playing');
    $('#play').setAttribute('aria-label', 'Stop');
  }
  function stop() {
    const t = Tone.getTransport();
    t.stop();
    Tone.getDraw().cancel(0);
    if (repeatId !== null) { t.clear(repeatId); repeatId = null; }
    playing = false;
    $('#play').classList.remove('playing');
    $('#play').setAttribute('aria-label', 'Play');
    showPlayhead(-1);
  }

  let lastHead = -1;
  function showPlayhead(step) {
    if (lastHead >= 0) colCells(lastHead).forEach((c) => c.classList.remove('head'));
    lastHead = step;
    if (step < 0) return;
    colCells(step).forEach((c) => c.classList.add('head'));
    // Keep the playhead in view on small screens.
    const sc = $('#melody-scroll');
    const x = step * cellW();
    if (x < sc.scrollLeft || x > sc.scrollLeft + sc.clientWidth - labelW() - cellW()) {
      sc.scrollLeft = Math.max(0, x - 2 * cellW());
    }
  }

  // ---------------------------------------------------------------- grid
  let melodyCells = []; // [rowIndex][step] (rowIndex 0 = lowest pitch)
  let rulerCells = [];
  let drumCells = [];   // [drumIndex][step]

  function cellW() { const c = melodyCells[0] && melodyCells[0][0]; return c ? c.offsetWidth : 30; }
  function labelW() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--label-w')); }
  function colCells(step) {
    const out = rulerCells[step] ? [rulerCells[step]] : [];
    melodyCells.forEach((r) => r[step] && out.push(r[step]));
    drumCells.forEach((r) => r[step] && out.push(r[step]));
    return out;
  }

  function stepClasses(step) {
    const perBeat = settings.subdivision;
    const perBar = perBeat * settings.beatsPerBar;
    let c = 'cell';
    if (step % perBar === 0) c += ' bar-start';
    else if (step % perBeat === 0) c += ' beat-start';
    if (Math.floor(step / perBar) % 2 === 1) c += ' alt-bar';
    return c;
  }

  function buildGrid() {
    rows = SM.buildPitchRows(settings.scale, settings.root, settings.startOctave, settings.octaves);
    totalSteps = settings.bars * settings.beatsPerBar * settings.subdivision;
    document.documentElement.style.setProperty('--steps', totalSteps);

    // Melody grid: highest pitch at the top.
    const mg = $('#melody-grid');
    mg.innerHTML = '';

    // Beat ruler: count along "1 2 3 4" for every bar.
    const ruler = document.createElement('div');
    ruler.className = 'row ruler';
    const corner = document.createElement('div');
    corner.className = 'label';
    corner.textContent = 'Beat';
    ruler.appendChild(corner);
    rulerCells = [];
    for (let s = 0; s < totalSteps; s++) {
      const c = document.createElement('div');
      c.className = stepClasses(s).replace('cell', 'tick');
      if (s % settings.subdivision === 0) {
        const beat = (s / settings.subdivision) % settings.beatsPerBar + 1;
        c.textContent = beat;
        if (beat === 1) c.classList.add('one');
      }
      rulerCells[s] = c;
      ruler.appendChild(c);
    }
    mg.appendChild(ruler);
    melodyCells = rows.map(() => []);
    for (let r = rows.length - 1; r >= 0; r--) {
      const midi = rows[r];
      const row = document.createElement('div');
      row.className = 'row' + (midi % 12 === settings.root ? ' root-row' : '');
      const label = document.createElement('div');
      label.className = 'label note-label';
      const solfege = settings.noteNames === 'solfege';
      const idx = solfege ? (midi - settings.root + 120) % 12 : midi % 12;
      label.style.setProperty('--n', RAINBOW[idx]);
      label.innerHTML = '<span class="nn"></span><span class="oct"></span>';
      label.querySelector('.nn').textContent = solfege ? SOLFEGE[idx] : SM.NOTE_NAMES[midi % 12];
      label.querySelector('.oct').textContent = solfege ? '' : Math.floor(midi / 12) - 1;
      label.title = SM.midiToName(midi);
      row.appendChild(label);
      for (let s = 0; s < totalSteps; s++) {
        const cell = document.createElement('div');
        cell.className = stepClasses(s);
        cell.dataset.kind = 'm'; cell.dataset.r = r; cell.dataset.s = s;
        melodyCells[r][s] = cell;
        row.appendChild(cell);
      }
      mg.appendChild(row);
    }

    const dg = $('#drum-grid');
    dg.innerHTML = '';
    drumCells = SM.DRUMS.map(() => []);
    SM.DRUMS.forEach((d, i) => {
      const row = document.createElement('div');
      row.className = 'row drum-row';
      const label = document.createElement('div');
      label.className = 'label';
      label.innerHTML = '<span class="ic"></span><span class="dn"></span>';
      label.querySelector('.ic').textContent = d.icon || '';
      label.querySelector('.dn').textContent = d.name;
      label.title = d.name;
      row.appendChild(label);
      for (let s = 0; s < totalSteps; s++) {
        const cell = document.createElement('div');
        cell.className = stepClasses(s);
        cell.dataset.kind = 'd'; cell.dataset.r = i; cell.dataset.s = s;
        drumCells[i][s] = cell;
        row.appendChild(cell);
      }
      dg.appendChild(row);
    });
    paintAll();
  }

  function paintMelodyCell(r, s) {
    const cell = melodyCells[r] && melodyCells[r][s];
    if (!cell) return;
    const inst = notes.get(s + '|' + rows[r]);
    if (inst) {
      cell.classList.add('on');
      cell.style.setProperty('--note', SM.INSTRUMENT_BY_ID[inst].color);
    } else {
      cell.classList.remove('on');
      cell.style.removeProperty('--note');
    }
  }
  function paintDrumCell(i, s) {
    const cell = drumCells[i] && drumCells[i][s];
    if (!cell) return;
    cell.classList.toggle('on', drums.has(s + '|' + SM.DRUMS[i].id));
  }
  function paintAll() {
    for (let r = 0; r < rows.length; r++) for (let s = 0; s < totalSteps; s++) paintMelodyCell(r, s);
    for (let i = 0; i < SM.DRUMS.length; i++) for (let s = 0; s < totalSteps; s++) paintDrumCell(i, s);
    updateUsedBadges();
  }

  // ---------------------------------------------------------------- painting (mouse + touch)
  // One finger / mouse: paint. Two fingers: scroll the grid.
  // The first cell you touch decides whether the stroke adds or erases.
  let stroke = null;
  const touches = new Map();
  let pan = null;

  function cellFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    return el && el.classList.contains('cell') ? el : null;
  }

  function applyToCell(cell, isFirst) {
    const kind = cell.dataset.kind, r = +cell.dataset.r, s = +cell.dataset.s;
    const key = kind + r + '|' + s;
    if (stroke.touched.has(key)) return;
    stroke.touched.add(key);

    if (kind === 'm') {
      const k = s + '|' + rows[r];
      const existing = notes.get(k);
      if (isFirst) {
        stroke.mode = (current === 'eraser' || existing === current) ? 'erase' : 'add';
        stroke.kind = 'm';
      }
      if (stroke.kind !== 'm') return;
      if (stroke.mode === 'erase') { notes.delete(k); }
      else { notes.set(k, current); preview(rows[r], current); popCell(melodyCells[r][s]); }
      paintMelodyCell(r, s);
    } else {
      const k = s + '|' + SM.DRUMS[r].id;
      if (isFirst) {
        stroke.mode = (current === 'eraser' || drums.has(k)) ? 'erase' : 'add';
        stroke.kind = 'd';
      }
      if (stroke.kind !== 'd') return;
      if (stroke.mode === 'erase') drums.delete(k);
      else { drums.add(k); previewDrum(SM.DRUMS[r].id); popCell(drumCells[r][s]); }
      paintDrumCell(r, s);
    }
  }

  // A little "pop" when a note is placed.
  function popCell(cell) {
    if (!cell) return;
    cell.classList.remove('pop');
    void cell.offsetWidth; // restart the animation
    cell.classList.add('pop');
  }

  function onPointerDown(e) {
    ensureAudio();
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) {
        // Second finger: switch to scrolling and undo this short stroke.
        if (stroke) { restore(stroke.before); stroke = null; }
        pan = { x: avgTouch().x, y: avgTouch().y, scroller: e.currentTarget };
        return;
      }
      if (touches.size > 2) return;
    }
    const cell = e.target.closest('.cell');
    if (!cell) return;
    e.preventDefault();
    stroke = { before: snapshot(), touched: new Set(), mode: null, kind: null };
    applyToCell(cell, true);
  }

  function avgTouch() {
    let x = 0, y = 0;
    touches.forEach((t) => { x += t.x; y += t.y; });
    return { x: x / touches.size, y: y / touches.size };
  }

  function onPointerMove(e) {
    if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pan && touches.size >= 2) {
        const a = avgTouch();
        const sc = pan.scroller;
        sc.scrollLeft -= a.x - pan.x;
        sc.scrollTop -= a.y - pan.y;
        pan.x = a.x; pan.y = a.y;
        return;
      }
    }
    if (!stroke) return;
    const cell = cellFromPoint(e.clientX, e.clientY);
    if (cell) applyToCell(cell, false);
  }

  function onPointerUp(e) {
    if (e.pointerType === 'touch') {
      touches.delete(e.pointerId);
      if (touches.size < 2) pan = null;
    }
    if (stroke) {
      if (stroke.mode) { pushUndo(stroke.before); save(); updateUsedBadges(); }
      stroke = null;
    }
  }

  // ---------------------------------------------------------------- instrument palette
  function buildPalette() {
    const pal = $('#palette');
    pal.innerHTML = '';
    const families = [];
    SM.INSTRUMENTS.forEach((i) => { if (!families.includes(i.family)) families.push(i.family); });
    families.forEach((fam) => {
      const group = document.createElement('div');
      group.className = 'family';
      const h = document.createElement('span');
      h.className = 'family-name';
      h.textContent = fam;
      group.appendChild(h);
      SM.INSTRUMENTS.filter((i) => i.family === fam).forEach((inst) => {
        const b = document.createElement('button');
        b.className = 'chip';
        b.dataset.id = inst.id;
        b.style.setProperty('--c', inst.color);
        b.innerHTML = '<span class="dot"></span><span class="nm"></span><span class="count"></span>';
        b.querySelector('.dot').textContent = inst.icon || '';
        b.querySelector('.nm').textContent = inst.name;
        b.addEventListener('click', () => selectInstrument(inst.id, true));
        group.appendChild(b);
      });
      pal.appendChild(group);
    });
    const er = document.createElement('button');
    er.className = 'chip eraser';
    er.dataset.id = 'eraser';
    er.innerHTML = '<span class="dot">🧽</span><span class="nm">Eraser</span>';
    er.addEventListener('click', () => selectInstrument('eraser'));
    pal.prepend(er);
    selectInstrument(current);
  }

  function selectInstrument(id, audition) {
    current = id;
    if (audioReady && id !== 'eraser') voice(id); // start loading its recording
    document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('selected', c.dataset.id === id));
    if (id !== 'eraser') {
      document.documentElement.style.setProperty('--current', SM.INSTRUMENT_BY_ID[id].color);
      $('#current-name').textContent = (SM.INSTRUMENT_BY_ID[id].icon || '') + ' ' + SM.INSTRUMENT_BY_ID[id].name;
      if (audition) {
        const mid = rows[Math.floor(rows.length / 2)] || 60;
        preview(mid, id);
      }
    } else {
      $('#current-name').textContent = 'Eraser';
    }
  }

  // Small number on each chip showing how many notes use that instrument.
  function updateUsedBadges() {
    const counts = {};
    notes.forEach((inst) => { counts[inst] = (counts[inst] || 0) + 1; });
    document.querySelectorAll('.chip[data-id]').forEach((c) => {
      const el = c.querySelector('.count');
      if (!el) return;
      const n = counts[c.dataset.id] || 0;
      el.textContent = n ? n : '';
      c.classList.toggle('used', n > 0);
    });
  }

  // ---------------------------------------------------------------- save / load / undo
  function snapshot() {
    return JSON.stringify({
      v: 1, settings,
      notes: [...notes].map(([k, inst]) => { const [s, m] = k.split('|'); return [+s, +m, inst]; }),
      drums: [...drums].map((k) => { const [s, d] = k.split('|'); return [+s, d]; }),
    });
  }
  function restore(json, rebuild) {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    const prev = JSON.stringify(settings);
    settings = { ...defaults, ...(data.settings || {}) };
    notes = new Map((data.notes || []).filter((n) => SM.INSTRUMENT_BY_ID[n[2]]).map(([s, m, i]) => [s + '|' + m, i]));
    drums = new Set((data.drums || []).map(([s, d]) => s + '|' + d));
    if (audioReady) new Set(notes.values()).forEach((id) => voice(id)); // load before playback needs them
    if (rebuild || prev !== JSON.stringify(settings)) { syncSettingsUI(); buildGrid(); if (playing) { stop(); play(); } }
    else paintAll();
  }
  function pushUndo(state) {
    undoStack.push(state);
    if (undoStack.length > 100) undoStack.shift();
    $('#undo').disabled = false;
  }
  function undo() {
    const s = undoStack.pop();
    if (s) { restore(s); save(); }
    $('#undo').disabled = undoStack.length === 0;
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, snapshot()); } catch (e) { /* private mode */ }
  }

  function b64urlEncode(str) {
    return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    return decodeURIComponent(escape(atob(str)));
  }

  async function shareLink() {
    const url = location.href.split('#')[0] + '#song=' + b64urlEncode(snapshot());
    if (navigator.share && /iPhone|iPad|iPod|Android/.test(navigator.userAgent)) {
      try { await navigator.share({ title: 'My song', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); toast('Link copied. Anyone who opens it hears your song.'); }
    catch (e) { toast('Could not copy the link here. Try Save as a file instead.'); }
  }

  function exportFile() {
    const blob = new Blob([snapshot()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-song.songmaker.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function importFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try { pushUndo(snapshot()); restore(reader.result, true); save(); toast('Song loaded.'); }
      catch (e) { toast('That file is not a song file.'); }
    };
    reader.readAsText(file);
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ---------------------------------------------------------------- settings dialog
  function fillSelect(sel, items) {
    sel.innerHTML = '';
    items.forEach(([value, label]) => {
      const o = document.createElement('option'); o.value = value; o.textContent = label; sel.appendChild(o);
    });
  }
  function initSettingsUI() {
    fillSelect($('#set-scale'), Object.keys(SM.SCALES).map((s) => [s, s]));
    fillSelect($('#set-root'), SM.NOTE_NAMES.map((n, i) => [i, n]));
    fillSelect($('#set-start'), [1, 2, 3, 4, 5, 6].map((o) => [o, 'Octave ' + o]));
    fillSelect($('#set-octaves'), [1, 2, 3, 4, 5].map((o) => [o, o + (o === 1 ? ' octave' : ' octaves')]));
    fillSelect($('#set-bars'), Array.from({ length: 16 }, (_, i) => [i + 1, String(i + 1)]));
    fillSelect($('#set-beats'), [2, 3, 4, 5, 6, 7].map((o) => [o, String(o)]));
    fillSelect($('#set-names'), [['letters', 'Letters (C D E)'], ['solfege', 'Do Re Mi']]);
    fillSelect($('#set-subdiv'), [[1, '1 (quarter notes)'], [2, '2 (eighth notes)'], [3, '3 (triplets)'], [4, '4 (sixteenth notes)']]);
    syncSettingsUI();
    $('#settings-form').addEventListener('change', () => {
      pushUndo(snapshot());
      settings.scale = $('#set-scale').value;
      settings.root = +$('#set-root').value;
      settings.startOctave = +$('#set-start').value;
      settings.octaves = +$('#set-octaves').value;
      settings.bars = +$('#set-bars').value;
      settings.beatsPerBar = +$('#set-beats').value;
      settings.subdivision = +$('#set-subdiv').value;
      settings.noteNames = $('#set-names').value;
      buildGrid();
      const ms = $('#melody-scroll'); ms.scrollTop = (ms.scrollHeight - ms.clientHeight) / 2;
      if (playing) { stop(); play(); }
      save();
    });
  }
  function syncSettingsUI() {
    $('#set-scale').value = settings.scale;
    $('#set-root').value = settings.root;
    $('#set-start').value = settings.startOctave;
    $('#set-octaves').value = settings.octaves;
    $('#set-bars').value = settings.bars;
    $('#set-beats').value = settings.beatsPerBar;
    $('#set-subdiv').value = settings.subdivision;
    $('#set-names').value = settings.noteNames;
    $('#tempo').value = settings.tempo;
    $('#tempo-val').textContent = settings.tempo;
  }

  // ---------------------------------------------------------------- wiring
  function init() {
    // Load: a shared link wins, then the last autosave.
    const m = location.hash.match(/song=([^&]+)/);
    try {
      if (m) restore(b64urlDecode(m[1]));
      else { const saved = localStorage.getItem(STORAGE_KEY); if (saved) restore(saved); }
    } catch (e) { /* start fresh */ }

    initSettingsUI();
    buildPalette();
    buildGrid();

    ['#melody-scroll', '#drum-scroll'].forEach((id) => {
      const el = $(id);
      el.addEventListener('pointerdown', onPointerDown);
    });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    // Stop iOS from turning a long press into text selection / magnifier.
    document.addEventListener('contextmenu', (e) => { if (e.target.closest('.grid-scroll')) e.preventDefault(); });

    // Keep both grids scrolled to the same place horizontally.
    let syncing = false;
    const ms = $('#melody-scroll'), ds = $('#drum-scroll');
    ms.addEventListener('scroll', () => { if (syncing) return; syncing = true; ds.scrollLeft = ms.scrollLeft; syncing = false; });
    ds.addEventListener('scroll', () => { if (syncing) return; syncing = true; ms.scrollLeft = ds.scrollLeft; syncing = false; });

    // Start near the middle of the pitch range.
    requestAnimationFrame(() => { ms.scrollTop = (ms.scrollHeight - ms.clientHeight) / 2; });

    $('#play').addEventListener('click', () => (playing ? stop() : play()));
    $('#tempo').addEventListener('input', (e) => {
      settings.tempo = +e.target.value;
      $('#tempo-val').textContent = settings.tempo;
      Tone.getTransport().bpm.value = settings.tempo;
    });
    $('#tempo').addEventListener('change', save);
    $('#undo').addEventListener('click', undo);
    $('#undo').disabled = true;
    $('#clear').addEventListener('click', () => {
      if (!notes.size && !drums.size) return;
      pushUndo(snapshot()); notes.clear(); drums.clear(); paintAll(); save();
      toast('Cleared. Tap Undo to bring it back.');
    });
    $('#open-settings').addEventListener('click', () => $('#settings').showModal());
    $('#close-settings').addEventListener('click', () => $('#settings').close());
    $('#open-song').addEventListener('click', () => $('#song-menu').showModal());
    $('#close-song').addEventListener('click', () => $('#song-menu').close());
    $('#share').addEventListener('click', () => { $('#song-menu').close(); shareLink(); });
    $('#export').addEventListener('click', () => { $('#song-menu').close(); exportFile(); });
    $('#import').addEventListener('change', (e) => { $('#song-menu').close(); if (e.target.files[0]) importFile(e.target.files[0]); e.target.value = ''; });
    $('#toggle-drums').addEventListener('click', () => {
      document.body.classList.toggle('drums-hidden');
      $('#toggle-drums').setAttribute('aria-expanded', !document.body.classList.contains('drums-hidden'));
    });

    document.addEventListener('keydown', (e) => {
      if (e.target.matches('input, select, textarea')) return;
      if (e.code === 'Space') { e.preventDefault(); playing ? stop() : play(); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); }
    });

    // Keep the layout matched to the screen when an iPad or iPhone is rotated.
    const fitToScreen = () => {
      const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
      document.documentElement.style.setProperty('--app-h', Math.round(h) + 'px');
    };
    fitToScreen();
    window.addEventListener('resize', fitToScreen);
    window.addEventListener('orientationchange', () => setTimeout(fitToScreen, 250));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fitToScreen);

    // iOS suspends audio when the app goes to the background.
    document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  // Expose a little for testing in the console.
  window.SongMaker = { play, stop, get notes() { return notes; }, get drums() { return drums; }, snapshot, restore };
  document.addEventListener('DOMContentLoaded', init);
})();
