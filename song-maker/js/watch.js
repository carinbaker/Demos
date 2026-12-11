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
  // Left to right follows the beat (like the grid), higher notes burst higher in the sky.
  const DRUM_FW = {
    kick: ['big', 0.72], heavykick: ['big', 0.75], kick808: ['big', 0.7],
    snare: ['ring', 0.5], snaresoft: ['ring', 0.52], rim: ['crackle', 0.55], clap: ['crackle', 0.48], snap: ['crackle', 0.5],
    hat: ['sparkle', 0.3], pedalhat: ['sparkle', 0.34], openhat: ['sparkle', 0.28],
    crash: ['willow', 0.22], splash: ['willow', 0.26], ride: ['sparkle', 0.24],
    shaker: ['sparkle', 0.38], tambourine: ['sparkle', 0.36], chime: ['willow', 0.2], triangle: ['sparkle', 0.18],
    cowbell: ['ring', 0.42], claves: ['crackle', 0.44], woodblock: ['crackle', 0.46],
    tomhi: ['ring', 0.4], tommid: ['ring', 0.5], tomlo: ['ring', 0.6],
    tablate: ['crackle', 0.42], tablana: ['ring', 0.45], tablatun: ['ring', 0.55], tablaghe: ['big', 0.65],
    bongo: ['ring', 0.4], conga: ['ring', 0.48], congalo: ['ring', 0.58],
  };
  const GROUP_COLOR = { 'Drum Kit': '#ff9f1c', 'Cymbals & Hats': '#ffd60a', 'Shakers & Bells': '#7ed957', 'World Drums': '#f15bb5' };
  let sparks = [], rockets = [], flashes = [], fwList = [], fwListAt = -1;
  const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 1000; return h / 1000; };

  function fwInfo(it) {
    const bar = Math.min(SongMaker.stepsPerBar || 8, SongMaker.totalSteps || 8);
    const drum = SM.DRUM_BY_ID[it.id];
    const x = W * (0.08 + 0.84 * ((it.s % bar) + 0.5) / bar) + (hash(it.id) - 0.5) * W * 0.04;
    if (drum) {
      const [style, yy] = DRUM_FW[it.id] || ['ring', 0.5];
      return { x, y: H * yy, style, color: GROUP_COLOR[drum.group] || '#ff9f1c' };
    }
    const style = it.len > 1 ? 'willow' : it.a === 'b' ? 'crackle' : 'ring';
    return { x, y: H * (0.62 - 0.5 * (it.pitch === null ? 0.5 : it.pitch)), style, color: it.color };
  }
  function fwStep(step) {
    if (fwListAt !== performance.now()) { fwList = items(); fwListAt = performance.now(); }
    const total = SongMaker.totalSteps || 1;
    const stepMs = SongMaker.stepDuration() * 1000;
    const lead = Math.max(1, Math.min(total - 1, Math.round(650 / stepMs)));
    for (const it of fwList) {
      if (it.s === step) burst(it);
      if (it.s === (step + lead) % total) {
        const f = fwInfo(it);
        rockets.push({ x0: f.x + (hash(it.id + 'r') - 0.5) * W * 0.06, x: f.x, y: f.y, color: f.color, t0: performance.now(), dur: lead * stepMs });
      }
    }
  }
  function burst(it) {
    const f = fwInfo(it);
    rockets = rockets.filter((r) => Math.abs(r.x - f.x) > 1 || Math.abs(r.y - f.y) > 1);
    const U = Math.min(H, W);
    const n = { ring: 48, big: 80, sparkle: 28, crackle: 32, willow: 56 }[f.style];
    const speed = { ring: 0.32, big: 0.42, sparkle: 0.45, crackle: 0.28, willow: 0.22 }[f.style] * U;
    const life = { ring: 1.1, big: 1.4, sparkle: 0.55, crackle: 0.7, willow: 2.2 }[f.style];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const v = speed * (f.style === 'sparkle' || f.style === 'crackle' ? 0.4 + Math.random() * 0.6 : 0.85 + Math.random() * 0.15);
      sparks.push({
        x: f.x, y: f.y, px: f.x, py: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life, age: 0, color: f.style === 'sparkle' || (f.style === 'willow' && i % 2) ? '#fff6c2' : f.color,
        size: f.style === 'big' ? 4 : f.style === 'sparkle' ? 2.2 : 3, drag: f.style === 'willow' ? 1.6 : 2.4,
        grav: f.style === 'willow' ? 0.18 * U : 0.1 * U, twinkle: f.style === 'crackle' || f.style === 'sparkle',
      });
    }
    flashes.push({ x: f.x, y: f.y, pic: it.pic, color: f.color, age: 0, size: U * 0.11 * (f.style === 'big' ? 1.3 : 1) });
  }

  let skyline = null, skylineW = 0, lastFw = 0;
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
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#070b2a'); sky.addColorStop(1, '#2a1f5c');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.7)';
    const rnd = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 70; i++) g.fillRect(rnd(i) * W, rnd(i + 99) * H * 0.75, 1.5, 1.5);

    g.globalCompositeOperation = 'lighter';
    // rockets climbing to where they will burst
    rockets = rockets.filter((r) => now - r.t0 < r.dur + 200);
    for (const r of rockets) {
      const t = Math.min(1, (now - r.t0) / r.dur), e = 1 - Math.pow(1 - t, 2);
      const x = r.x0 + (r.x - r.x0) * e, y = H + (r.y - H) * e;
      g.strokeStyle = r.color; g.lineWidth = 3; g.globalAlpha = 0.9;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - (r.x - r.x0) * 0.04, y + 26); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
    }
    // sparks
    sparks = sparks.filter((p) => p.age < p.life);
    for (const p of sparks) {
      p.age += dt; p.px = p.x; p.py = p.y;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k + p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      let a = 1 - p.age / p.life;
      if (p.twinkle) a *= 0.5 + 0.5 * Math.sin(p.age * 60 + p.x);
      g.globalAlpha = Math.max(0, a);
      g.strokeStyle = p.color; g.lineWidth = p.size;
      g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    // each sound's picture pops out of the middle of its burst
    flashes = flashes.filter((f) => f.age < 0.7);
    for (const f of flashes) {
      f.age += dt;
      const a = 1 - f.age / 0.7, s = f.size * (0.6 + f.age);
      g.globalAlpha = a;
      if (f.pic.e === 'pole') { g.fillStyle = f.color; g.beginPath(); g.arc(f.x, f.y, s * 0.3, 0, 7); g.fill(); }
      else g.drawImage(sprite(f.pic.e), f.x - s / 2, f.y - s / 2, s, s);
    }
    g.globalAlpha = 1;
    // a city skyline watching the show
    if (!skyline || skylineW !== W) buildSkyline();
    for (const b of skyline) {
      g.fillStyle = '#120e2e'; g.fillRect(b.x, H - b.h, b.w, b.h);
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
      sparks = []; rockets = [];
    }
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
