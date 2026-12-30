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
