// Records a demo walkthrough of the real ChapConnect site, frame by frame.
//
// The page clock is taken over: the script advances time 1/30 s, takes a
// screenshot, and repeats, so the video is smooth and exactly timed however
// slow the machine is. Frames are piped straight into ffmpeg (no frame files).
//   node record2.cjs [out.mp4]
const { createRequire } = require('module');
const req = createRequire('/Users/keithjoesphloboprabhu/.npm/_npx/ba16b138af87a83e/node_modules/');
const puppeteer = req('puppeteer-core');
const path = require('path');
const { spawn } = require('child_process');
const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));

const W = 1440, H = 810, DSF = 4 / 3; // screenshots come out 1920x1080
const FPS = 30, FRAME = 1000 / FPS;
const BASE = 'http://localhost:5173';
const OUTFILE = path.resolve(process.argv[2] || path.join(__dirname, 'chapconnect-demo.mp4'));
const LIMIT = +(process.env.LIMIT || 0); // stop after N seconds of video (for test takes)

// ---- In-page helpers: cursor, captions, eased scroll -------------------------
// The page's clock, taken over: timers, animation frames and CSS/WAAPI
// animations only move when __step(ms) is called, once per video frame.
function installClock() {
  if (window.__step) return;
  let vt = 0;
  const epoch = Date.now();
  const timers = new Map();
  let nextId = 1;
  let rafs = new Map();
  performance.now = () => vt;
  Date.now = () => epoch + vt;
  window.setTimeout = (fn, delay = 0, ...args) => { const id = nextId++; timers.set(id, { fn, args, due: vt + Math.max(0, +delay || 0), every: 0 }); return id; };
  window.setInterval = (fn, delay = 0, ...args) => { const id = nextId++; const every = Math.max(1, +delay || 0); timers.set(id, { fn, args, due: vt + every, every }); return id; };
  window.clearTimeout = window.clearInterval = (id) => { timers.delete(id); };
  window.requestAnimationFrame = (fn) => { const id = nextId++; rafs.set(id, fn); return id; };
  window.cancelAnimationFrame = (id) => { rafs.delete(id); };
  const held = new WeakSet();
  window.__step = (ms) => {
    const target = vt + ms;
    // Timers, in due order, including ones they schedule inside this step.
    for (let guard = 0; guard < 5000; guard++) {
      let pick = null, pickId = 0;
      for (const [id, t] of timers) if (t.due <= target && (!pick || t.due < pick.due)) { pick = t; pickId = id; }
      if (!pick) break;
      vt = Math.max(vt, pick.due);
      if (pick.every) pick.due += pick.every; else timers.delete(pickId);
      try { typeof pick.fn === 'function' && pick.fn(...pick.args); } catch (e) { console.error(e); }
    }
    vt = target;
    const run = rafs; rafs = new Map();
    for (const fn of run.values()) { try { fn(vt); } catch (e) { console.error(e); } }
    for (const a of document.getAnimations()) {
      try {
        if (!held.has(a)) { held.add(a); a.pause(); a.currentTime = 0; }
        const end = a.effect?.getComputedTiming().endTime;
        const next = (Number(a.currentTime) || 0) + ms;
        if (Number.isFinite(end) && next >= end) a.finish(); else a.currentTime = next;
      } catch (e) { /* removed mid-step */ }
    }
    return vt;
  };
}

