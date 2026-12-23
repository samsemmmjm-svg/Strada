/* Strada trailer v2 builder — ALL REAL MOVING GAMEPLAY FOOTAGE + real UI.
 * 1280x720 24fps, 2x cinematic slow-mo (frames captured at dt=1/12).
 * Design: text overlays ON live footage (no black cards), gold accent matching the game UI.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FF = path.join(ROOT, 'node_modules/@ffmpeg-installer/linux-x64/ffmpeg');
const FONT = path.join(ROOT, 'trailer', 'BebasNeue-Regular.ttf');
const MUSIC = path.join(ROOT, 'public', 'sound', 'Highline.mp3');
const OUTDIR = path.join(ROOT, 'trailer', 'build2');
const OUT = path.join(ROOT, 'trailer', 'Strada-Trailer-v2.mp4');
const W = 1280, H = 720;

fs.rmSync(OUTDIR, { recursive: true, force: true });
fs.mkdirSync(OUTDIR, { recursive: true });

const segList = [];
let segIdx = 0;
let totalDur = 0;

function run(args) {
  execFileSync(FF, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
}

// caption: gold accent bar + white text, bottom-left, over live footage
function caption(text, sub) {
  const y = H - 130;
  let f = `drawbox=x=0:y=${H - 180}:w=${W}:h=180:color=black@0.32:t=fill`;
  f += `,drawbox=x=64:y=${y - 52}:w=10:h=64:color=0xF5B32D:t=fill`;
  f += `,drawtext=fontfile='${FONT}':text='${text}':fontcolor=white:fontsize=54:x=92:y=${y - 52}`;
  if (sub) f += `,drawtext=fontfile='${FONT}':text='${sub}':fontcolor=0xF5B32D:fontsize=30:x=92:y=${y + 18}`;
  return f;
}

// big centered title over dimmed live footage
function titleBlock(big, small, credit) {
  let f = `drawbox=x=0:y=0:w=${W}:h=${H}:color=black@0.45:t=fill`;
  f += `,drawtext=fontfile='${FONT}':text='${big}':fontcolor=white:fontsize=190:x=(w-text_w)/2:y=(h-text_h)/2-70`;
  if (small) f += `,drawtext=fontfile='${FONT}':text='${small}':fontcolor=0xF5B32D:fontsize=52:x=(w-text_w)/2:y=(h)/2+110`;
  if (credit) f += `,drawtext=fontfile='${FONT}':text='${credit}':fontcolor=white:fontsize=46:x=(w-text_w)/2:y=(h)/2+180`;
  return f;
}

function addSeg(dir, startFrame, count, overlay) {
  segIdx++;
  const out = path.join(OUTDIR, 'seg' + String(segIdx).padStart(2, '0') + '.mp4');
  const vf = `scale=${W}:${H}:flags=lanczos,unsharp=3:3:0.35:3:3:0.0${overlay ? ',' + overlay : ''}`;
  run(['-y', '-framerate', '24', '-start_number', String(startFrame), '-i', path.join(dir, 'f%04d.jpg'),
    '-frames:v', String(count), '-vf', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-r', '24', out]);
  segList.push(out);
  const d = count / 24;
  totalDur += d;
  console.log(`seg${segIdx}: ${path.basename(dir)} [${startFrame}..+${count}] ${d.toFixed(1)}s total=${totalDur.toFixed(1)}s`);
}

const S = path.join(ROOT, 'trailer', 'clips-sunset');
const M = path.join(ROOT, 'trailer', 'clips-menus');
const R = path.join(ROOT, 'trailer', 'clips-race');
const N = path.join(ROOT, 'trailer', 'clips-rain');

// ---- the cut ----
addSeg(path.join(S, 'drive_chase'), 0, 72, titleBlock('S T R A D A', 'P A S S O   S E R A'));            // 3.0 title over live sunset drive
addSeg(path.join(S, 'drive_wide'), 0, 60, caption('FOUR CAMERA VIEWS'));                                  // 2.5
addSeg(path.join(S, 'drive_hood'), 0, 60, null);                                                          // 2.5
addSeg(path.join(S, 'drive_cockpit'), 0, 72, caption('REAL COCKPIT VIEW'));                                // 3.0
addSeg(path.join(S, 'menu_pause'), 0, 48, caption('FULL GAME INTERFACE'));                                 // 2.0
addSeg(path.join(M, 'menu_garage_a'), 0, 24, caption('GARAGE · THREE CARS'));                              // 1.0
addSeg(path.join(M, 'menu_garage_b'), 0, 24, caption('702 HP V10 SUPERCAR'));                              // 1.0
addSeg(path.join(M, 'menu_garage_c'), 0, 24, null);                                                        // 1.0
addSeg(path.join(M, 'menu_garage_paint'), 0, 24, caption('EIGHT PAINT FINISHES'));                          // 1.0
addSeg(path.join(M, 'menu_route'), 0, 48, caption('TRAVEL THE COAST'));                                    // 2.0
addSeg(path.join(M, 'menu_race'), 0, 48, caption('ROAD RACE · SIX DRIVERS'));                               // 2.0
addSeg(path.join(R, 'race_countdown'), 0, 36, caption('ON THE GRID'));                                    // 1.5
addSeg(path.join(R, 'race_chase'), 0, 72, caption('RACE TO PUNTA STELLA'));                                // 3.0
addSeg(path.join(R, 'race_hood'), 0, 48, null);                                                            // 2.0
addSeg(path.join(M, 'menu_trial'), 0, 48, caption('TIME TRIAL'));                                          // 2.0
addSeg(path.join(N, 'rain_chase'), 0, 72, caption('DYNAMIC WEATHER'));                                     // 3.0
addSeg(path.join(N, 'rain_cockpit'), 0, 60, null);                                                         // 2.5
addSeg(path.join(N, 'menu_settings'), 0, 48, caption('DEEP SETTINGS'));                                    // 2.0
addSeg(path.join(M, 'menu_controls'), 0, 36, caption('FULL CONTROLS'));                                    // 1.5
addSeg(path.join(M, 'menu_photo2'), 0, 36, caption('PHOTO MODE'));                                         // 1.5
addSeg(path.join(N, 'rain_photo'), 0, 36, null);                                                           // 1.5
addSeg(path.join(S, 'drive_cockpit'), 24, 48, null);                                                       // 2.0 hero shot
addSeg(path.join(S, 'drive_chase'), 0, 72, titleBlock('S T R A D A', null, 'DEVELOPED BY KATSURAGI'));    // 3.0 end title

// concat
const listFile = path.join(OUTDIR, 'list.txt');
fs.writeFileSync(listFile, segList.map((f) => `file '${f}'`).join('\n') + '\n');
const silent = path.join(OUTDIR, 'silent.mp4');
run(['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', silent]);

// music: proven exciting window 92..143s of Highline.mp3, punchy + fades
const dur = totalDur;
const aFilter = `[1:a]atrim=92:${(92 + dur).toFixed(2)},asetpts=PTS-STARTPTS,volume=8dB,bass=g=3,acompressor=threshold=-18dB:ratio=3:attack=20:release=300,alimiter=limit=0.95,afade=t=in:d=0.6,afade=t=out:st=${(dur - 2.2).toFixed(2)}:d=2.2[a]`;
run(['-y', '-i', silent, '-i', MUSIC, '-filter_complex', aFilter,
  '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest',
  '-movflags', '+faststart', OUT]);

console.log('DONE ->', OUT, 'total duration', dur.toFixed(2) + 's');
