// Custom sets for ALTERA bag story: a classroom.
import * as THREE from 'three';
import * as P from './props.js';
import * as T from './textures.js';
import * as I from './interior.js';
const {at, TM, M, mesh, box, rbox, group} = P;
const C = (r1, r2, h, m, x, y, z, n = 22) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), m, x, y, z);
const DAYIN = {interior: true, sun: {dir: [-3, 6.5, 4.5], color: '#fff0d8', i: 1.9}, hemi: ['#fff3e2', '#c99a78', 1.18], sat: 1.12, expo: .98, env: .3};

function boardCanvas(problems) {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 500;
  const x = c.getContext('2d');
  x.fillStyle = '#2f5d4c'; x.fillRect(0, 0, 1400, 500);
  x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 26; x.lineCap = 'round';
  for (let i = 0; i < 7; i++) { x.beginPath(); const y0 = 60 + i * 62; x.moveTo(80 + (i % 3) * 120, y0); x.lineTo(1120 - i * 60, y0 + 14); x.stroke(); }
  if (problems) {
    x.fillStyle = '#f4fff8'; x.textBaseline = 'top';
    x.font = '700 56px Georgia, serif'; x.fillText('MATHS', 70, 42);
    x.font = '50px Georgia, serif';
    ['7 x 8 = 56', '9 x 6 = 54', '12 x 12 = 144', '81 / 9 = 9'].forEach((s, i) => x.fillText(s, 90 + (i % 2) * 640, 140 + Math.floor(i / 2) * 120));
    x.font = 'italic 44px Georgia, serif'; x.fillText('Homework: page 42', 70, 412);
  }
  return c;
}

const deskUnit = () => {
  const ok = I.oak(30, 46, 58), top = M('#c98a4a', {roughness: .55}), seatM = M('#e8b04a', {roughness: .6});
  const d = group(
    rbox(.66, .045, .48, .02, top, 0, .64, 0),
    box(.6, .15, .4, ok, 0, .53, 0),
    ...[-.28, .28].flatMap(x => [-.19, .19].map(z => box(.045, .62, .045, ok, x, .31, z))));
  const ch = group(
    rbox(.42, .04, .4, .015, seatM, 0, .37, 0),
    ...[-.17, .17].flatMap(x => [-.16, .16].map(z => box(.035, .37, .035, ok, x, .185, z))),
    box(.04, .24, .035, ok, -.17, .5, .19), box(.04, .24, .035, ok, .17, .5, .19),
    rbox(.42, .15, .03, .015, seatM, 0, .57, .19));
  const u = new THREE.Group(); u.add(d, at(ch, 0, 0, .52)); return u;
};

const clockWall = () => {
  const g = group(C(.3, .3, .06, M('#7a4a26'), 0, 0, 0, 36).rotateX(Math.PI / 2), C(.255, .255, .07, M('#fff8e6'), 0, 0, .004, 36).rotateX(Math.PI / 2));
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.add(box(i % 3 ? .013 : .024, .045, .01, M('#3a2352'), Math.sin(a) * .21, Math.cos(a) * .21, .045)); g.children[g.children.length - 1].rotation.z = -a; }
  const hand = (l, w, a) => { const b = box(w, l, .012, M('#2c0c72'), 0, l / 2 - .02, .055), q = group(b); q.rotation.z = -a; return q; };
  g.add(hand(.13, .028, 7 * Math.PI / 6), hand(.2, .02, 0));
  return g;
};

