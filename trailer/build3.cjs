/* Strada vertical trailer v3 — 9:16 (720x1280) for TikTok / Reels / Shorts.
 * Real moving gameplay + real UI. Band layout: blurred backdrop + full frame band
 * (HUD stays visible!) + big TikTok-style captions in the safe zones.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FF = path.join(ROOT, 'node_modules/@ffmpeg-installer/linux-x64/ffmpeg');
const FONT = path.join(ROOT, 'trailer', 'BebasNeue-Regular.ttf');
const MUSIC = path.join(ROOT, 'public', 'sound', 'Highline.mp3');
const OUTDIR = path.join(ROOT, 'trailer', 'build3');
const OUT = path.join(ROOT, 'trailer', 'Strada-Trailer-vertical.mp4');
const W = 720, H = 1280;

fs.rmSync(OUTDIR, { recursive: true, force: true });
fs.mkdirSync(OUTDIR, { recursive: true });

const segList = [];
let segIdx = 0, totalDur = 0;
const run = (args) => execFileSync(FF, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });

// big caption in a safe zone (top or bottom), white with gold shadow
function cap(text, zone, gold) {
  const size = 92;
  const y = zone === 'top' ? 170 : H - 300;
  const color = gold ? '0xF5B32D' : 'white';
  return `,drawtext=fontfile='${FONT}':text='${text}':fontcolor=${color}:fontsize=${size}:x=(w-text_w)/2:y=${y}:borderw=6:bordercolor=black@0.55`;
}

function addSeg(dir, startFrame, count, opts) {
  segIdx++;
  const out = path.join(OUTDIR, 'v' + String(segIdx).padStart(2, '0') + '.mp4');
  // background: cover + blur + darken ; foreground: 800x450 cropped to 720x450 band
  let vf = `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},gblur=sigma=22,eq=brightness=-0.22:saturation=0.85[bg];` +
    `[0:v]scale=800:450,crop=720:450,unsharp=3:3:0.35:3:3:0.0[fg];` +
    `[bg][fg]overlay=(W-w)/2:415:shortest=1`;
  if (opts && opts.top) vf += cap(opts.top, 'top', opts.topGold);
  if (opts && opts.bottom) vf += cap(opts.bottom, 'bottom', opts.bottomGold);
  if (opts && opts.endTitle) {
    vf += `,drawbox=x=0:y=0:w=${W}:h=${H}:color=black@0.5:t=fill`;
    vf += `,drawtext=fontfile='${FONT}':text='S T R A D A':fontcolor=white:fontsize=150:x=(w-text_w)/2:y=330`;
    vf += `,drawtext=fontfile='${FONT}':text='FREE ON ANDROID':fontcolor=0xF5B32D:fontsize=78:x=(w-text_w)/2:y=560`;
    vf += `,drawtext=fontfile='${FONT}':text='DOWNLOAD NOW':fontcolor=white:fontsize=58:x=(w-text_w)/2:y=690`;
    vf += `,drawtext=fontfile='${FONT}':text='DEVELOPED BY KATSURAGI':fontcolor=white@0.85:fontsize=42:x=(w-text_w)/2:y=1050`;
  }
  run(['-y', '-framerate', '24', '-start_number', String(startFrame), '-i', path.join(dir, 'f%04d.jpg'),
    '-frames:v', String(count), '-filter_complex', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
    '-pix_fmt', 'yuv420p', '-r', '24', out]);
  segList.push(out);
  const d = count / 24; totalDur += d;
  console.log(`v${segIdx}: ${path.basename(dir)} ${d.toFixed(1)}s total=${totalDur.toFixed(1)}s`);
}

const S = path.join(ROOT, 'trailer', 'clips-sunset');
const M = path.join(ROOT, 'trailer', 'clips-menus');
const R = path.join(ROOT, 'trailer', 'clips-race');
const N = path.join(ROOT, 'trailer', 'clips-rain');

addSeg(path.join(S, 'drive_chase'), 0, 60, { top: 'S T R A D A', bottom: 'REAL GAMEPLAY' });
addSeg(path.join(S, 'drive_cockpit'), 0, 48, { bottom: 'FULL COCKPIT' });
addSeg(path.join(R, 'race_chase'), 0, 60, { top: 'RACE 6 CARS', bottom: 'TO PUNTA STELLA' });
addSeg(path.join(R, 'race_countdown'), 0, 36, { top: 'ON THE GRID' });
addSeg(path.join(M, 'menu_garage_b'), 0, 24, { top: '3 CARS · 8 PAINTS' });
addSeg(path.join(M, 'menu_garage_paint'), 0, 24, {});
addSeg(path.join(S, 'menu_pause'), 0, 36, { bottom: 'FULL INTERFACE' });
addSeg(path.join(N, 'rain_chase'), 0, 60, { top: 'RAIN & SUNSET' });
addSeg(path.join(N, 'rain_cockpit'), 0, 48, {});
addSeg(path.join(M, 'menu_photo2'), 0, 36, { bottom: 'PHOTO MODE' });
addSeg(path.join(S, 'drive_wide'), 0, 48, { top: '6 REGIONS' });
addSeg(path.join(M, 'menu_race'), 0, 36, { bottom: 'ROAD RACE' });
addSeg(path.join(S, 'drive_chase'), 0, 72, { endTitle: true });

const listFile = path.join(OUTDIR, 'list.txt');
fs.writeFileSync(listFile, segList.map((f) => `file '${f}'`).join('\n') + '\n');
const silent = path.join(OUTDIR, 'silent.mp4');
run(['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', silent]);

const dur = totalDur;
const aFilter = `[1:a]atrim=92:${(92 + dur).toFixed(2)},asetpts=PTS-STARTPTS,volume=8dB,bass=g=3,acompressor=threshold=-18dB:ratio=3:attack=20:release=300,alimiter=limit=0.95,afade=t=in:d=0.4,afade=t=out:st=${(dur - 1.6).toFixed(2)}:d=1.6[a]`;
run(['-y', '-i', silent, '-i', MUSIC, '-filter_complex', aFilter,
  '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest',
  '-movflags', '+faststart', OUT]);
console.log('DONE ->', OUT, dur.toFixed(2) + 's');
