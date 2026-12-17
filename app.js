/* KDM+ Busan 6기 Rolling Paper — app */
(() => {
  'use strict';

  const D = window.ROLLING;
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const pad2 = (n) => String(n).padStart(2, '0');

  const CUR_COLORS = ['#094EE3', '#E8503A', '#F2792B', '#2E9E6A', '#7A3E6A', '#D9468A', '#1FA9C9', '#C88A12', '#3C4048', '#0E8C8C', '#9C4FD6', '#B43C3C', '#4F7A28', '#8A5A44', '#5E6B78'];
  const NOTE = { yellow: '#FFE27A', peach: '#FFC6B5', mint: '#BFEBDD', sky: '#C3E2F5', lilac: '#DCD0F2', apricot: '#FFD3A3' };
  const NOTE_LIST = Object.values(NOTE);
  const noteColor = (msg, i) => NOTE[msg.color] || (/^#/.test(msg.color || '') ? msg.color : NOTE_LIST[hash(msg.from + i) % NOTE_LIST.length]);

  const members = (D.members || []).map((m) => ({ ...m, messages: (m.messages || []).filter((x) => x && x.text) }));
  const writers = [...new Set([...(D.writers || []), ...members.flatMap((m) => m.messages.map((x) => x.from))])].filter(Boolean);
  const writerColor = (name) => { const i = writers.indexOf(name); return CUR_COLORS[(i >= 0 ? i : hash(name)) % CUR_COLORS.length]; };
  const totalNotes = members.reduce((a, m) => a + m.messages.length, 0);
  const byId = (id) => members.find((m) => m.id === id);
  const frameNo = (m) => pad2(members.indexOf(m) + 1);

  const ICON_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const ICON_OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.6-1.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICON_PTR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z" fill="currentColor"/></svg>';

  /* ------------------------------------------------------------------
     Cursor: a named multiplayer pointer that travels on curved paths
     ------------------------------------------------------------------ */
  class Cursor {
    constructor(name, color, layer) {
      this.el = document.createElement('div');
      this.el.className = 'cur';
      this.el.style.setProperty('--c', color);
      this.el.innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z" fill="${color}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><span>${esc(name)}</span>`;
      layer.appendChild(this.el);
      this.x = 0; this.y = 0; this.dead = false; this.seq = 0;
      this.job = Promise.resolve();
    }
    set(x, y) { this.x = x; this.y = y; this.el.style.transform = `translate3d(${x}px,${y}px,0)`; }
    to(x, y, dur = 700, opt = {}) {
      const id = ++this.seq;
      if (reduce || dur <= 0) { this.set(x, y); return Promise.resolve(); }
      const x0 = this.x, y0 = this.y, dx = x - x0, dy = y - y0;
      const len = Math.hypot(dx, dy) || 1, bend = (opt.bend ?? rand(-0.22, 0.22)) * len;
      const cx = x0 + dx / 2 + (-dy / len) * bend, cy = y0 + dy / 2 + (dx / len) * bend;
      return tween(dur, (p) => {
        if (this.dead || id !== this.seq) return;
        const u = 1 - p;
        this.set(u * u * x0 + 2 * u * p * cx + p * p * x, u * u * y0 + 2 * u * p * cy + p * p * y);
      }, opt.curve || ease);
    }
    press(on) { this.el.classList.toggle('press', on); }
    remove() { this.dead = true; this.el.remove(); }
  }

  function tween(dur, fn, curve = ease) {
    if (reduce) { fn(1); return Promise.resolve(); }
    return new Promise((res) => {
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        fn(curve(p));
        if (p < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }

  const div = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };

  /* ------------------------------------------------------------------
     Intro — 7기 cursors build the board in front of you
     ------------------------------------------------------------------ */
  let introDone = true;
  async function playIntro() {
    const root = $('#intro');
    const stage = $('.ig-stage', root), layer = $('.ig-cursors', root);
    const pct = $('.ig-pct', root), status = $('.ig-text', root);
    stage.innerHTML = ''; layer.innerHTML = '';
    root.hidden = false; root.classList.remove('out');
    document.body.classList.add('intro-on');
    document.body.classList.remove('ready');
    introDone = false;
    stopSwarm();

    const cursors = [];
    let shown = 0;
    const progress = (v) => { shown = Math.max(shown, Math.round(v)); pct.textContent = Math.min(100, shown); };

    const finish = () => {
      if (introDone) return;
      introDone = true;
      try { sessionStorage.setItem('rp-intro', '1'); } catch (e) {}
      removeEventListener('keydown', onKey);
      progress(100);
      root.classList.add('out');
      document.body.classList.remove('intro-on');
      revealHome();
      setTimeout(() => { cursors.forEach((c) => c.remove()); root.hidden = true; root.classList.remove('out'); }, 800);
    };
    const onKey = (e) => { if (e.key === 'Escape') finish(); };
    addEventListener('keydown', onKey);
    $('.ig-skip', root).onclick = finish;

    if (reduce) { finish(); return; }

    const W = innerWidth, H = innerHeight, mobile = W < 640;
    const sw = Math.min(W - (mobile ? 28 : 80), 1000);
    const pad = mobile ? 18 : 34;
    const fs = Math.min(mobile ? 40 : 76, sw / 8.2);
    const head = fs * 1.15 + 40;
    const n = Math.max(1, members.length);
    const cols = mobile ? 3 : Math.min(6, n), rows = Math.ceil(n / cols);
    const gap = mobile ? 10 : 16;
    const tw = (sw - pad * 2 - gap * (cols - 1)) / cols;
    const maxSh = Math.min(H - (mobile ? 170 : 190), mobile ? 640 : 620);
    const th = Math.max(40, Math.min(tw * 0.92, (maxSh - pad * 2 - head - gap * (rows - 1)) / rows));
    const sh = Math.min(maxSh, pad * 2 + head + rows * th + gap * (rows - 1));
    const sx = (W - sw) / 2, sy = Math.max(mobile ? 64 : 70, (H - 70 - sh) / 2 + 10);

    let names = writers.slice(0, mobile ? 8 : 15);
    while (names.length < 4) names.push(['7기', 'KDM+', 'Busan', 'you'][names.length]);
    names.forEach((n) => {
      const c = new Cursor(n, writerColor(n), layer);
      const side = Math.floor(Math.random() * 4);
      c.set(side === 0 ? -60 : side === 1 ? W + 20 : rand(0, W), side === 2 ? -60 : side === 3 ? H + 20 : rand(0, H));
      cursors.push(c);
    });
    const alive = () => !introDone;

    // 1. swarm in
    status.textContent = `${names.length} collaborators joined`;
    await Promise.all(cursors.map((c) => c.to(sx + rand(0.08, 0.92) * sw, sy + rand(0.1, 0.9) * sh, rand(650, 1000))));
    if (!alive()) return;

    // 2. draw the main frame
    status.textContent = 'Drawing frame — 6기.board';
    const frame = div('ig-frame', '<span class="ig-frame-label">6기.board</span><span class="ig-frame-size"></span><i class="h tl"></i><i class="h tr"></i><i class="h bl"></i><i class="h br"></i>');
    frame.style.left = sx + 'px'; frame.style.top = sy + 'px';
    stage.appendChild(frame);
    const size = $('.ig-frame-size', frame);
    const lead = cursors[0];
    await lead.to(sx, sy, 420);
    if (!alive()) return;
    lead.press(true);
    await tween(820, (p) => {
      frame.style.width = sw * p + 'px'; frame.style.height = sh * p + 'px';
      size.textContent = `${Math.round(sw * p)} × ${Math.round(sh * p)}`;
      lead.set(sx + sw * p, sy + sh * p);
      progress(8 + 22 * p);
    });
    lead.press(false);
    frame.classList.add('done');
    if (!alive()) return;

    // 3. type title + 4. draw the 12 boards in parallel
    const title = div('ig-title');
    title.style.left = sx + pad + 'px'; title.style.top = sy + pad + 'px'; title.style.fontSize = fs + 'px';
    stage.appendChild(title);
    const sub = div('ig-sub', `KDM+ Busan · ${esc(D.from || '7기')} → ${esc(D.cohort || '6기')} · ${members.length} boards`);
    sub.style.left = sx + pad + 'px'; sub.style.top = sy + pad + fs * 1.15 + 6 + 'px';
    stage.appendChild(sub);

    const typer = cursors[1];
    const typeTask = (async () => {
      await typer.to(sx + pad + 4, sy + pad + fs * 0.9, 480);
      if (!alive()) return;
      status.textContent = 'Typing headline';
      const serif = 'Thank you,';
      const rest = D.cohort || '6기';
      const sEl = document.createElement('span'); sEl.className = 'serif';
      const tEl = document.createElement('span');
      title.append(sEl, tEl);
      const chars = [...serif].map((c) => [sEl, c]).concat([...rest].map((c) => [tEl, c]));
      for (const [el, ch] of chars) {
        if (!alive()) return;
        el.textContent += ch;
        typer.set(sx + pad + title.offsetWidth + 6, sy + pad + fs * 0.85);
        await sleep(ch === ' ' ? 40 : rand(45, 85));
      }
      title.classList.add('done');
      sub.classList.add('on');
    })();

    const gx = sx + pad, gy = sy + pad + head;
    const tiles = members.map((m, i) => ({
      m, x: gx + (i % cols) * (tw + gap), y: gy + Math.floor(i / cols) * (th + gap),
    }));
    const workers = cursors.slice(2).length ? cursors.slice(2) : [cursors[0]];
    let built = 0;
    const tileTasks = workers.map(async (c, wi) => {
      await sleep(wi * 90);
      for (let i = wi; i < tiles.length; i += workers.length) {
        if (!alive()) return;
        const t = tiles[i];
        const el = div('ig-tile', esc(t.m.name));
        el.style.left = t.x + 'px'; el.style.top = t.y + 'px';
        el.style.setProperty('--bg', NOTE_LIST[i % NOTE_LIST.length]);
        el.style.setProperty('--r', `${((hash(t.m.id) % 7) - 3) * 0.8}deg`);
        await c.to(t.x, t.y, rand(380, 520));
        if (!alive()) return;
        stage.appendChild(el);
        c.press(true);
        await tween(rand(300, 420), (p) => {
          el.style.width = tw * p + 'px'; el.style.height = th * p + 'px';
          c.set(t.x + tw * p, t.y + th * p);
        });
        c.press(false);
        void el.offsetWidth; el.classList.add('filled');
        built++;
        status.textContent = `Pinning boards ${built}/${tiles.length}`;
        progress(30 + (built / tiles.length) * 62);
      }
    });
    await Promise.all([typeTask, ...tileTasks]);
    if (!alive()) return;

    // 5. ready — cursors wave goodbye
    status.textContent = 'Ready. 수료 축하해요!';
    progress(100);
    await sleep(900);
    cursors.forEach((c, i) => c.to(i % 2 ? W + 80 : -80, rand(0, H), rand(600, 900)));
    await sleep(380);
    finish();
  }

  /* ------------------------------------------------------------------
     Home
     ------------------------------------------------------------------ */
  function renderHome() {
    $('#statBoards').textContent = members.length;
    $('#statNotes').textContent = totalNotes;
    $('#statWriters').textContent = writers.length;
    $('#frameCount').textContent = members.length;

    $('#frames').innerHTML = members.map((m, i) => {
      const minis = m.messages.slice(0, 4).map((msg, k) => {
        const pos = [[10, 12], [46, 8], [22, 44], [56, 40]][k];
        return `<i class="fc-mini" style="left:${pos[0]}%;top:${pos[1]}%;--bg:${noteColor(msg, k)};--r:${((hash(m.id + k) % 13) - 6)}deg"></i>`;
      }).join('');
      return `<li><a class="frame-card${isUnlocked(m.id) ? ' open' : ''}" href="#/m/${encodeURIComponent(m.id)}" style="--i:${i}" aria-label="${esc(m.name)}의 보드 열기, 편지 ${m.messages.length}장">
        <div class="fc-label mono"><span>Frame ${pad2(i + 1)}</span><span class="lock">${isUnlocked(m.id) ? ICON_OPEN + 'open' : ICON_LOCK}</span></div>
        <div class="fc-body">${minis}
          <div class="fc-veil"><span>${ICON_LOCK}생년월일로 열기</span></div>
        </div>
        <div class="fc-foot"><span class="fc-name">${esc(m.name)}${m.en ? `<span class="fc-en">${esc(m.en)}</span>` : ''}</span><span class="fc-count"><b>${m.messages.length}</b> notes</span></div>
      </a></li>`;
    }).join('');

    $('#footWriters').innerHTML = writers.map((w) => `<li style="--c:${writerColor(w)}">${ICON_PTR}${esc(w)}</li>`).join('');

    const pres = writers.slice(0, 5).map((w) => `<i style="--c:${writerColor(w)}" title="${esc(w)}">${esc([...w][w.length > 2 ? 1 : 0] || w[0])}</i>`).join('');
    $('.presence').innerHTML = pres + (writers.length > 5 ? `<i class="more">+${writers.length - 5}</i>` : '');
  }

  function revealHome() {
    setTimeout(() => document.body.classList.add('ready'), 40);
    startSwarm();
  }

  /* ------------------------------------------------------------------
     Swarm — every 7기 cursor wanders the page at random
     ------------------------------------------------------------------ */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // minimum-jerk profile: how a real hand moves a mouse (smooth start, smooth stop)
  const handEase = (p) => p * p * p * (10 - 15 * p + 6 * p * p);
  const swarm = { layer: null, list: [], map: new Map(), on: false, h: 0 };
  const POI = '.fc-body, #selTarget, .stats div, .hero-sub, .sec-head h2, .note:not(.pending), .bd-title, .foot-writers li, .foot-line, .back, #bdReplay, #replayIntro';
  const pageH = () => Math.max(document.body.offsetHeight, innerHeight);

  function sizeSwarm() {
    if (!swarm.layer) return;
    swarm.h = pageH();
    swarm.layer.style.height = swarm.h + 'px';
  }

  function initSwarm() {
    if (swarm.list.length) return;
    swarm.layer = $('#swarm');
    sizeSwarm();
    if ('ResizeObserver' in window) new ResizeObserver(sizeSwarm).observe(document.body);
    const pool = writers.length ? writers : ['7기'];
    pool.forEach((name, i) => {
      const c = new Cursor(name, writerColor(name), swarm.layer);
      c.busy = false; c.timer = 0;
      c.mood = rand(0.75, 1.3);            // some people move slower / faster
      c.roamer = i % 4 === 0;              // a few like to drift off screen
      // scattered over the whole page, some already off the edges
      const off = Math.random() < 0.3;
      c.set(off ? (Math.random() < 0.5 ? -90 : innerWidth + 30) : rand(20, innerWidth - 80), rand(60, swarm.h - 40));
      swarm.list.push(c); swarm.map.set(name, c);
    });
  }
  function startSwarm() {
    if (reduce) return;
    initSwarm();
    sizeSwarm();
    if (swarm.on) return;
    swarm.on = true;
    swarm.layer.classList.add('on');
    swarm.list.forEach((c) => { clearTimeout(c.timer); c.timer = setTimeout(() => wander(c), rand(200, 4000)); });
  }
  function stopSwarm() {
    swarm.on = false;
    if (swarm.layer) swarm.layer.classList.remove('on');
    swarm.list.forEach((c) => clearTimeout(c.timer));
  }

  // where to go next — in page coordinates, not the screen
  function pickTarget(c) {
    const W = innerWidth, H = swarm.h || pageH();
    const vTop = scrollY, vBot = scrollY + innerHeight;
    const xMin = 16, xMax = W - (W < 640 ? 70 : 90);
    const r = Math.random();
    // wander off the side of the screen for a while
    if (r < (c.roamer ? 0.35 : 0.1)) {
      return [Math.random() < 0.5 ? rand(-160, -70) : rand(W + 20, W + 120), clamp(c.y + rand(-260, 260), 40, H - 40)];
    }
    // drift above / below what you're looking at
    if (r < 0.32) return [rand(xMin, xMax), clamp(Math.random() < 0.5 ? vTop - rand(80, 500) : vBot + rand(40, 500), 40, H - 40)];
    // look at something on the page
    if (r < 0.62) {
      const els = [...document.querySelectorAll(POI)].filter((e) => e.getBoundingClientRect().width > 0);
      if (els.length) {
        const q = els[Math.floor(Math.random() * els.length)].getBoundingClientRect();
        return [clamp(q.left + q.width * rand(0.15, 0.85), xMin, xMax), clamp(q.top + scrollY + q.height * rand(0.2, 0.85), 40, H - 40)];
      }
    }
    // anywhere near the current view
    return [rand(xMin, xMax), clamp(rand(vTop - 120, vBot + 120), 40, H - 40)];
  }

  function wander(c) {
    if (!swarm.on) return;
    if (c.busy || document.hidden) { c.timer = setTimeout(() => wander(c), 1200); return; }
    const [x, y] = pickTarget(c);
    const dist = Math.hypot(x - c.x, y - c.y);
    // unhurried: ~0.18–0.35 px/ms, never a twitch
    const dur = clamp((dist / rand(0.18, 0.35)) * c.mood, 900, 4200);
    c.to(x, y, dur, { curve: handEase, bend: rand(-0.12, 0.12) });
    const id = c.seq;
    c.timer = setTimeout(() => {
      if (!swarm.on || c.busy || c.seq !== id) return;
      // settle: a tiny correction, like aiming at something
      if (Math.random() < 0.45) c.to(c.x + rand(-10, 10), c.y + rand(-8, 8), rand(380, 620), { curve: handEase, bend: 0 });
      if (Math.random() < 0.1) setTimeout(() => { c.press(true); setTimeout(() => c.press(false), 160); }, 500);
      // then linger, like someone reading
      c.timer = setTimeout(() => wander(c), rand(1800, 6500) * c.mood);
    }, dur);
  }
  function releaseCursor(c) {
    c.busy = false;
    clearTimeout(c.timer);
    if (swarm.on) c.timer = setTimeout(() => wander(c), rand(1200, 3000));
  }

  /* ------------------------------------------------------------------
     Lock
     ------------------------------------------------------------------ */
  const KEY = (id) => `rp-unlock-${id}`;
  function isUnlocked(id) { try { return sessionStorage.getItem(KEY(id)) === '1'; } catch (e) { return false; } }
  function setUnlocked(id) { try { sessionStorage.setItem(KEY(id), '1'); } catch (e) {} }

  let lockMember = null;
  let lastFocus = null;
  const pinInput = $('#pinInput');
  const pinWrap = $('.pin');
  const cells = [...document.querySelectorAll('.pin-cells i')];

  function paintPin() {
    const v = pinInput.value;
    cells.forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('on', i < v.length); c.classList.toggle('cur-cell', i === Math.min(v.length, 5) && document.activeElement === pinInput); });
    $('#lockSubmit').disabled = v.length !== 6;
  }

  function openLock(m) {
    lockMember = m;
    lastFocus = document.activeElement;
    $('#lockName').textContent = m.name;
    $('#lockFrame').textContent = `Frame ${frameNo(m)}`;
    $('#lockErr').textContent = '';
    pinWrap.classList.remove('err', 'ok');
    pinInput.value = '';
    paintPin();
    showOverlay($('#lock'));
    setTimeout(() => pinInput.focus(), 60);
  }
  function closeLock() { hideOverlay($('#lock')); lockMember = null; }

  pinInput.addEventListener('input', () => {
    pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 6);
    pinWrap.classList.remove('err');
    $('#lockErr').textContent = '';
    paintPin();
    if (pinInput.value.length === 6) tryUnlock();
  });
  pinInput.addEventListener('focus', () => { pinWrap.classList.add('focused'); paintPin(); });
  pinInput.addEventListener('blur', () => { pinWrap.classList.remove('focused'); paintPin(); });

  $('#lockForm').addEventListener('submit', (e) => { e.preventDefault(); tryUnlock(); });
  $('#lockCancel').addEventListener('click', () => { closeLock(); goHome(); });

  function tryUnlock() {
    const m = lockMember;
    if (!m) return;
    const v = pinInput.value;
    if (!m.pw) { $('#lockErr').textContent = '아직 비밀번호가 설정되지 않은 보드예요.'; pinInput.value = ''; paintPin(); return; }
    if (v.length !== 6) { $('#lockErr').textContent = '6자리를 모두 입력해 주세요.'; return; }
    if (window.RP_HASH(m.id, v) === String(m.pw).toLowerCase()) {
      pinWrap.classList.add('ok');
      setUnlocked(m.id);
      pinInput.blur();
      setTimeout(() => { closeLock(); showBoard(m); }, reduce ? 0 : 380);
    } else {
      pinWrap.classList.remove('err'); void pinWrap.offsetWidth; pinWrap.classList.add('err');
      $('#lockErr').textContent = '생년월일이 맞지 않아요. 다시 확인해 주세요.';
      if (navigator.vibrate) navigator.vibrate(80);
      setTimeout(() => { pinInput.value = ''; paintPin(); }, 420);
    }
  }

  /* ------------------------------------------------------------------
     Overlays (lock + note viewer)
     ------------------------------------------------------------------ */
  function showOverlay(el) { el.hidden = false; el.classList.remove('closing'); document.body.classList.add('modal-on'); }
  function hideOverlay(el) {
    if (el.hidden) return;
    el.classList.add('closing');
    setTimeout(() => {
      el.hidden = true; el.classList.remove('closing');
      if ($('#lock').hidden && $('#viewer').hidden) document.body.classList.remove('modal-on');
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    }, reduce ? 0 : 170);
  }
  $('#lock').addEventListener('click', (e) => { if (e.target.id === 'lock') { closeLock(); goHome(); } });
  $('#viewer').addEventListener('click', (e) => { if (e.target.id === 'viewer' || e.target.closest('.viewer-close')) hideOverlay($('#viewer')); });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !introDone) return;
    if (!$('#viewer').hidden) hideOverlay($('#viewer'));
    else if (!$('#lock').hidden) { closeLock(); goHome(); }
  });

  function openViewer(msg, color) {
    lastFocus = document.activeElement;
    const card = $('.viewer-card');
    card.style.setProperty('--bg', color);
    $('#viewerText').textContent = msg.text;
    $('#viewerFrom').textContent = `— ${D.from || '7기'} ${msg.from || ''}`;
    showOverlay($('#viewer'));
    setTimeout(() => $('.viewer-close').focus(), 30);
  }

  /* ------------------------------------------------------------------
     Board — notes get stuck one by one by their writers' cursors
     ------------------------------------------------------------------ */
  let boardRun = 0;
  let io = null;

  function showBoard(m) {
    $('#home').hidden = true;
    $('#board').hidden = false;
    document.title = `${m.name}에게 — KDM+ 부산 롤링페이퍼`;
    scrollTo({ top: 0, behavior: 'instant' });
    $('#bdName').textContent = m.name;
    $('#bdEn').textContent = m.en || 'KDM+ Busan 6th';
    $('#bdFrame').textContent = `Frame ${frameNo(m)}`;
    $('#bdLabel').textContent = `${m.name}.board`;
    $('#bdTotal').textContent = m.messages.length;
    $('#bdReplay').onclick = () => { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); setTimeout(() => renderBoard(m), reduce ? 0 : 350); };
    renderBoard(m);
    // mark card as open
    const card = document.querySelector(`.frame-card[href="#/m/${CSS.escape(encodeURIComponent(m.id))}"]`);
    if (card) { card.classList.add('open'); card.querySelector('.lock').innerHTML = ICON_OPEN + 'open'; }
  }

  function renderBoard(m) {
    const run = ++boardRun;
    if (io) io.disconnect();
    const canvas = $('#bdCanvas');
    const notesEl = $('#notes');
    let stuck = 0;
    const count = $('#bdCount');
    count.textContent = '0';

    if (!m.messages.length) {
      notesEl.innerHTML = `<p class="empty">아직 도착한 편지가 없어요.<br/>곧 7기가 붙이러 올 거예요.</p>`;
      return;
    }

    notesEl.innerHTML = m.messages.map((msg, i) => {
      const r = ((hash(msg.from + i + m.id) % 9) - 4) * 0.7;
      return `<button class="note${reduce ? '' : ' pending'}" type="button" data-i="${i}" style="--bg:${noteColor(msg, i)};--r:${r.toFixed(2)}deg;--c:${writerColor(msg.from)}" aria-label="${esc(msg.from)}의 편지 크게 보기">
        <p class="note-text">${esc(msg.text)}</p>
        <p class="note-from"><i></i>${esc(msg.from)}</p>
      </button>`;
    }).join('');

    const notes = [...notesEl.querySelectorAll('.note')];
    notes.forEach((n) => n.addEventListener('click', () => {
      const msg = m.messages[+n.dataset.i];
      openViewer(msg, noteColor(msg, +n.dataset.i));
    }));

    if (reduce) { count.textContent = m.messages.length; return; }

    const queue = [];
    let pumping = false;

    const stick = (n) => {
      const msg = m.messages[+n.dataset.i];
      const c = swarm.map.get(msg.from) || swarm.list[hash(msg.from || '') % swarm.list.length];
      if (!c) { n.classList.remove('pending'); count.textContent = ++stuck; return; }
      const fx = rand(0.35, 0.65), fy = rand(0.3, 0.55);
      const spot = () => { const q = n.getBoundingClientRect(); return [q.left + scrollX + q.width * fx, q.top + scrollY + q.height * fy]; };
      c.job = c.job.then(async () => {
        if (run !== boardRun) return;
        c.busy = true; clearTimeout(c.timer);
        let [tx, ty] = spot();
        await c.to(tx, ty - 30, clamp(Math.hypot(tx - c.x, ty - 30 - c.y) / 1.6, 520, 1100), { curve: handEase, bend: rand(-0.1, 0.1) });
        if (run !== boardRun) { releaseCursor(c); return; }
        n.classList.remove('pending');
        const r = parseFloat(n.style.getPropertyValue('--r')) || 0;
        n.animate([
          { opacity: 0, transform: `translate(0,-34px) scale(1.14) rotate(${r + 7}deg)`, boxShadow: '0 40px 40px -20px rgba(31,42,54,.35)' },
          { opacity: 1, offset: 0.55, transform: `translate(0,3px) scale(.97) rotate(${r - 1}deg)`, boxShadow: '0 4px 6px -4px rgba(31,42,54,.4)' },
          { transform: `translate(0,0) scale(1) rotate(${r}deg)`, boxShadow: '0 1px 1px rgba(31,42,54,.06), 0 14px 20px -14px rgba(31,42,54,.45)' },
        ], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
        [tx, ty] = spot();
        c.to(tx, ty, 260, { curve: handEase, bend: 0 });
        await sleep(240);
        c.press(true);
        await sleep(160);
        c.press(false);
        stuck++;
        count.textContent = stuck;
        releaseCursor(c);
      });
      return c.job;
    };

    const pump = async () => {
      if (pumping) return;
      pumping = true;
      while (queue.length && run === boardRun) {
        queue.sort((a, b) => {
          const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
          return Math.abs(ra.top - rb.top) > 40 ? ra.top - rb.top : ra.left - rb.left;
        });
        stick(queue.shift());
        await sleep(300);
      }
      pumping = false;
    };

    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); }
      });
      pump();
    }, { threshold: 0.3, rootMargin: '0px 0px -6% 0px' });
    // wait a beat so the page has settled before the first note lands
    setTimeout(() => { if (run === boardRun) notes.forEach((n) => io.observe(n)); }, 450);
  }

  /* ------------------------------------------------------------------
     Routing
     ------------------------------------------------------------------ */
  function goHome() {
    if (location.hash) history.pushState(null, '', location.pathname + location.search);
    route();
  }
  function showHome() {
    boardRun++;
    if (io) io.disconnect();
    const wasBoard = !$('#board').hidden;
    $('#board').hidden = true;
    $('#home').hidden = false;
    document.title = 'Thank you, 6기 — KDM+ 부산 롤링페이퍼';
    if (wasBoard) requestAnimationFrame(() => $('#boards').scrollIntoView({ block: 'start', behavior: 'instant' }));
  }
  function route() {
    const mm = location.hash.match(/^#\/m\/(.+)$/);
    hideOverlay($('#viewer'));
    if (!mm) { if (!$('#lock').hidden) closeLock(); showHome(); return; }
    const m = byId(decodeURIComponent(mm[1]));
    if (!m) { goHome(); return; }
    if (isUnlocked(m.id)) { if (!$('#lock').hidden) closeLock(); showBoard(m); }
    else { showHome(); openLock(m); }
  }
  addEventListener('hashchange', route);
  addEventListener('popstate', route);

  // brand + back links go home without leaving a stray "#"
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#"]');
    if (a) { e.preventDefault(); goHome(); scrollTo({ top: 0, behavior: 'instant' }); }
  });

  addEventListener('scroll', () => $('.topbar').classList.toggle('scrolled', scrollY > 8), { passive: true });

  $('#replayIntro').addEventListener('click', () => { scrollTo({ top: 0, behavior: 'instant' }); playIntro(); });

  /* ------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------ */
  renderHome();
  let seen = false;
  try { seen = sessionStorage.getItem('rp-intro') === '1'; } catch (e) {}
  const deepLink = /^#\/m\//.test(location.hash);
  if (!seen && !deepLink && !reduce) playIntro();
  else revealHome();
  route();
})();