export function classroom() {
  const {g, leaf} = I.room2({w: 9.5, d: 6.2, beams: 5, door: {side: 1, z: 1.5, w: 1.05, col: '#8a5a34', col2: '#6e4525'},
    wall: I.TX(I.paper('#eef2d4', '#c3d29a', 'dash')), low: I.TX(I.bead(200, 16, 84)), lowH: .95,
    floor: I.TX(I.planks(28, 48, 56)), floorT: 1.9});
  const ok = I.oak(30, 46, 58), frame = M('#8a5a34', {roughness: .6});
  // board on the back wall (z = -3.1)
  const mkBoard = problems => { const b = mesh(new THREE.PlaneGeometry(3.9, 1.4), M('#fff', {map: T.tex(boardCanvas(problems)), roughness: .9})); b.castShadow = false; return b; };
  const boardFull = at(mkBoard(true), -.5, 2.12, -3.02);
  const boardEmpty = at(mkBoard(false), -.5, 2.12, -3.03); boardEmpty.visible = false;
  g.add(boardFull, boardEmpty,
    box(4.1, .1, .07, frame, -.5, 2.87, -3.0), box(4.1, .1, .12, frame, -.5, 1.37, -2.99),
    box(.1, 1.6, .07, frame, -2.52, 2.12, -3.0), box(.1, 1.6, .07, frame, 1.52, 2.12, -3.0),
    box(3.9, .035, .05, M('#fff6e0'), -.5, 1.44, -2.96));
  // windows right of the board, clock above door side
  g.add(at(I.window2(1.25, 1.2, {col: '#9fd0ff'}), 2.45, 2.0, -3.04), at(I.window2(1.25, 1.2, {col: '#9fd0ff'}), 3.95, 2.0, -3.04));
  g.add(at(clockWall(), 1.95, 2.52, -3.03));
  // teacher desk front-left, with books and a mug
  const td = group(rbox(1.55, .06, .72, .02, M('#b87c3e', {roughness: .5}), 0, .74, 0),
    box(1.4, .62, .6, ok, 0, .4, 0),
    rbox(.34, .05, .26, .01, M('#d8352a'), -.4, .8, .05), rbox(.3, .05, .24, .01, M('#2f6fd0'), -.38, .85, .04),
    rbox(.26, .04, .2, .01, M('#f2e3c2'), .35, .79, -.08));
  g.add(at(td, -2.1, 0, -2.15), at(P.mug('#e8604a'), -1.55, .77, -2.05));
  const tch = group(rbox(.46, .04, .42, .015, M('#8a5a34'), 0, .45, 0), box(.42, .5, .04, M('#8a5a34'), 0, .72, .2), ...[-.18, .18].flatMap(x => [-.17, .17].map(z => box(.04, .45, .04, ok, x, .225, z))));
  g.add(at(tch, -2.1, 0, -2.78, .06));
  // student desks: two rows. Hero desk (0.6, 0.8), Khalid desk (2.05, 0.8).
  for (const z of [-0.95, 0.8]) for (const x of [-2.3, -0.85, 0.6, 2.05]) g.add(at(deskUnit(), x, 0, z));
  // a book and pencil pot on a couple of desks
  g.add(at(group(rbox(.3, .035, .22, .01, M('#2f9a6a'), 0, .685, 0)), -0.85, 0, -0.95, .3),
        at(group(rbox(.3, .035, .22, .01, M('#7a4fd0'), 0, .685, 0)), 2.05, 0, -0.95, -.2));
  g.add(at(I.bookcase(1.1, 1.5, 3, 5, [24, 40, 52]), 4.05, 0, -2.45, -.12));
  g.add(at(I.pendant('#ffd79a', .5), -1.6, 2.95, -.4), at(I.pendant('#ffd79a', .5), 1.6, 2.95, .6));
  g.add(at(I.leafPlant(1.05), -4.15, 0, -2.45));
  g.add(at(I.picture('land', .55), -3.6, 2.15, -3.04));
  g.add(at(I.sunPatch(2.8, 2.2, .9, .5, '#fff0c8'), 2.4, .034, .9));
  I.lit(g, 0, 2.4, 0, '#ffffff', 4);
  return {group: g, leaf, boardFull, boardEmpty, ...DAYIN, sky: ['#e9f2dc', '#e9f2dc', '#e9f2dc']};
}

