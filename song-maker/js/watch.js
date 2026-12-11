// Song Maker+ : "Watch it" mode. Each sound gets a picture, and the song plays as scenery
// rolling past a train window: every picture reaches the middle of the window right as its
// sound plays. High notes float higher in the sky (or grow taller on the ground).
window.SM = window.SM || {};
(function () {
  const $ = (sel) => document.querySelector(sel);

  // kind: 'ground' pictures stand on the land, 'sky' pictures float at a height set by the note.
  // depth: how close to the window it is (bigger = closer, larger and faster).
  // kind: 'ground' pictures stand on the land, 'sky' pictures float at a height set by the note.
  // For ground pictures the number is how tall the thing is in real life: tall things stand
  // further back, short things nearer the window, so everything stays visible.
  // For sky pictures it is how near they float (bigger = closer, larger and faster).
  const PICTURES = [
    ['tree', '🌳', 'Tree', 'ground', 1.6], ['pine', '🌲', 'Pine tree', 'ground', 1.8],
    ['palm', '🌴', 'Palm tree', 'ground', 1.8], ['cactus', '🌵', 'Cactus', 'ground', 1.3],
    ['pole', 'pole', 'Lamp post', 'ground', 2.0], ['house', '🏠', 'House', 'ground', 1.3],
    ['hut', '🛖', 'Hut', 'ground', 1.1], ['city', '🏙️', 'City', 'ground', 2.6],
    ['castle', '🏰', 'Castle', 'ground', 2.3], ['mountain', '⛰️', 'Mountain', 'ground', 3.0],
    ['cow', '🐄', 'Cow', 'ground', 0.9], ['sheep', '🐑', 'Sheep', 'ground', 0.7],
    ['horse', '🐎', 'Horse', 'ground', 1.0], ['dino', '🦕', 'Dinosaur', 'ground', 1.5],
    ['flower', '🌻', 'Sunflower', 'ground', 0.8], ['tulip', '🌷', 'Tulip', 'ground', 0.55],
    ['mushroom', '🍄', 'Mushroom', 'ground', 0.5], ['rock', '🪨', 'Rock', 'ground', 0.5],
    ['log', '🪵', 'Log', 'ground', 0.45],
    ['cloud', '☁️', 'Cloud', 'sky', 0.75], ['star', '⭐', 'Star', 'sky', 0.85],
    ['sparkle', '✨', 'Sparkles', 'sky', 0.9], ['moon', '🌙', 'Moon', 'sky', 0.7],
    ['balloon', '🎈', 'Balloon', 'sky', 0.95], ['bird', '🐦', 'Bird', 'sky', 1.0],
    ['butterfly', '🦋', 'Butterfly', 'sky', 1.05], ['kite', '🪁', 'Kite', 'sky', 0.95],
    ['rocket', '🚀', 'Rocket', 'sky', 0.9], ['ufo', '🛸', 'UFO', 'sky', 0.8],
    ['rainbow', '🌈', 'Rainbow', 'sky', 0.7], ['heart', '💖', 'Heart', 'sky', 0.95],
    ['note', '🎵', 'Music note', 'sky', 0.95],
  ].map(([id, e, name, kind, n]) => {
    if (kind === 'sky') return { id, e, name, kind, depth: n };
    // Row on the land: 0 = far back (tallest things), 1 = right by the window (shortest).
    const row = Math.min(1, Math.max(0, 1 - (n - 0.45) / (3.0 - 0.45)));
    return { id, e, name, kind, height: n, row, depth: 0.7 + 0.6 * row };
  });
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
  const modeName = () => (SongMaker.visuals._mode === 'fireworks' ? 'fireworks' : 'train');
  const sceneName = () => (SCENES[SongMaker.visuals._scene] ? SongMaker.visuals._scene : 'day');

  // ---------------------------------------------------------------- timing
  // The app tells us when each step sounds; between steps we glide smoothly.
  let lastStep = 0, lastAt = 0, phase = 0, wasPlaying = false;
  SM.onVisualStep = (step) => { lastStep = step; lastAt = performance.now(); if (open && modeName() === 'fireworks') fwStep(step); };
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
      list.push({ s, id: n.i, a: n.a, len: n.l || 1, pic: picFor(n.i), color: inst ? inst.color : '#f72585', pitch: hi > lo ? (m - lo) / (hi - lo) : 0.5 });
    });
    SongMaker.drums.forEach((key) => {
      const [s, id] = key.split('|');
      if (+s >= SongMaker.totalSteps) return;
      list.push({ s: +s, id, len: 1, pic: picFor(id), color: '#ff9f1c', pitch: null });
    });
    return list;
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
    if (modeName() === 'fireworks') { fireworks(g); return; }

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

    // Work out every picture on screen first, then draw them back to front:
    // sky pictures behind the land, and on the land the tallest at the back,
    // the shortest in front, so nothing small gets hidden behind something big.
    const list = items();
    const playing = SongMaker.playing;
    const U = Math.min(H, W * 0.85); // picture size unit, so tall phone screens don't get giant pictures
    const draws = [];
    for (const it of list) {
      const p = it.pic, d = p.depth;
      const step = px * d;
      const rel = it.s - ph;
      const kFrom = Math.ceil(((-cx - 200) / step - rel) / total);
      const kTo = Math.floor(((W - cx + 200) / step - rel) / total);
      for (let k = kFrom; k <= kTo; k++) {
        const dist = rel + k * total; // steps until this picture's sound plays
        const x = cx + dist * step;
        let size, y;
        if (p.kind === 'sky') {
          size = U * 0.12 * d;
          const pitch = it.pitch === null ? 0.6 : it.pitch;
          y = H * 0.1 + (1 - pitch) * (horizon - H * 0.22);
        } else {
          // Its real height, a little bigger the nearer it stands.
          size = U * 0.1 * p.height * (0.8 + 0.4 * p.row);
          y = horizon + (H - horizon) * (0.1 + 0.85 * p.row);
          if (it.pitch !== null) size *= 0.75 + 0.5 * it.pitch; // higher notes grow taller
        }
        draws.push({ it, p, x, y, size, dist, step });
      }
    }
    const order = (q) => (q.p.kind === 'sky' ? -1 : q.p.row);
    draws.sort((a, b) => (order(a) - order(b)) || (b.size - a.size));
    for (const { it, p, x, y, size, dist, step } of draws) {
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
      if (p.e === 'pole') drawPole(g, x, y, s);
      else if (p.kind === 'sky') g.drawImage(sprite(p.e), x - s / 2, y - s / 2, s, s);
      else g.drawImage(sprite(p.e), x - s / 2, y - s * 0.95, s, s);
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

  // ---------------------------------------------------------------- fireworks show
  // Every note is a firework. A rocket goes up early and bursts exactly when the note plays.
  // Left to right follows the beats in a bar (like the grid); higher notes burst higher.
  // Each sound has its own kind of firework, modelled on real ones.
  const FW_TYPES = [
    { id: 'peony', name: 'Peony', tip: 'A round ball of coloured stars' },
    { id: 'chrysanthemum', name: 'Chrysanthemum', short: 'Mum', tip: 'A ball of stars with long glittering tails' },
    { id: 'willow', name: 'Willow', tip: 'Golden trails that droop down like a willow tree' },
    { id: 'palm', name: 'Palm', tip: 'A few thick fronds, like a palm tree' },
    { id: 'ring', name: 'Ring', tip: 'A flat ring of stars' },
    { id: 'crossette', name: 'Crossette', tip: 'Stars that split into crosses' },
    { id: 'strobe', name: 'Strobe', tip: 'Twinkling white lights that blink' },
    { id: 'crackle', name: 'Crackle', tip: 'Gold sparks that pop and crackle' },
  ];
  const FW_BY_ID = Object.fromEntries(FW_TYPES.map((t) => [t.id, t]));
  const DRUM_FW = { // default firework and burst height (0 = top, 1 = bottom)
    kick: ['peony', 0.66], heavykick: ['palm', 0.66], kick808: ['willow', 0.6],
    snare: ['ring', 0.48], snaresoft: ['ring', 0.5], rim: ['crackle', 0.52], clap: ['crackle', 0.46], snap: ['crackle', 0.5],
    hat: ['strobe', 0.3], pedalhat: ['strobe', 0.34], openhat: ['strobe', 0.26],
    crash: ['chrysanthemum', 0.2], splash: ['crossette', 0.24], ride: ['strobe', 0.22],
    shaker: ['crackle', 0.36], tambourine: ['crackle', 0.34], chime: ['crossette', 0.18], triangle: ['strobe', 0.16],
    cowbell: ['ring', 0.4], claves: ['crackle', 0.42], woodblock: ['crackle', 0.44],
    tomhi: ['peony', 0.38], tommid: ['peony', 0.46], tomlo: ['peony', 0.56],
    tablate: ['crackle', 0.4], tablana: ['ring', 0.44], tablatun: ['palm', 0.52], tablaghe: ['palm', 0.62],
    bongo: ['ring', 0.38], conga: ['peony', 0.46], congalo: ['palm', 0.56],
  };
  const FAMILY_FW = {
    'Keys': 'peony', 'Mallets & Bells': 'crossette', 'Guitars & Bass': 'chrysanthemum', 'Strings': 'willow',
    'Woodwinds': 'ring', 'Brass': 'palm', 'Synths & Pads': 'strobe',
  };
  const GROUP_COLOR = { 'Drum Kit': '#ff8a3d', 'Cymbals & Hats': '#ffd23f', 'Shakers & Bells': '#7ee081', 'World Drums': '#ff5fb7' };
  function fwTypeFor(id) {
    const v = SongMaker.visuals['fw:' + id];
    if (FW_BY_ID[v]) return v;
    if (DRUM_FW[id]) return DRUM_FW[id][0];
    const inst = SM.INSTRUMENT_BY_ID[id];
    if (inst && /bass|tuba/i.test(inst.name)) return 'palm';
    return (inst && FAMILY_FW[inst.family]) || 'peony';
  }
  // Real firework colours (each comes from a different metal salt in a real shell), plus rainbow.
  const FW_COLORS = [
    { id: 'red', name: 'Red', hex: '#ff2a3d' },
    { id: 'orange', name: 'Orange', hex: '#ff8a1f' },
    { id: 'gold', name: 'Gold', hex: '#ffc23a' },
    { id: 'green', name: 'Green', hex: '#2fe36a' },
    { id: 'blue', name: 'Blue', hex: '#2f6bff' },
    { id: 'purple', name: 'Purple', hex: '#a845ff' },
    { id: 'pink', name: 'Pink', hex: '#ff4fb8' },
    { id: 'silver', name: 'Silver', hex: '#dfe6ff' },
    { id: 'rainbow', name: 'Rainbow', hex: 'rainbow' },
  ];
  const RAINBOW = ['#ff2a3d', '#ff8a1f', '#ffd23a', '#2fe36a', '#2fa8ff', '#5b5bff', '#c04bff', '#ff4fb8'];
  function chosenColor(id) {
    const c = FW_COLORS.find((x) => x.id === SongMaker.visuals['fwc:' + id]);
    return c ? c.hex : null;
  }
  function fwColorFor(id) { return chosenColor(id) || soundColor(id); }
  function soundColor(id) {
    const drum = SM.DRUM_BY_ID[id];
    if (drum) return GROUP_COLOR[drum.group] || '#ff8a3d';
    const inst = SM.INSTRUMENT_BY_ID[id];
    return inst ? inst.color : '#ff5fb7';
  }
  // Brighter version of a colour, so stars glow against the night.
  function glow(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
    return 'rgb(' + c.join(',') + ')';
  }

  let sparks = [], rockets = [], flashes = [], fwList = [];
  const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 1000; return h / 1000; };
  const GOLD = '#ffc85a', WHITE = '#fff8e0';

  function fwInfo(it) {
    const bar = Math.min(SongMaker.stepsPerBar || 8, SongMaker.totalSteps || 8);
    const x = W * (0.08 + 0.84 * ((it.s % bar) + 0.5) / bar) + (hash(it.id) - 0.5) * W * 0.05;
    const type = fwTypeFor(it.id);
    if (SM.DRUM_BY_ID[it.id]) return { x, y: H * (DRUM_FW[it.id] || ['', 0.5])[1], type, color: fwColorFor(it.id), custom: !!chosenColor(it.id), it };
    return { x, y: H * (0.6 - 0.48 * (it.pitch === null ? 0.5 : it.pitch)), type, color: fwColorFor(it.id), custom: !!chosenColor(it.id), it };
  }
  function fwStep(step) {
    fwList = items();
    const total = SongMaker.totalSteps || 1;
    const stepMs = SongMaker.stepDuration() * 1000;
    const lead = Math.max(1, Math.min(total - 1, Math.round(700 / stepMs)));
    for (const it of fwList) {
      if (it.s === step) burst(fwInfo(it));
      if (it.s === (step + lead) % total) {
        const f = fwInfo(it);
        rockets.push({ x0: f.x + (hash(it.id + 'r') - 0.5) * W * 0.06, x: f.x, y: f.y, t0: performance.now(), dur: lead * stepMs, px: null, py: null });
      }
    }
  }

  // How big each kind of burst spreads. When bursts go off together, bigger ones are drawn
  // behind smaller ones (like the train pictures), so the small ones stay visible in front.
  const FW_SPREAD = { palm: 6, chrysanthemum: 5, peony: 5, willow: 4, ring: 4, crossette: 3, strobe: 2, crackle: 1 };
  let curRank = 0;
  function star(o) {
    sparks.push(Object.assign({ rank: curRank, age: 0, life: 1.2, size: 2.4, drag: 2.0, grav: 0.12, color: WHITE, tail: 0, hist: null, blink: 0, split: 0, crackle: 0, shed: 0 }, o));
  }
  function burst(f) {
    rockets = rockets.filter((r) => Math.abs(r.x - f.x) > 1 || Math.abs(r.y - f.y) > 1);
    const U = Math.min(H, W) * 0.9;
    const { x, y, color } = f;
    const rainbow = color === 'rainbow';
    const base = rainbow ? '#ffffff' : glow(color, 0.35);
    const pick = () => rainbow ? glow(RAINBOW[Math.floor(Math.random() * RAINBOW.length)], 0.25) : base;
    // Willow, strobe and crackle are gold or white by default, but take the colour if one was picked.
    const tint = (classic) => f.custom ? pick() : classic;
    const len = f.it.len || 1, bouncy = f.it.a === 'b';
    const lifeK = bouncy ? 0.6 : 1 + Math.min(1.5, (len - 1) * 0.2); // long notes linger, bouncy ones are quick
    const ring = (n, fn) => { for (let i = 0; i < n; i++) fn((i / n) * Math.PI * 2 + Math.random() * 0.15, i); };
    // a sphere seen from the side: random directions with more stars near the edge
    const sphere = (n, fn) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - Math.pow(Math.random(), 2)); fn(Math.cos(a) * r, Math.sin(a) * r, i); } };
    curRank = FW_SPREAD[f.type] || 3;
    switch (f.type) {
      case 'peony':
        sphere(90, (dx, dy) => star({ x, y, vx: dx * U * 0.55, vy: dy * U * 0.55, life: 1.3 * lifeK, size: 2.8, color: pick(), drag: 1.8 }));
        break;
      case 'chrysanthemum':
        sphere(80, (dx, dy, i) => star({ x, y, vx: dx * U * 0.6, vy: dy * U * 0.6, life: 1.7 * lifeK, size: 2.2, color: i % 3 ? pick() : WHITE, drag: 1.6, tail: 9, shed: 0.15 }));
        break;
      case 'willow':
        sphere(70, (dx, dy) => star({ x, y, vx: dx * U * 0.42, vy: dy * U * 0.42, life: 3.0 * lifeK, size: 1.8, color: tint(GOLD), drag: 2.6, grav: 0.2, tail: 22 }));
        break;
      case 'palm':
        ring(8, (a) => star({ x, y, vx: Math.cos(a) * U * 0.62, vy: Math.sin(a) * U * 0.62 - U * 0.05, life: 1.9 * lifeK, size: 4.5, color: pick(), drag: 1.5, grav: 0.22, tail: 16, shed: 0.6 }));
        break;
      case 'ring': {
        const tilt = Math.random() * Math.PI, squash = 0.35 + Math.random() * 0.3;
        ring(56, (a) => {
          const rx = Math.cos(a), ry = Math.sin(a) * squash;
          star({ x, y, vx: (rx * Math.cos(tilt) - ry * Math.sin(tilt)) * U * 0.5, vy: (rx * Math.sin(tilt) + ry * Math.cos(tilt)) * U * 0.5, life: 1.3 * lifeK, size: 2.8, color: pick(), drag: 1.7 });
        });
        break;
      }
      case 'crossette':
        ring(10, (a) => star({ x, y, vx: Math.cos(a) * U * 0.42, vy: Math.sin(a) * U * 0.42, life: 0.55, size: 3, color: pick(), drag: 1.2, tail: 6, split: 1, lifeK }));
        break;
      case 'strobe':
        sphere(55, (dx, dy) => star({ x, y, vx: dx * U * 0.38, vy: dy * U * 0.38, life: 2.0 * lifeK, size: 2.6, color: tint(WHITE), drag: 2.4, grav: 0.06, blink: 8 + Math.random() * 8 }));
        break;
      case 'crackle':
        sphere(50, (dx, dy) => star({ x, y, vx: dx * U * 0.4, vy: dy * U * 0.4, life: (0.45 + Math.random() * 0.35) * lifeK, size: 2.2, color: tint(GOLD), drag: 2.2, crackle: 1 }));
        break;
    }
    flashes.push({ x, y, color: pick(), age: 0, r: U * (f.type === 'palm' || f.type === 'peony' ? 0.07 : 0.05) });
  }

  // Fireworks are drawn on their own layer that fades a little each frame, which leaves trails.
  let fwCanvas = null, fwCtx = null, skyline = null, skylineW = 0, lastFw = 0;
  function buildSkyline() {
    skyline = []; skylineW = W;
    let x = 0;
    while (x < W) {
      const w = 30 + Math.random() * 60, h = H * (0.06 + Math.random() * 0.12);
      const lit = [];
      for (let i = 0; i < 6; i++) lit.push([Math.random(), Math.random()]);
      skyline.push({ x, w, h, lit }); x += w + 2;
    }
  }
  function fireworks(g) {
    const now = performance.now();
    const dt = Math.min(0.05, (now - (lastFw || now)) / 1000); lastFw = now;
    const dpr = canvas.width / W;
    if (!fwCanvas || fwCanvas.width !== canvas.width || fwCanvas.height !== canvas.height) {
      fwCanvas = document.createElement('canvas'); fwCanvas.width = canvas.width; fwCanvas.height = canvas.height;
      fwCtx = fwCanvas.getContext('2d');
    }
    const f = fwCtx;
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    // fade what was drawn before, so moving stars leave glowing trails
    f.globalCompositeOperation = 'destination-out';
    f.fillStyle = 'rgba(0,0,0,' + Math.min(1, dt * 9).toFixed(3) + ')';
    f.fillRect(0, 0, W, H);
    f.globalCompositeOperation = 'lighter';
    f.lineCap = 'round';

    // rockets climbing to where they will burst, with a little spark trail
    rockets = rockets.filter((r) => now - r.t0 < r.dur + 150);
    for (const r of rockets) {
      const t = Math.min(1, (now - r.t0) / r.dur), e = 1 - Math.pow(1 - t, 2.2);
      const x = r.x0 + (r.x - r.x0) * e, y = H + (r.y - H) * e;
      if (r.px !== null) {
        f.strokeStyle = GOLD; f.globalAlpha = 0.9; f.lineWidth = 2.5;
        f.beginPath(); f.moveTo(r.px, r.py); f.lineTo(x, y); f.stroke();
      }
      if (Math.random() < 0.6) star({ rank: 0, x, y, vx: (Math.random() - 0.5) * 30, vy: 20 + Math.random() * 30, life: 0.35, size: 1.4, color: GOLD, drag: 3 });
      r.px = x; r.py = y;
    }
    // stars
    const U = Math.min(H, W) * 0.9;
    const born = [];
    sparks.sort((a, b) => b.rank - a.rank); // biggest bursts first = furthest back
    f.globalCompositeOperation = 'source-over';
    sparks = sparks.filter((p) => {
      p.age += dt;
      if (p.age >= p.life) {
        if (p.split) { // crossette: split into a cross of four
          const sp = Math.hypot(p.vx, p.vy) * 0.9 + U * 0.15, base = Math.atan2(p.vy, p.vx) + Math.PI / 4;
          for (let k = 0; k < 4; k++) {
            const a = base + k * Math.PI / 2;
            born.push({ rank: p.rank, x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.8 * (p.lifeK || 1), size: 2.2, color: p.color, drag: 2, tail: 5 });
          }
        }
        if (p.crackle) for (let k = 0; k < 4; k++) {
          const a = Math.random() * Math.PI * 2, sp = U * (0.1 + Math.random() * 0.2);
          born.push({ rank: p.rank, x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.12 + Math.random() * 0.12, size: 1.6, color: WHITE, drag: 4, grav: 0 });
        }
        return false;
      }
      const ox = p.x, oy = p.y;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k + p.grav * U * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      let a = 1 - p.age / p.life;
      a = a * a * (3 - 2 * a); // ease out
      if (p.blink) a *= Math.sin(p.age * p.blink * Math.PI * 2 + p.x) > 0.2 ? 1 : 0.05;
      if (p.shed && Math.random() < p.shed) born.push({ rank: p.rank, x: p.x, y: p.y, vx: 0, vy: U * 0.05, life: 0.5, size: 1.2, color: GOLD, drag: 3, grav: 0.1 });
      if (p.tail) {
        p.hist = p.hist || [];
        p.hist.push(ox, oy);
        if (p.hist.length > p.tail * 2) p.hist.splice(0, 2);
        f.globalAlpha = a * 0.5; f.strokeStyle = p.color; f.lineWidth = p.size * 0.7;
        f.beginPath(); f.moveTo(p.hist[0], p.hist[1]);
        for (let i = 2; i < p.hist.length; i += 2) f.lineTo(p.hist[i], p.hist[i + 1]);
        f.lineTo(p.x, p.y); f.stroke();
      }
      f.globalAlpha = a; f.strokeStyle = p.color; f.lineWidth = p.size;
      f.beginPath(); f.moveTo(ox, oy); f.lineTo(p.x, p.y); f.stroke();
      return true;
    });
    born.forEach(star);
    f.globalCompositeOperation = 'lighter';
    // the bright flash in the middle of each burst
    flashes = flashes.filter((fl) => fl.age < 0.25);
    for (const fl of flashes) {
      fl.age += dt;
      const a = 1 - fl.age / 0.25;
      const grd = f.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, fl.r);
      grd.addColorStop(0, 'rgba(255,255,255,' + (0.55 * a).toFixed(3) + ')');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      f.globalAlpha = 1; f.fillStyle = grd;
      f.beginPath(); f.arc(fl.x, fl.y, fl.r, 0, 7); f.fill();
    }
    f.globalAlpha = 1; f.globalCompositeOperation = 'source-over';

    // night sky, then the fireworks layer, then the city in front
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#050822'); sky.addColorStop(1, '#241a52');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const rnd = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
    g.fillStyle = 'rgba(255,255,255,.6)';
    for (let i = 0; i < 70; i++) g.fillRect(rnd(i) * W, rnd(i + 99) * H * 0.75, 1.5, 1.5);
    g.drawImage(fwCanvas, 0, 0, W, H);
    if (!skyline || skylineW !== W) buildSkyline();
    for (const b of skyline) {
      g.fillStyle = '#0d0a24'; g.fillRect(b.x, H - b.h, b.w, b.h);
      g.fillStyle = '#ffd166';
      for (const [u, v] of b.lit) g.fillRect(b.x + 6 + u * (b.w - 14), H - b.h + 8 + v * (b.h - 20), 5, 6);
    }
    if (!SongMaker.playing) {
      g.fillStyle = 'rgba(255,255,255,.92)';
      const msg = items().length ? 'Press ▶ to start the fireworks!' : 'Paint some notes, then come back for fireworks!';
      g.font = '600 18px Fredoka, system-ui, sans-serif';
      const w = Math.min(W - 40, g.measureText(msg).width + 40);
      roundRect(g, W / 2 - w / 2, H * 0.4, w, 56, 18); g.fill();
      g.fillStyle = '#2b2550'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(msg, W / 2, H * 0.4 + 28);
      rockets = [];
    }
  }

  // Small still pictures of each firework type for the picker.
  function fwThumb(type, color, custom) {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#0b0f30'; g.fillRect(0, 0, 96, 96);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    const cx = 48, cy = 44, rb = color === 'rainbow';
    let ci = 0;
    const colF = () => rb ? RAINBOW[(ci++) % RAINBOW.length] : glow(color, 0.35);
    const tintF = (classic) => custom ? colF() : classic;
    const line = (x1, y1, x2, y2, w, c2, a) => { g.globalAlpha = a; g.strokeStyle = c2; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const dot = (x, y, r, c2, a) => { g.globalAlpha = a; g.fillStyle = c2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      if (type === 'peony') dot(cx + ca * 30, cy + sa * 30, 2.6, colF(), 1), dot(cx + ca * 18, cy + sa * 18, 2, colF(), 0.7);
      if (type === 'chrysanthemum') line(cx + ca * 8, cy + sa * 8, cx + ca * 32, cy + sa * 32, 1.6, i % 3 ? colF() : WHITE, 0.9);
      if (type === 'willow') { g.globalAlpha = 0.85; g.strokeStyle = tintF(GOLD); g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + ca * 26, cy + sa * 26 - 4, cx + ca * 30, cy + sa * 22 + 26); g.stroke(); }
      if (type === 'strobe' && i % 2 === 0) dot(cx + ca * (12 + (i * 7) % 20), cy + sa * (12 + (i * 11) % 20), 2.4, tintF(WHITE), i % 4 ? 1 : 0.3);
      if (type === 'crackle') dot(cx + ca * (10 + (i * 13) % 22), cy + sa * (10 + (i * 5) % 22), 1.6, i % 2 ? tintF(GOLD) : WHITE, 1);
    }
    if (type === 'palm') for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
      g.globalAlpha = 1; g.strokeStyle = colF(); g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx, cy);
      g.quadraticCurveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24 - 6, cx + Math.cos(a) * 34, cy + Math.sin(a) * 26 + 14); g.stroke();
    }
    if (type === 'ring') for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; dot(cx + Math.cos(a) * 32, cy + Math.sin(a) * 14, 2.2, colF(), 1); }
    if (type === 'crossette') for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, px = cx + Math.cos(a) * 22, py = cy + Math.sin(a) * 22;
      line(cx, cy, px, py, 1.6, colF(), 0.6);
      for (let k = 0; k < 4; k++) { const b = a + Math.PI / 4 + k * Math.PI / 2; line(px, py, px + Math.cos(b) * 9, py + Math.sin(b) * 9, 1.6, colF(), 1); }
    }
    return c;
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
      if (modeName() === 'fireworks') {
        const curFw = fwTypeFor(id);
        const boom = (type) => {
          sparks = sparks.filter(() => false);
          burst({ x: W / 2, y: H * 0.42, type, color: fwColorFor(id), custom: !!chosenColor(id), it: { len: 1 } });
        };
        const fillTypes = () => {
          strip.textContent = '';
          const cur = fwTypeFor(id);
          FW_TYPES.forEach((t) => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'pic fw-pic' + (t.id === cur ? ' on' : '');
            b.title = t.name + ': ' + t.tip; b.setAttribute('aria-label', t.name);
            b.appendChild(fwThumb(t.id, fwColorFor(id), !!chosenColor(id)));
            const lab = document.createElement('span'); lab.textContent = t.short || t.name; b.appendChild(lab);
            b.addEventListener('click', () => {
              SongMaker.setVisual('fw:' + id, t.id);
              strip.querySelectorAll('.pic').forEach((x) => x.classList.toggle('on', x === b));
              boom(t.id); // show it right away
            });
            strip.appendChild(b);
          });
        };
        fillTypes();
        // colour swatches: the sound's own colour first, then real firework colours
        const colors = document.createElement('div'); colors.className = 'fw-colors';
        const cur = SongMaker.visuals['fwc:' + id] || '';
        [{ id: '', name: 'Its own color', hex: soundColor(id) }].concat(FW_COLORS).forEach((c) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'fw-swatch' + (c.id === cur ? ' on' : '') + (c.id === '' ? ' own' : '') + (c.id === 'rainbow' ? ' rainbow' : '');
          b.title = c.name; b.setAttribute('aria-label', c.name + ' fireworks');
          if (c.id !== 'rainbow') b.style.background = c.hex;
          b.addEventListener('click', () => {
            SongMaker.setVisual('fwc:' + id, c.id);
            colors.querySelectorAll('.fw-swatch').forEach((x) => x.classList.toggle('on', x === b));
            fillTypes();
            boom(fwTypeFor(id));
          });
          colors.appendChild(b);
        });
        const col = document.createElement('div'); col.className = 'fw-choices';
        col.append(strip, colors);
        row.append(head, col);
        list.appendChild(row);
        return;
      }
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
    if (modeName() === 'fireworks') {
      usedSounds().forEach((id) => {
        SongMaker.setVisual('fw:' + id, FW_TYPES[Math.floor(Math.random() * FW_TYPES.length)].id);
        SongMaker.setVisual('fwc:' + id, Math.random() < 0.3 ? '' : FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)].id);
      });
      if (!$('#watch-panel').hidden) buildPanel();
      return;
    }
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
    syncModeUI();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function syncModeUI() {
    const fw = modeName() === 'fireworks';
    $('#watch-mode').textContent = fw ? '🚂 Train' : '🎆 Fireworks';
    $('#watch-mode').title = fw ? 'Switch to the train window' : 'Switch to a fireworks show';
    $('#watch-scene').hidden = fw;
    $('#watch-scene').textContent = SCENES[sceneName()].label;
    $('.watch-title').textContent = fw ? '🎆 Fireworks show!' : '🚂 Look out the window!';
    $('#watch').classList.toggle('fw', fw);
    $('#watch-pics').lastChild.textContent = fw ? 'Pick fireworks' : 'Pictures';
    $('.watch-panel-head b').textContent = fw ? '🎆 Pick a firework for each sound' : '🎨 Pick a picture for each sound';
    if (!$('#watch-panel').hidden) buildPanel();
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
    $('#watch-mode').addEventListener('click', () => {
      SongMaker.setVisual('_mode', modeName() === 'fireworks' ? 'train' : 'fireworks');
      sparks = []; rockets = []; flashes = [];
      syncModeUI();
    });
    document.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') hide(); });
  };
  SM.isWatching = () => open;
})();
