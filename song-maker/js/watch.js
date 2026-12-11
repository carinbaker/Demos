// Song Maker+ : "Watch it" mode. Each sound gets a picture, and the song plays as scenery
// rolling past a train window: every picture reaches the middle of the window right as its
// sound plays. High notes float higher in the sky (or grow taller on the ground).
window.SM = window.SM || {};
(function () {
  const $ = (sel) => document.querySelector(sel);

  // kind: 'ground' pictures stand on the land, 'sky' pictures float at a height set by the note.
  // depth: how close to the window it is (bigger = closer, larger and faster).
  const PICTURES = [
    ['tree', '🌳', 'Tree', 'ground', 1.15], ['pine', '🌲', 'Pine tree', 'ground', 0.95],
    ['palm', '🌴', 'Palm tree', 'ground', 1.05], ['cactus', '🌵', 'Cactus', 'ground', 1.2],
    ['pole', 'pole', 'Lamp post', 'ground', 1.35], ['house', '🏠', 'House', 'ground', 0.9],
    ['hut', '🛖', 'Hut', 'ground', 0.85], ['city', '🏙️', 'City', 'ground', 0.6],
    ['castle', '🏰', 'Castle', 'ground', 0.65], ['mountain', '⛰️', 'Mountain', 'ground', 0.55],
    ['cow', '🐄', 'Cow', 'ground', 1.0], ['sheep', '🐑', 'Sheep', 'ground', 1.05],
    ['horse', '🐎', 'Horse', 'ground', 0.95], ['dino', '🦕', 'Dinosaur', 'ground', 0.8],
    ['flower', '🌻', 'Sunflower', 'ground', 1.5], ['tulip', '🌷', 'Tulip', 'ground', 1.55],
    ['mushroom', '🍄', 'Mushroom', 'ground', 1.5], ['rock', '🪨', 'Rock', 'ground', 1.45],
    ['log', '🪵', 'Log', 'ground', 1.4],
    ['cloud', '☁️', 'Cloud', 'sky', 0.75], ['star', '⭐', 'Star', 'sky', 0.85],
    ['sparkle', '✨', 'Sparkles', 'sky', 0.9], ['moon', '🌙', 'Moon', 'sky', 0.7],
    ['balloon', '🎈', 'Balloon', 'sky', 0.95], ['bird', '🐦', 'Bird', 'sky', 1.0],
    ['butterfly', '🦋', 'Butterfly', 'sky', 1.05], ['kite', '🪁', 'Kite', 'sky', 0.95],
    ['rocket', '🚀', 'Rocket', 'sky', 0.9], ['ufo', '🛸', 'UFO', 'sky', 0.8],
    ['rainbow', '🌈', 'Rainbow', 'sky', 0.7], ['heart', '💖', 'Heart', 'sky', 0.95],
    ['note', '🎵', 'Music note', 'sky', 0.95],
  ].map(([id, e, name, kind, depth]) => ({ id, e, name, kind, depth }));
  const PIC = Object.fromEntries(PICTURES.map((p) => [p.id, p]));
  SM.PICTURES = PICTURES;

  const FAMILY_PIC = {
    'Keys': 'balloon', 'Mallets & Bells': 'star', 'Guitars & Bass': 'bird', 'Strings': 'cloud',
    'Woodwinds': 'butterfly', 'Brass': 'rocket', 'Synths & Pads': 'ufo',
  };
  const DRUM_PIC = {
    kick: 'tree', heavykick: 'tree', kick808: 'mountain', snare: 'house', snaresoft: 'hut',
    rim: 'log', clap: 'sheep', snap: 'mushroom', hat: 'pole', pedalhat: 'pole', openhat: 'pole',
    crash: 'rainbow', splash: 'sparkle', ride: 'moon', shaker: 'tulip', tambourine: 'flower',
    chime: 'sparkle', triangle: 'star', cowbell: 'cow', claves: 'mushroom', woodblock: 'log',
    tomhi: 'pine', tommid: 'pine', tomlo: 'castle', tablate: 'rock', tablana: 'rock',
    tablatun: 'cactus', tablaghe: 'cactus', bongo: 'palm', conga: 'palm', congalo: 'hut',
  };
  function defaultPic(id) {
    if (DRUM_PIC[id]) return DRUM_PIC[id];
    const inst = SM.INSTRUMENT_BY_ID[id];
    return (inst && FAMILY_PIC[inst.family]) || 'star';
  }
  function picFor(id) {
    const v = SongMaker.visuals[id];
    return PIC[v] || PIC[defaultPic(id)];
  }

  const SCENES = {
    day: { label: '🌞 Day', sky: ['#7fd3ff', '#c9f0ff'], hill1: '#9ad97a', hill2: '#6cc35a', ground: '#7cd05f', near: '#5bb447', orb: ['☀️', 0.85, 0.16] },
    sunset: { label: '🌅 Sunset', sky: ['#ff8a5b', '#ffd07a'], hill1: '#b0749e', hill2: '#8a5a8f', ground: '#7a9a4a', near: '#5f7f38', orb: ['🌇', 0.82, 0.2] },
    night: { label: '🌙 Night', sky: ['#0d1a4a', '#3b3f8f'], hill1: '#26346b', hill2: '#1c2756', ground: '#244a3a', near: '#1b3a2c', orb: ['🌕', 0.84, 0.15] },
  };
  const SCENE_ORDER = ['day', 'sunset', 'night'];
  const sceneName = () => (SCENES[SongMaker.visuals._scene] ? SongMaker.visuals._scene : 'day');

  // ---------------------------------------------------------------- timing
  // The app tells us when each step sounds; between steps we glide smoothly.
  let lastStep = 0, lastAt = 0, phase = 0, wasPlaying = false;
  SM.onVisualStep = (step) => { lastStep = step; lastAt = performance.now(); };
  function currentPhase() {
    if (SongMaker.playing) {
      const stepMs = SongMaker.stepDuration() * 1000;
      phase = lastStep + Math.min(1, (performance.now() - lastAt) / stepMs);
      wasPlaying = true;
    } else if (wasPlaying) { phase = 0; wasPlaying = false; }
    return phase;
  }

  // ---------------------------------------------------------------- drawing
  const sprites = {};
  function sprite(e) {
    if (sprites[e]) return sprites[e];
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.font = '104px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(e, 64, 70);
    return (sprites[e] = c);
  }
  function drawPole(g, x, base, h) {
    const w = Math.max(3, h * 0.06);
    g.fillStyle = '#6b4b2a'; g.fillRect(x - w / 2, base - h, w, h);
    g.fillStyle = '#4a3320'; g.fillRect(x - h * 0.16, base - h * 0.92, h * 0.32, w * 0.9);
    g.fillStyle = '#ffe066';
    g.beginPath(); g.arc(x - h * 0.14, base - h * 0.95, w * 0.9, 0, 7); g.arc(x + h * 0.14, base - h * 0.95, w * 0.9, 0, 7); g.fill();
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  let canvas, ctx, W = 0, H = 0, raf = 0, open = false;

  function items() {
    const list = [];
    const rows = SongMaker.rows;
    const lo = rows[0], hi = rows[rows.length - 1];
    SongMaker.notes.forEach((n, key) => {
      const [s, m] = key.split('|').map(Number);
      if (s >= SongMaker.totalSteps || m < lo || m > hi) return; // hidden notes stay hidden here too
      const inst = SM.INSTRUMENT_BY_ID[n.i];
      list.push({ s, len: n.l || 1, pic: picFor(n.i), color: inst ? inst.color : '#f72585', pitch: hi > lo ? (m - lo) / (hi - lo) : 0.5 });
    });
    SongMaker.drums.forEach((key) => {
      const [s, id] = key.split('|');
      if (+s >= SongMaker.totalSteps) return;
      list.push({ s: +s, len: 1, pic: picFor(id), color: '#ff9f1c', pitch: null });
    });
    return list.sort((a, b) => a.pic.depth - b.pic.depth);
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    if (Math.round(rect.width * dpr) !== canvas.width || Math.round(rect.height * dpr) !== canvas.height) {
      canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
    }
    W = rect.width; H = rect.height;
    const g = ctx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    $('#watch-play').classList.toggle('playing', SongMaker.playing);

    const sc = SCENES[sceneName()];
    const ph = currentPhase();
    const total = SongMaker.totalSteps || 1;
    const px = Math.max(30, Math.min(80, W / 16)); // pixels per step at depth 1
    const cx = W / 2;
    const horizon = H * 0.6;

    // sky, sun or moon, far hills that drift slowly
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, sc.sky[0]); sky.addColorStop(1, sc.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon + 2);
    if (sceneName() === 'night') {
      g.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 40; i++) { const x = (i * 197.3 - ph * px * 0.05) % W; g.fillRect((x + W) % W, (i * 71.7) % (horizon * 0.8), 2, 2); }
    }
    const orb = sprite(sc.orb[0]), os = Math.min(W, H) * 0.16;
    g.drawImage(orb, W * sc.orb[1] - os / 2, H * sc.orb[2] - os / 2, os, os);
    hills(g, horizon, sc.hill1, 0.18, H * 0.14, ph * px * 0.15, 0.004);
    hills(g, horizon, sc.hill2, 0.1, H * 0.08, ph * px * 0.3, 0.009);
    g.fillStyle = sc.ground; g.fillRect(0, horizon, W, H - horizon);
    g.fillStyle = sc.near; g.fillRect(0, H * 0.9, W, H * 0.1);

    // the pictures, far ones first
    const list = items();
    const playing = SongMaker.playing;
    for (const it of list) {
      const p = it.pic, d = p.depth;
      const step = px * d;
      const rel = it.s - ph;
      const kFrom = Math.ceil(((-cx - 200) / step - rel) / total);
      const kTo = Math.floor(((W - cx + 200) / step - rel) / total);
      for (let k = kFrom; k <= kTo; k++) {
        const dist = rel + k * total; // steps until this picture's sound plays
        const x = cx + dist * step;
        let size = H * 0.12 * d;
        let y;
        if (p.kind === 'sky') {
          const pitch = it.pitch === null ? 0.6 : it.pitch;
          y = H * 0.1 + (1 - pitch) * (horizon - H * 0.22);
        } else {
          y = horizon + (H - horizon) * Math.min(0.97, Math.max(0.06, (d - 0.5) / 1.1));
          if (it.pitch !== null) size *= 0.7 + 0.7 * it.pitch;
        }
        // Pop! A picture bounces and glows right as its sound plays.
        let pop = 0;
        if (playing && dist <= 0.05 && dist > -1.4) pop = Math.pow(1 - (-Math.min(0, dist)) / 1.4, 2);
        const s = size * (1 + 0.5 * pop);
        if (it.len > 1) {
          g.fillStyle = it.color + '66';
          const ry = p.kind === 'sky' ? y : y - size * 0.5;
          roundRect(g, x, ry - size * 0.12, it.len * step, size * 0.24, size * 0.12); g.fill();
        }
        if (pop > 0) {
          g.fillStyle = 'rgba(255,255,255,' + (0.55 * pop).toFixed(3) + ')';
          g.beginPath(); g.arc(x, p.kind === 'sky' ? y : y - s * 0.5, s * 0.75, 0, 7); g.fill();
        }
        if (p.e === 'pole') drawPole(g, x, y, s * 2.2);
        else if (p.kind === 'sky') g.drawImage(sprite(p.e), x - s / 2, y - s / 2, s, s);
        else g.drawImage(sprite(p.e), x - s / 2, y - s * 0.95, s, s);
      }
    }

    // railway sleepers rushing past at the bottom, so it feels like a moving train
    g.fillStyle = 'rgba(60,40,30,.55)';
    const gap = px * 0.9, off = ((ph * px * 2) % gap + gap) % gap;
    for (let x = -off; x < W; x += gap) g.fillRect(x, H * 0.955, gap * 0.45, H * 0.045);

    if (!list.length) {
      g.fillStyle = 'rgba(255,255,255,.9)'; roundRect(g, W / 2 - 190, H * 0.38, 380, 64, 20); g.fill();
      g.fillStyle = '#2b2550'; g.font = '600 18px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('Paint some notes, then come back to watch!', W / 2, H * 0.38 + 32);
    }

    // train window frame
    const t = Math.max(10, Math.min(W, H) * 0.035), r = t * 2.2;
    g.fillStyle = '#c0392b';
    g.beginPath(); g.rect(0, 0, W, H);
    g.moveTo(t + r, t); g.arcTo(t, t, t, t + r, r); g.arcTo(t, H - t, t + r, H - t, r);
    g.arcTo(W - t, H - t, W - t, H - t - r, r); g.arcTo(W - t, t, W - t - r, t, r); g.closePath();
    g.fill('evenodd');
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3;
    roundRect(g, t, t, W - 2 * t, H - 2 * t, r); g.stroke();
  }

  function hills(g, base, color, amp, height, shift, freq) {
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0, base);
    for (let x = 0; x <= W + 10; x += 10) {
      const u = (x + shift) * freq;
      g.lineTo(x, base - height * (0.6 + 0.4 * Math.sin(u) * Math.cos(u * 0.37 + 1)) - amp);
    }
    g.lineTo(W, base + 2); g.lineTo(0, base + 2); g.closePath(); g.fill();
  }

  // ---------------------------------------------------------------- picture picker
  function usedSounds() {
    const ids = [];
    const seen = new Set();
    SongMaker.notes.forEach((n) => { if (!seen.has(n.i)) { seen.add(n.i); ids.push(n.i); } });
    SM.DRUMS.forEach((d) => { for (const k of SongMaker.drums) if (k.endsWith('|' + d.id)) { if (!seen.has(d.id)) { seen.add(d.id); ids.push(d.id); } break; } });
    return ids;
  }
  function buildPanel() {
    const list = $('#watch-list');
    list.textContent = '';
    const ids = usedSounds();
    if (!ids.length) {
      const p = document.createElement('p'); p.className = 'note';
      p.textContent = 'Your song is empty. Paint some notes first, or load a sample song from the Song menu.';
      list.appendChild(p);
    }
    ids.forEach((id) => {
      const inst = SM.INSTRUMENT_BY_ID[id];
      const drum = SM.DRUMS.find((d) => d.id === id);
      const row = document.createElement('div'); row.className = 'pic-row';
      const head = document.createElement('div'); head.className = 'pic-sound';
      const ic = document.createElement('span'); ic.className = 'pic-sound-icon';
      if (inst) { ic.style.background = inst.color; ic.style.color = '#fff'; }
      SM.renderIcon(ic, (inst || drum).icon);
      const nm = document.createElement('span'); nm.textContent = (inst || drum).name;
      head.append(ic, nm);
      const strip = document.createElement('div'); strip.className = 'pic-strip';
      const cur = picFor(id).id;
      PICTURES.forEach((p) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pic' + (p.id === cur ? ' on' : '');
        b.title = p.name; b.setAttribute('aria-label', p.name);
        if (p.e === 'pole') b.innerHTML = '<span class="pole-ic"></span>'; else b.textContent = p.e;
        b.addEventListener('click', () => {
          SongMaker.setVisual(id, p.id);
          strip.querySelectorAll('.pic').forEach((x) => x.classList.toggle('on', x === b));
        });
        strip.appendChild(b);
      });
      row.append(head, strip);
      list.appendChild(row);
    });
  }
  function surprise() {
    usedSounds().forEach((id) => {
      const drum = !SM.INSTRUMENT_BY_ID[id];
      // Drums mostly get things on the ground; melody mostly gets things in the sky.
      const pool = PICTURES.filter((p) => (Math.random() < 0.8) === (drum ? p.kind === 'ground' : p.kind === 'sky'));
      SongMaker.setVisual(id, pool[Math.floor(Math.random() * pool.length)].id);
    });
    if (!$('#watch-panel').hidden) buildPanel();
  }

  // ---------------------------------------------------------------- open / close
  function show() {
    open = true;
    $('#watch').hidden = false;
    document.body.classList.add('watching');
    $('#watch-scene').textContent = SCENES[sceneName()].label;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function hide() {
    open = false;
    $('#watch').hidden = true;
    $('#watch-panel').hidden = true;
    document.body.classList.remove('watching');
    cancelAnimationFrame(raf);
  }

  SM.initWatch = function () {
    canvas = $('#watch-canvas'); ctx = canvas.getContext('2d');
    $('#open-watch').addEventListener('click', show);
    $('#watch-close').addEventListener('click', hide);
    $('#watch-play').addEventListener('click', () => (SongMaker.playing ? SongMaker.stop() : SongMaker.play()));
    $('#watch-pics').addEventListener('click', () => {
      const p = $('#watch-panel');
      p.hidden = !p.hidden;
      if (!p.hidden) buildPanel();
    });
    $('#watch-panel-done').addEventListener('click', () => { $('#watch-panel').hidden = true; });
    $('#watch-surprise').addEventListener('click', surprise);
    $('#watch-scene').addEventListener('click', () => {
      const next = SCENE_ORDER[(SCENE_ORDER.indexOf(sceneName()) + 1) % SCENE_ORDER.length];
      SongMaker.setVisual('_scene', next);
      $('#watch-scene').textContent = SCENES[next].label;
    });
    document.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') hide(); });
  };
  SM.isWatching = () => open;
})();