const DAYOUT = {sun: {dir: [-7, 10, 7], color: '#fff0d2', i: 3.0}, hemi: ['#dbe9ff', '#b9b38a', 2.5], sky: ['#1f6fe0', '#5fa6f2', '#cfe6fb']};

export function schoolyard() {
  const g = new THREE.Group();
  const conc = M('#b8b2a4', {roughness: .95});
  const ground = mesh(new THREE.PlaneGeometry(44, 30).rotateX(-Math.PI / 2), conc, 0, 0, 2); ground.castShadow = false; g.add(ground);
  const lineM = M('#e8e2d2', {roughness: .9});
  const ln = (w, d, x, z) => { const l = box(w, .012, d, lineM, x, .008, z); l.castShadow = false; g.add(l); };
  ln(11, .09, 0, 1.6); ln(.09, 8, -3.2, -1.2); ln(.09, 8, 3.2, -1.2);
  const wallM = M('#e8d9b0', {roughness: .9}), trimM = M('#a86f36', {roughness: .7}), winM = M('#33526e', {roughness: .25});
  g.add(box(17, 5.2, .4, wallM, 0, 2.6, -6.2), box(17.4, .35, .7, trimM, 0, 5.35, -6.2), box(17.4, .5, .5, M('#8a5a24'), 0, .25, -6.15));
  for (let i = -3; i <= 3; i++) { if (!i) continue;
    g.add(box(1.3, 1.5, .08, winM, i * 2.2, 3.1, -5.97), box(1.5, .1, .1, trimM, i * 2.2, 3.92, -5.97), box(1.5, .08, .1, trimM, i * 2.2, 2.3, -5.97)); }
  g.add(box(1.5, 2.4, .1, M('#7a4a26'), 0, 1.2, -5.96), box(1.8, .16, .14, trimM, 0, 2.5, -5.95));
  for (const sxx of [-8, 8]) { g.add(box(.1, .55, 9, M('#9a7a52'), sxx, .85, -1.5), box(.1, .55, 9, M('#9a7a52'), sxx, .35, -1.5));
    for (let i = 0; i < 5; i++) g.add(box(.12, 1.1, .12, M('#7a5a34'), sxx, .55, -5.5 + i * 2)); }
  for (const [tx, tz] of [[-6.5, -4], [6.8, -4.4], [-7.2, 2]]) {
    g.add(C(.14, .2, 1.8, M('#7a4a26'), tx, .9, tz));
    g.add(mesh(new THREE.SphereGeometry(1.1, 14, 12), M('#5f9a4a', {roughness: .9}), tx, 2.4, tz));
    g.add(mesh(new THREE.SphereGeometry(.75, 12, 10), M('#6fa856'), tx + .7, 1.9, tz + .3)); }
  return {group: g, ...DAYOUT};
}

export function stairs() {
  const g = new THREE.Group();
  const stepM = M('#cfc4ae', {roughness: .85}), wallM = M('#e9e2c8', {roughness: .95});
  const fl = box(7, .1, 9, M('#b09a78'), 0, -.05, .5); fl.castShadow = false; g.add(fl);
  for (let i = 0; i < 12; i++) { const y = (i + 1) * .19, z = 1.05 - i * .28;
    g.add(box(3.2, y, .3, stepM, 0, y / 2, z));
    g.add(box(.16, .5, .3, stepM, -1.66, y + .25, z)); }
  g.add(box(.25, 4.6, 6.8, wallM, 1.85, 2.3, -.6));
  g.add(box(4.4, 4.6, .25, wallM, 0, 2.3, -2.75));
  g.add(at(I.window2(1.3, 1.5, {col: '#9fd0ff'}), 0, 3.1, -2.6));
  const rail = box(.07, .07, 4.1, M('#8a5a34'), 1.62, 1.95, -.45); rail.rotation.x = Math.atan2(2.28, 3.36); g.add(rail);
  return {group: g, ...DAYIN, sky: ['#e9f2dc', '#e9f2dc', '#e9f2dc']};
}

