/* Strada trailer v2 — frame-stepped REAL gameplay capture (full page incl. HUD + menus).
 * Usage: node trailer/capture3.cjs <session> <sky> <weather> [pilot]
 *   session: sunset | rain
 * Env: ANGLE=vulkan (faster), VP (driving viewport width, default 800)
 * Each clip -> trailer/clips-<session>/<clip>/fNNNN.jpg + manifest.json
 * Game is booted normally, then a virtual clock takes over: WE advance the game
 * exactly dt per frame and screenshot the WHOLE page (canvas + DOM HUD + menus).
 */
const path = require('path');
const fs = require('fs');
const http = require('http');
const puppeteer = require('puppeteer-core');

const chromium = require('@sparticuz/chromium').default;
const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const SESSION = process.argv[2] || 'sunset';
const SKY = Number(process.argv[3] ?? 2);
const WEATHER = Number(process.argv[4] ?? 1);
const PILOT = process.argv[5] === 'pilot';
const OUT = path.join(ROOT, 'trailer', 'clips-' + SESSION);
const DT = 1 / 12; // sim step per captured frame -> played at 24fps = 2x cinematic slow-mo
const DRIVE_VP = Number(process.env.VP || 800);
const MENU_VP = 1152;
const PORT = 8099;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };

// live patches to the built bundle: much cheaper render preset + readable buffer
const PRESET_OLD = 'ra("Low",.74,163e4,.344,192,.72,1280,.68,774,467,568,43,13.2,127,.81)';
const PRESET_NEW = 'ra("Low",.74,45e4,.12,64,.2,128,.45,300,160,150,10,2,60,.6)';

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const fp = path.join(DOCS, p);
      if (!fp.startsWith(DOCS) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { rsp.writeHead(404); rsp.end('nf'); return; }
      const ext = path.extname(fp).toLowerCase();
      let buf = fs.readFileSync(fp);
      if (ext === '.js' && p.includes('index')) {
        let s = buf.toString('utf8');
        s = s.split(PRESET_OLD).join(PRESET_NEW);
        s = s.split('preserveDrawingBuffer:l=!1').join('preserveDrawingBuffer:l=!0');
        buf = Buffer.from(s, 'utf8');
      }
      rsp.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      rsp.end(buf);
    });
    srv.listen(PORT, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  const srv = await serve();
  const args = chromium.args.filter((a) => a !== '--in-process-gpu');
  if (process.env.ANGLE === 'vulkan') {
    const i = args.indexOf('--use-angle=swiftshader');
    if (i >= 0) args[i] = '--use-angle=vulkan';
    args.push('--enable-features=Vulkan');
  }
  args.push('--disable-dev-shm-usage');
  const browser = await puppeteer.launch({
    executablePath: await chromium.executablePath(),
    args, headless: 'shell', protocolTimeout: 600000,
    defaultViewport: { width: DRIVE_VP, height: Math.round(DRIVE_VP * 9 / 16) },
  });
  const page = await browser.newPage();
  await page.setViewport({ width: DRIVE_VP, height: Math.round(DRIVE_VP * 9 / 16) });
  page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 200)));
  await page.evaluateOnNewDocument((sky, weather) => {
    try {
      localStorage.setItem('strada-passo-sera-1', JSON.stringify({
        quality: 1, frameLimit: 0, traffic: false, fps: false, dynamic: false, sky, weather,
      }));
    } catch (e) {}
  }, SKY, WEATHER);
  await page.goto(`http://127.0.0.1:${PORT}/index.html?samples=0`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => { const h = document.querySelector('#hud'); return h && !h.hidden; }, { timeout: 120000 });
  console.log(new Date().toISOString().slice(11, 19), 'hud visible — booting virtual clock');
  await new Promise((r) => setTimeout(r, 2500));

  // virtual clock: we control every game tick
  await page.evaluate(() => {
    window.__vt = 20000;
    window.__rafQ = [];
    window.requestAnimationFrame = (cb) => { window.__rafQ.push(cb); return window.__rafQ.length; };
    performance.now = () => window.__vt;
    window.__step = (dt) => {
      window.__vt += dt * 1000;
      const q = window.__rafQ.splice(0);
      for (const cb of q) { try { cb(window.__vt); } catch (e) {} }
    };
  });

  const cdp = await page.createCDPSession();
  const keyMap = { KeyW: 87, KeyA: 65, KeyD: 68, KeyS: 83, KeyC: 67, KeyR: 82, KeyP: 80, Escape: 27, Enter: 13 };
  const fireKey = (code, down) => cdp.send('Input.dispatchKeyEvent', {
    type: down ? 'keyDown' : 'keyUp', windowsVirtualKeyCode: keyMap[code], nativeVirtualKeyCode: keyMap[code], code,
  }).catch(() => {});
  const keyTap = async (code) => { await fireKey(code, true); await fireKey(code, false); };

  const vp = (w) => page.setViewport({ width: w, height: Math.round(w * 9 / 16) });
  const step = (dt) => page.evaluate((d) => window.__step(d), dt);
  const grab = async () => {
    const t0 = Date.now();
    const buf = await page.screenshot({ type: 'jpeg', quality: 88 });
    return { buf, grabMs: Date.now() - t0 };
  };

  fs.rmSync(OUT, { recursive: true, force: true });
  const manifest = [];

  async function captureClip(name, nFrames, opts = {}) {
    await vp(opts.vp || DRIVE_VP);
    const dir = path.join(OUT, name);
    fs.mkdirSync(dir, { recursive: true });
    console.log(new Date().toISOString().slice(11, 19), `clip: ${name} ${nFrames} frames @${opts.vp || DRIVE_VP}px`);
    let totStep = 0, totGrab = 0;
    for (let i = 0; i < nFrames; i++) {
      const t0 = Date.now();
      await step(DT);
      if (opts.onFrame) await opts.onFrame(i);
      const stepMs = Date.now() - t0;
      const { buf, grabMs } = await grab();
      totStep += stepMs; totGrab += grabMs;
      fs.writeFileSync(path.join(dir, 'f' + String(i).padStart(4, '0') + '.jpg'), buf);
      manifest.push({ clip: name, file: 'f' + String(i).padStart(4, '0') + '.jpg', t: +(i * DT).toFixed(3), stepMs, grabMs });
      if ((i + 1) % 24 === 0) console.log(`   ${name} ${i + 1}/${nFrames} ${((totStep + totGrab) / (i + 1)).toFixed(0)}ms/frame`);
    }
    console.log(new Date().toISOString().slice(11, 19), `clip done: ${name} avg ${((totStep + totGrab) / nFrames).toFixed(0)}ms/frame`);
  }
  const FRAMES = (sec) => Math.round(sec * 24); // frames per second of FINAL 24fps video (2x slow-mo)
  const click = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b) { b.click(); return true; } return false; }, sel);
  const listButtons = () => page.evaluate(() => Array.from(document.querySelectorAll('button')).map((b) => (b.dataset.action || '?') + '|' + b.textContent.trim().slice(0, 22)));
  const esc = async () => { await keyTap('Escape'); await step(0.4); await step(0.4); };
  const recover = async () => { await keyTap('KeyR'); await step(0.5); };

  if (PILOT) {
    await fireKey('KeyW', true);
    await recover();
    await captureClip('pilot', 12, { onFrame: async (i) => { if (i % 10 === 5) await keyTap('KeyA'); } });
    await fireKey('KeyW', false);
    fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
    const avg = manifest.reduce((a, f) => a + f.stepMs + f.grabMs, 0) / manifest.length;
    console.log(`PILOT avg ms/frame: ${avg.toFixed(0)}`);
  } else if (SESSION === 'sunset' || SESSION === 'sunset2') {
    // ============ SUNSET SESSION: driving + full UI tour ============
    const steer = async (i) => {
      if (i % 12 === 6) await keyTap(i % 24 === 6 ? 'KeyA' : 'KeyD');
      if (i % 48 === 47) await keyTap('KeyR');
    };
    await fireKey('KeyW', true);
    await recover();
    await captureClip('drive_chase', FRAMES(3), { onFrame: steer });
    await keyTap('KeyC'); await step(0.2);
    await captureClip('drive_wide', FRAMES(2.5), { onFrame: steer });
    await keyTap('KeyC'); await step(0.2);
    await captureClip('drive_hood', FRAMES(2.5), { onFrame: steer });
    await keyTap('KeyC'); await step(0.2);
    await captureClip('drive_cockpit', FRAMES(3), { onFrame: steer });
    await fireKey('KeyW', false);
    await recover();
    // --- UI tour (menu viewport: crisp text) ---
    await vp(MENU_VP);
    await esc();
    console.log('pause buttons:', (await listButtons()).join(' ; '));
    await captureClip('menu_pause', FRAMES(2), { vp: MENU_VP });
    console.log('click garage:', await click('button[data-action="garage"]'));
    await step(0.4); await step(0.4);
    console.log('garage buttons:', (await listButtons()).join(' ; '));
    await captureClip('menu_garage', FRAMES(2.5), { vp: MENU_VP });
    console.log('click route:', await click('button[data-action="route"]'));
    await step(0.4); await step(0.4);
    console.log('route buttons:', (await listButtons()).join(' ; '));
    await captureClip('menu_route', FRAMES(2), { vp: MENU_VP });
    console.log('click settings:', await click('button[data-action="settings"]'));
    await step(0.4); await step(0.4);
    console.log('settings buttons:', (await listButtons()).join(' ; '));
    await captureClip('menu_settings', FRAMES(2), { vp: MENU_VP });
    await click('button[data-action="back"]');
    await step(0.3);
    await click('button[data-action="resume"]');
    await step(0.4);
    await keyTap('KeyP'); await step(0.4); await step(0.4);
    console.log('photo buttons:', (await listButtons()).join(' ; '));
    await captureClip('menu_photo', FRAMES(1.5), { vp: MENU_VP });
    await keyTap('KeyP');
  } else if (SESSION === 'menus') {
    // ============ MENUS SESSION: full UI tour with interactions ============
    await fireKey('KeyW', false);
    await recover();
    await step(0.5);
    await vp(MENU_VP);
    await esc();
    const list = async (tag) => { console.log(tag + ':', (await listButtons()).join(' ; ')); };
    const openSub = async (action) => {
      await click('button[data-action="back"]');
      await step(0.3);
      console.log('open ' + action + ':', await click('button[data-action="' + action + '"]'));
      await step(0.5); await step(0.5);
    };
    console.log('pause buttons:', (await listButtons()).join(' ; '));
    // route map + sector clicks
    await openSub('route');
    await list('route');
    await captureClip('menu_route', FRAMES(2), { vp: MENU_VP, onFrame: async (i) => {
      if (i === 16) { await click('button[data-action="sector-3"]'); }
      if (i === 32) { await click('button[data-action="sector-5"]'); }
    } });
    // settings + tab clicks
    await openSub('settings');
    await list('settings');
    await captureClip('menu_settings', FRAMES(2), { vp: MENU_VP, onFrame: async (i) => {
      if (i === 16) { await click('button[data-action="tab-1"]'); }
      if (i === 32) { await click('button[data-action="tab-3"]'); }
    } });
    // controls
    await openSub('controls');
    await list('controls');
    await captureClip('menu_controls', FRAMES(1.5), { vp: MENU_VP });
    // road race
    await openSub('race');
    await list('race');
    await captureClip('menu_race', FRAMES(2), { vp: MENU_VP });
    // time trial
    await openSub('trial');
    await list('trial');
    await captureClip('menu_trial', FRAMES(2), { vp: MENU_VP });
    // garage: switch cars + paint live
    await openSub('garage');
    await list('garage');
    await captureClip('menu_garage_a', FRAMES(1), { vp: MENU_VP });
    await click('button[data-action="car-1"]');
    await step(0.6); await step(0.6);
    await captureClip('menu_garage_b', FRAMES(1), { vp: MENU_VP });
    await click('button[data-action="car-2"]');
    await step(0.6); await step(0.6);
    await captureClip('menu_garage_c', FRAMES(1), { vp: MENU_VP });
    await click('button[data-action="car-0"]');
    await step(0.4);
    await click('button[data-action="paint-1"]');
    await step(0.5); await step(0.5);
    await captureClip('menu_garage_paint', FRAMES(1), { vp: MENU_VP });
    // photo mode in rain-free sunset again (fresh)
    await openSub('photo');
    await list('photo');
    await captureClip('menu_photo2', FRAMES(1.5), { vp: MENU_VP });
  } else if (SESSION === 'race') {
    // ============ RACE SESSION: start a real road race with AI opponents ============
    await fireKey('KeyW', false);
    await recover();
    await step(0.5);
    await vp(MENU_VP);
    await esc();
    console.log('pause:', (await listButtons()).join(' ; '));
    console.log('open race:', await click('button[data-action="race"]'));
    await step(0.5); await step(0.5);
    const rbtns = await listButtons();
    console.log('race menu buttons:', rbtns.join(' ; '));
    // find the start button (whatever its id is)
    const startId = await page.evaluate(() => {
      const bs = Array.from(document.querySelectorAll('button'));
      const b = bs.find(x => /start/i.test(x.dataset.action || '') || /start race/i.test(x.textContent));
      return b ? b.dataset.action : null;
    });
    console.log('start button id:', startId);
    await vp(DRIVE_VP);
    if (startId) {
      console.log('click start:', await click('button[data-action="' + startId + '"]'));
      await step(1.0);
      console.log('after start buttons:', (await listButtons()).join(' ; '));
      await captureClip('race_countdown', FRAMES(1.5), { vp: MENU_VP });
      await fireKey('KeyW', true);
      const steer = async (i) => {
        if (i % 12 === 6) await keyTap(i % 24 === 6 ? 'KeyA' : 'KeyD');
        if (i % 48 === 47) await keyTap('KeyR');
      };
      await captureClip('race_chase', FRAMES(4), { onFrame: steer });
      await keyTap('KeyC'); await step(0.2);
      await keyTap('KeyC'); await step(0.2);
      await captureClip('race_hood', FRAMES(3), { onFrame: steer });
      await keyTap('KeyC'); await step(0.2);
      await captureClip('race_cockpit', FRAMES(2.5), { onFrame: steer });
      await fireKey('KeyW', false);
    } else {
      console.log('NO START BUTTON FOUND');
    }
  } else {
    // ============ RAIN SESSION: driving in storm + HUD ============
    const steer = async (i) => {
      if (i % 12 === 6) await keyTap(i % 24 === 6 ? 'KeyA' : 'KeyD');
      if (i % 48 === 47) await keyTap('KeyR');
    };
    await fireKey('KeyW', true);
    await recover();
    await captureClip('rain_chase', FRAMES(3.5), { onFrame: steer });
    await keyTap('KeyC'); await step(0.2);
    await keyTap('KeyC'); await step(0.2);
    await keyTap('KeyC'); await step(0.2);
    await keyTap('KeyC'); await step(0.2);
    await captureClip('rain_cockpit', FRAMES(3), { onFrame: steer });
    await fireKey('KeyW', false);
    await recover();
    await vp(MENU_VP);
    await esc();
    console.log('rain pause:', (await listButtons()).join(' ; '));
    console.log('open settings:', await click('button[data-action="settings"]'));
    await step(0.5); await step(0.5);
    console.log('settings buttons:', (await listButtons()).join(' ; '));
    await captureClip('menu_settings', FRAMES(2), { vp: MENU_VP, onFrame: async (i) => {
      if (i === 16) { await click('button[data-action="tab-1"]'); }
      if (i === 32) { await click('button[data-action="tab-3"]'); }
    } });
    await click('button[data-action="back"]'); await step(0.3);
    await click('button[data-action="resume"]'); await step(0.4);
    await keyTap('KeyP'); await step(0.5); await step(0.5);
    await captureClip('rain_photo', FRAMES(1.5), { vp: MENU_VP });
    await keyTap('KeyP');
  }

  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
  console.log(new Date().toISOString().slice(11, 19), `ALL DONE. total frames: ${manifest.length}`);
  await browser.close();
  srv.close();
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