function installHelpers() {
  if (window.__demo) return;
  window.__demo = true;
  const boot = () => {
    const css = document.createElement('style');
    css.textContent = `
      #demo-cursor{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:26px;height:26px;transform:translate(-100px,-100px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
      #demo-ring{position:fixed;left:0;top:0;z-index:2147483646;pointer-events:none;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid #C8102E;opacity:0}
      #demo-ring.go{animation:demo-ring .45s ease-out}
      @keyframes demo-ring{from{opacity:.9;scale:.3}to{opacity:0;scale:1.25}}
      #demo-cap{position:fixed;left:50%;bottom:30px;z-index:2147483645;pointer-events:none;translate:-50% 0;max-width:80vw;
        background:#102047;color:#F6EFE0;border:2px solid #F6EFE0;box-shadow:6px 6px 0 #C8102E;padding:12px 22px;
        font:600 21px/1.3 inherit;text-align:center;white-space:nowrap;
        opacity:0;transform:translateY(14px);transition:opacity .35s ease,transform .35s cubic-bezier(.2,.8,.2,1)}
      #demo-cap.on{opacity:1;transform:none}
      html{scroll-behavior:auto !important}
    `;
    document.head.appendChild(css);
    const cur = document.createElement('div');
    cur.id = 'demo-cursor';
    cur.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2.5v17l4.6-4.1 3 6.6 2.9-1.3-3-6.5 6.2-.4z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    const ring = document.createElement('div');
    ring.id = 'demo-ring';
    const cap = document.createElement('div');
    cap.id = 'demo-cap';
    document.body.append(cap, ring, cur);
    const last = JSON.parse(sessionStorage.getItem('__demo_pos') || '[720,560]');
    const place = (x, y) => { cur.style.transform = `translate(${x - 3}px,${y - 2}px)`; ring.style.left = x + 'px'; ring.style.top = y + 'px'; };
    place(last[0], last[1]);
    window.addEventListener('mousemove', (e) => { place(e.clientX, e.clientY); sessionStorage.setItem('__demo_pos', JSON.stringify([e.clientX, e.clientY])); }, true);
    window.addEventListener('mousedown', () => { ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go'); }, true);
    const savedCap = sessionStorage.getItem('__demo_cap');
    if (savedCap) { cap.textContent = savedCap; cap.classList.add('on'); }
    window.__cap = (text) => {
      sessionStorage.setItem('__demo_cap', text || '');
      if (!text) { cap.classList.remove('on'); return; }
      if (cap.classList.contains('on') && cap.textContent !== text) {
        cap.classList.remove('on');
        setTimeout(() => { cap.textContent = text; cap.classList.add('on'); }, 260);
      } else { cap.textContent = text; requestAnimationFrame(() => cap.classList.add('on')); }
    };
    // Eased scroll of the page (or one element) to an absolute position.
    window.__scroll = (to, ms, sel) => {
      const el = sel ? document.querySelector(sel) : document.scrollingElement;
      const from = el.scrollTop; const d = to - from; const t0 = performance.now();
      const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const step = (now) => { const t = Math.min(1, (now - t0) / ms); el.scrollTop = from + d * ease(t); if (t < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
  };
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
}

let browserRef = null, ff = null;
(async () => {
  const browser = browserRef = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new',
    protocolTimeout: 120000,
    args: ['--no-sandbox', '--hide-scrollbars', '--force-color-profile=srgb', `--window-size=${W},${H}`],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await page.evaluateOnNewDocument(installClock);
  await page.evaluateOnNewDocument(installHelpers);
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  const cdp = await page.createCDPSession();

  // ---- Encoder --------------------------------------------------------------
  ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-vf', 'scale=1920:1080:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart', OUTFILE], { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffDone = new Promise((res) => ff.on('close', res));

  // ---- Virtual clock --------------------------------------------------------
  let recording = false, nFrames = 0;
  class Done extends Error {}
  async function advance(ms) {
    // Mid-navigation there is no page to step; wait a beat of real time instead.
    const ok = await page.evaluate((d) => (window.__step ? (window.__step(d), true) : false), ms).catch(() => false);
    if (!ok) await realSleep(40);
  }
  async function frame() {
    await advance(FRAME);
    if (!recording) return;
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true });
    if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    nFrames++;
    if (nFrames % 150 === 0) process.stdout.write(`  ${(nFrames / FPS).toFixed(0)}s recorded\n`);
    if (LIMIT && nFrames / FPS >= LIMIT) throw new Done();
  }
  let owed = 0;
  // Let `ms` of site time pass (recorded when on camera).
  async function wait(ms) {
    owed += ms;
    while (owed >= FRAME) { owed -= FRAME; await frame(); }
  }
  const clock = () => nFrames / FPS;
  const fire = (fn, ...args) => page.evaluate(fn, ...args).catch(() => {});

  // ---- Actions --------------------------------------------------------------
  let mx = 720, my = 560;
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  async function moveTo(x, y, ms) {
    const dist = Math.hypot(x - mx, y - my);
    const dur = ms ?? Math.max(280, Math.min(600, dist * 0.85));
    const steps = Math.max(4, Math.round(dur / FRAME));
    const sx = mx, sy = my;
    const bow = Math.min(40, dist * .08) * (x > sx ? -1 : 1); // a slight arc reads as a hand
    for (let i = 1; i <= steps; i++) {
      const t = ease(i / steps);
      await page.mouse.move(sx + (x - sx) * t, sy + (y - sy) * t + Math.sin(Math.PI * t) * bow);
      await wait(FRAME);
    }
    mx = x; my = y;
  }
  const cap = (text) => fire((t) => window.__cap?.(t), text);
  async function scrollTo(y, ms = 900, sel = null) { await fire((a, b, c) => window.__scroll(a, b, c), y, ms, sel); await wait(ms + 60); }
  const scrollY = () => page.evaluate(() => document.scrollingElement.scrollTop);

  // First visible element for a selector, or for an xpath when it starts with //.
  async function find(sel, { timeout = 8000 } = {}) {
    let spent = 0;
    for (;;) {
      const list = sel.startsWith('//') ? await page.$$('xpath/.' + sel) : await page.$$(sel);
      for (const h of list) {
        const ok = await h.evaluate((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; });
        if (ok) return h;
      }
      if (spent > timeout) throw new Error('not found: ' + sel);
      await wait(100); spent += 100;
    }
  }
  async function reveal(h, ms = 700) {
    const r = await h.evaluate((e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, fixed: !!e.closest('[role="dialog"]') }; });
    if (r.fixed) return;
    if (r.top < 130 || r.bottom > H - 190) {
      await scrollTo(Math.max(0, (await scrollY()) + r.top - H * 0.38), ms);
      await wait(100);
    }
  }
  async function hover(sel, opts = {}) {
    const h = typeof sel === 'string' ? await find(sel, opts) : sel;
    await reveal(h);
    const b = await h.boundingBox();
    await moveTo(b.x + b.width * (opts.fx ?? 0.5), b.y + b.height * (opts.fy ?? 0.5), opts.ms);
    return h;
  }
  async function click(sel, opts = {}) {
    const h = await hover(sel, opts);
    await wait(opts.pre ?? 110);
    await page.mouse.down();
    await wait(70);
    await page.mouse.up();
    await wait(opts.post ?? 220);
    return h;
  }
  async function keys(text, delay = 45) {
    for (const ch of text) { await page.keyboard.type(ch); await wait(delay); }
  }
  async function press(key, after = 60) { await page.keyboard.press(key); await wait(after); }
  async function type(sel, text, opts = {}) {
    await click(sel, { post: 120, ...opts });
    await keys(text, opts.delay ?? 45);
    await wait(opts.after ?? 200);
  }
  // Off-camera equivalents: instant, no cursor travel.
  const quickClick = async (sel) => { await (await find(sel)).click(); await wait(100); };
  const quickType = async (sel, text) => { await (await find(sel)).click(); await page.keyboard.type(text); await wait(100); };
  const btn = (label) => `//button[normalize-space()="${label}"]`;
  const tab = (label) => `//button[@role="tab"][starts-with(normalize-space(), "${label}")]`;
  const scene = (name) => console.log(`[${clock().toFixed(1)}s] ${name}`);
  const offCamera = async (fn) => { recording = false; await fn(); await page.mouse.move(mx, my); await wait(200); recording = true; };

  // ---- Warm-up (real time, off camera): cache modules, seed demo alumni -------
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 300 && !(await page.evaluate(() => typeof window.ccSeedDemoAlumni === 'function').catch(() => false)); i++) { await wait(100); await realSleep(40); }
  await page.evaluate(() => {
    let s = 20261203;
    const real = Math.random;
    Math.random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    window.ccSeedDemoAlumni(90);
    window.ccSeedStandoutAlumni();
    Math.random = real;
    // Keep the showcase data believable: swap the joke entries for plain ones.
    const key = 'cc_offline_user_profiles';
    const swap = [['Clown College of Sarasota', 'Rice University'], ['Puppetry', 'Economics'], ['Team chaplain', 'Operations director'], ['Beekeeper', 'Founder'], ['Cheese buyer', 'Regional buyer'], ['Turfgrass Science', 'Civil Engineering'], ['Jazz Trombone', 'Music'], ['Viticulture', 'Chemistry']];
    let raw = localStorage.getItem(key) || '[]';
    for (const [a, b] of swap) raw = raw.split(a).join(b);
    localStorage.setItem(key, raw);
    sessionStorage.clear();
  });
  await wait(500);

  // ---- 1. Welcome -----------------------------------------------------------
  await page.goto(BASE + '/', { waitUntil: 'load' });
  // Hold the clock until the app has mounted, so the intro plays from its start.
  for (let i = 0; i < 300 && !(await page.evaluate(() => !!document.querySelector('#root')?.firstElementChild).catch(() => false)); i++) await realSleep(50);
  await realSleep(600); // fonts and art settle
  recording = true;
  scene('welcome');
  await wait(2300); // the intro plays
  cap('ChapConnect: the alumni network for Westlake High School');
  await wait(900);
  await type('#cc-email', 'maya.reyes@example.com', { delay: 30, after: 150 });
  await click('//form//button[@type="submit"]', { post: 350 });

  // ---- 2. Onboarding --------------------------------------------------------
  scene('onboarding');
  await find('#ob-first');
  await wait(350);
  cap('Set up your profile in about two minutes');
  await type('#ob-first', 'Maya', { delay: 55, after: 80 });
  await press('Tab');
  await keys('Reyes', 55);
  await press('Tab'); await press('Tab');
  await keys('2016', 60);
  await press('Tab');
  await keys('Austin, TX', 42);
  await wait(200);
  await click(btn('Blue'), { post: 320 });
  await click('button[aria-label="Game Day"]', { post: 600 });
  await click(btn('Continue'), { post: 650 });

  scene('onboarding: westlake');
  await find('#ob-wh-acts-0');
  cap('Add your Westlake teams, clubs and classes');
  await type('#ob-wh-acts-0', 'Soccer', { delay: 50, after: 120 });
  await press('Enter', 220);
  await type('#ob-wh-classes-0', 'Economics', { delay: 45, after: 120 });
  await press('Enter', 650);

  // The middle steps are plain forms: fill them off camera.
  await offCamera(async () => {
    await quickClick(btn('Next'));
    await find('input[name="college"]');
    await quickType('input[name="college"]', 'University of Texas at Austin');
    await press('Escape');
    await quickType('input[name="major-0"]', 'Computer Science');
    await press('Escape');
    await quickClick(btn('Next'));
    await wait(700);
    await quickClick(btn('Next')); // no grad degrees
    await find('select[name="working"]');
    await page.select('select[name="working"]', 'yes');
    await wait(400);
    await quickType('input[name="company"]', 'Dell Technologies');
    await press('Escape');
    await quickType('input[name="career"]', 'Software Engineer');
    await press('Escape');
    await quickClick(btn('Next'));
    await find(btn('Finish'));
    await wait(500);
    await quickClick('//input[@type="checkbox"]');
    await quickClick(btn('Finish'));
    for (let i = 0; i < 150 && (await page.evaluate(() => location.pathname)) !== '/dashboard'; i++) await wait(100);
    await find('h1');
    await page.evaluate(() => window.__cap(''));
    await wait(1500);
    mx = 820; my = 430;
  });

  // ---- 3. Home --------------------------------------------------------------
  scene('home');
  cap('Home: the Chaps most like you');
  await wait(1400);
  const cardsTop = await page.evaluate(() => { const c = document.querySelector('.chap-card'); return c ? c.getBoundingClientRect().top + scrollY : 700; });
  await scrollTo(Math.max(0, cardsTop - 150), 1300);
  await wait(200);
  await hover('.chap-card', { fx: 0.5, fy: 0.45, ms: 500 });
  await wait(800);

  // Off camera: try search phrases and keep the first that finds a few Chaps.
  let query = 'software';
  await offCamera(async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await quickClick(tab('Find'));
    await find('article.chap-card', { timeout: 20000 });
    const clear = async () => {
      const box = await find('input[placeholder^="Try"]');
      await box.click();
      await box.evaluate((e) => e.select());
      await page.keyboard.press('Backspace');
      await wait(600);
      const left = await box.evaluate((e) => e.value);
      if (left) throw new Error('search box not cleared: ' + left);
    };
    for (const q of ['works in software', 'software in the Bay Area', 'went to Duke', 'finance', 'Austin']) {
      await clear();
      await page.keyboard.type(q);
      await wait(1200);
      const n = await page.$$eval('article.chap-card', (a) => a.length);
      console.log(`  search "${q}": ${n}`);
      if (n >= 3) { query = q; break; }
    }
    await clear();
    await quickClick(tab('Home'));
    await wait(900);
    await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, cardsTop - 150));
    await wait(600);
  });

  // ---- 4. Find, profile, message --------------------------------------------
  scene('find');
  await scrollTo(0, 550);
  await click(tab('Find'), { post: 400 });
  cap('Find: search alumni in plain words');
  await find('article.chap-card', { timeout: 20000 });
  await wait(300);
  await type('input[placeholder^="Try"]', query, { delay: 50, after: 700 });
  cap('Open anyone’s full profile');
  await click('article.chap-card h3 button, article.chap-card h4 button', { post: 800 });
  await find('[role="dialog"]');
  await moveTo(1180, 470, 450);
  await wait(500);
  const drawerMax = await page.evaluate(() => { const d = document.querySelector('[role="dialog"]'); return Math.min(d.scrollHeight - d.clientHeight, 300); });
  await scrollTo(drawerMax, 850, '[role="dialog"]');
  await wait(450);
  await scrollTo(0, 450, '[role="dialog"]');
  cap('Message them. Emails stay hidden until they reply.');
  await click('//*[@role="dialog"]//button[starts-with(normalize-space(), "Message ")]', { post: 800 });
  await find('//*[@role="dialog"]//textarea');
  await moveTo(760, 500, 450);
  await wait(1500);
  await press('Escape', 450);

  // ---- 5. Groups ------------------------------------------------------------
  scene('groups');
  await scrollTo(0, 200);
  await click(tab('Groups'), { post: 600 });
  cap('Groups: by city, college, work and Westlake teams');
  await find('[data-group]');
  await moveTo(700, 520, 400);
  await scrollTo(360, 950);
  await wait(250);
  const group = await page.evaluateHandle(() => {
    const cards = [...document.querySelectorAll('[data-group]')].filter(c => { const r = c.getBoundingClientRect(); return r.top > 170 && r.bottom < innerHeight - 190; });
    return cards[1] || cards[0] || document.querySelector('[data-group]');
  });
  await click(group.asElement(), { post: 800 });
  await click(btn('Join group'), { post: 750 }).catch(() => {});

  // ---- 6. Ask ---------------------------------------------------------------
  scene('ask');
  await scrollTo(0, 200);
  await click(tab('Ask'), { post: 600 });
  cap('Ask: your question goes to alumni whose paths fit');
  await find('#ask-q');
  await type('#ask-q', 'What is it like working in software in Austin?', { delay: 24, after: 500 });
  const goes = await find('//*[starts-with(normalize-space(), "Goes to ")]', { timeout: 3000 }).catch(() => null);
  if (goes) { await reveal(goes, 800); await hover(goes, { ms: 400 }); }
  await wait(700);

  // ---- 7. News --------------------------------------------------------------
  scene('news');
  await scrollTo(0, 200);
  await click(tab('News'), { post: 600 });
  cap('News: stories, events and alumni spotlights');
  await moveTo(760, 500, 400);
  await scrollTo(380, 1000);
  await wait(250);

  // ---- 8. Dark mode and close ------------------------------------------------
  scene('outro');
  cap('Light or dark mode');
  await click('.theme-toggle', { post: 1300 });
  await scrollTo(0, 300);
  await click(tab('Home'), { post: 600 });
  await moveTo(900, 620, 600);
  cap('ChapConnect. Pride of the Hills.');
  await wait(2000);
  scene('end');

  recording = false;
  ff.stdin.end();
  await ffDone;
  console.log(JSON.stringify({ frames: nFrames, seconds: +(nFrames / FPS).toFixed(1), out: OUTFILE, errors }));
  await browser.close();
})().catch(async (e) => {
  const done = e && e.constructor && e.constructor.name === 'Done';
  if (!done) console.error('FAILED', e);
  try { ff?.stdin.end(); await new Promise((r) => ff.on('close', r)); } catch { /* */ }
  await browserRef?.close().catch(() => {});
  process.exit(done ? 0 : 1);
});