export function pitch() {
  const g = new THREE.Group();
  const grass = mesh(new THREE.PlaneGeometry(34, 22).rotateX(-Math.PI / 2), TM(T.grass(), 26, 16), 0, 0, 0); grass.castShadow = false; g.add(grass);
  const lineM = M('#f4f1e4', {roughness: .9});
  const ln = (w, d, x, z) => { const l = box(w, .014, d, lineM, x, .008, z); l.castShadow = false; g.add(l); };
  ln(18, .09, 0, 3.6); ln(18, .09, 0, -4.6); ln(.09, 8.2, -9, -.5); ln(.09, 8.2, 9, -.5); ln(.09, 8.2, 0, -.5);
  const ring = mesh(new THREE.RingGeometry(1.75, 1.85, 40).rotateX(-Math.PI / 2), lineM, 0, .008, -.5); ring.castShadow = false; g.add(ring);
  const postM = M('#f6f2e2', {roughness: .5});
  g.add(C(.06, .06, 2.2, postM, -2.2, 1.1, -4.6), C(.06, .06, 2.2, postM, 2.2, 1.1, -4.6));
  const bar = C(.06, .06, 4.5, postM, 0, 2.2, -4.6); bar.rotation.z = Math.PI / 2; g.add(bar);
  const benchM = M('#8a5a34', {roughness: .7}), legM = M('#5c3d16');
  g.add(rbox(3.4, .07, .5, .02, benchM, 0, .45, 2.1), rbox(3.4, .16, .05, .02, benchM, 0, .78, 2.32));
  for (const bx of [-1.5, 0, 1.5]) g.add(box(.08, .45, .4, legM, bx, .22, 2.1));
  g.add(box(.07, .4, .06, legM, -1.55, .62, 2.3), box(.07, .4, .06, legM, 1.55, .62, 2.3));
  for (const [tx, tz] of [[-10, -7], [10, -7.5], [-12, -2], [12, -3]]) {
    g.add(C(.16, .22, 2, M('#7a4a26'), tx, 1, tz));
    g.add(mesh(new THREE.SphereGeometry(1.5, 14, 12), M('#5f9a4a', {roughness: .9}), tx, 3, tz)); }
  return {group: g, ...DAYOUT};
}

export function lab() {
  const {g, leaf} = I.room2({w: 9.5, d: 6.2, beams: 5, door: {side: -1, z: 1.2, w: 1.05, col: '#3f7d8a', col2: '#2f6a75'},
    wall: I.TX(I.paper('#dcefe8', '#b9d8cc', 'dash')), low: I.TX(I.bead(200, 16, 84)), lowH: .95,
    floor: I.TX(I.tiles('#e8f0ec', '#c3d4c8', 4)), floorT: 2.2});
  const benchM = M('#7fa8a0', {roughness: .4}), legM = M('#4a6a62');
  const labBench = () => group(rbox(2.2, .07, .8, .02, benchM, 0, .88, 0), box(2.0, .7, .65, legM, 0, .44, 0),
    C(.05, .05, .16, M('#3fb3b6'), -.7, .99, .15), C(.042, .042, .13, M('#e8a33d'), -.45, .98, -.1), C(.055, .055, .19, M('#7a4fd0'), .6, .995, .05), C(.04, .04, .12, M('#d8352a'), .85, .97, -.18));
  g.add(at(labBench(), -2.2, 0, -1.2, .1), at(labBench(), .4, 0, -1.5, -.06), at(labBench(), 2.6, 0, .6, .2));
  g.add(at(I.window2(1.25, 1.2, {col: '#9fd0ff'}), -1.5, 2.1, -3.04), at(I.window2(1.25, 1.2, {col: '#9fd0ff'}), 1.2, 2.1, -3.04));
  I.lit(g, 0, 2.4, 0, '#ffffff', 4);
  return {group: g, leaf, ...DAYIN, sky: ['#e9f2dc', '#e9f2dc', '#e9f2dc']};
}
