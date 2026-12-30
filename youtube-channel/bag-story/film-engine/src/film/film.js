// ALTERA — «ماذا لو شنطتك تثقل مع كل كذبة؟» الجزء 1 (0–147.4s). T0 = start time of the VO line (sec).
import * as THREE from 'three';
import {F, P, act, kf, ramp, ease, HD, ITEM, bigHand, sin, cos, abs, PI, lerp, fc, say, fist, open, point, who, me, walk, go, Y, sits, gab, cam, bang, director, makeFilm, K} from '../engine/kit.js';
const {L, S} = director(), OUT = PI;
const wsc = kg => .58 + Math.pow(kg, 1.2) * .014; // bag scale: 2kg .61, 5kg .70, 10kg .81

/* ---------- props ---------- */
const makeBag = () => K.group(
  K.rbox(.38, .48, .24, .09, K.M('#e8a33d', {roughness: .55})),
  K.rbox(.3, .27, .08, .03, K.M('#35a3a8', {roughness: .55}), 0, -.06, .15),
  K.box(.32, .07, .04, K.M('#b85c14'), 0, .13, .16),
  K.box(.3, .42, .03, K.M('#8a5a24'), 0, 0, -.135),
  K.box(.07, .36, .03, K.M('#5c3d16'), -.1, .02, -.16),
  K.box(.07, .36, .03, K.M('#5c3d16'), .1, .02, -.16),
  K.mesh(new THREE.TorusGeometry(.085, .018, 8, 18, Math.PI), K.M('#8a5a24'), 0, .25, 0),
  K.rbox(.07, .16, .07, .03, K.M('#b85c14'), .225, -.12, 0));
const BAG = (add, x, y, z, o = {}) => { const g = add(makeBag()); g.position.set(x, y + (o.bob || 0), z); g.rotation.set(o.pitch || 0, o.ry || 0, o.tilt || 0); g.scale.setScalar(o.s ?? wsc(2)); return g; };
const books3 = (add, x, y, z, ry = 0) => { ['#d8352a', '#2f6fd0', '#2f9a6a'].forEach((c, i) => { const b = add(K.rbox(.3, .035, .22, .01, K.M(c, {roughness: .6}), x + (i - 1) * .17, y + .02 + i * .006, z + (i % 2) * .12)); b.rotation.y = ry + (i - 1) * .4; }); };
const lunchP = (add, x, y, z, ry = 0, lift = 0) => { const g = add(K.group(K.rbox(.3, .11, .21, .03, K.M('#35a3a8', {roughness: .45})), K.rbox(.315, .035, .225, .015, K.M('#2b8a90', {roughness: .45}), 0, .072 + lift, lift * .8))); g.position.set(x, y, z); g.rotation.y = ry; return g; };
const noteP = (add, x, y, z, ry = 0) => { const b = add(K.rbox(.3, .018, .22, .005, K.M('#fffdf3', {roughness: .8}), x, y, z)); b.rotation.y = ry; return b; };
const expBoxP = (add, x, y, z, ry = 0) => { const g = add(K.group(K.rbox(.52, .3, .4, .02, K.M('#c98a4a', {roughness: .8})), K.box(.54, .05, .42, K.M('#a86f36'), 0, .17, 0), K.mesh(new THREE.CylinderGeometry(.05, .05, .17, 12), K.M('#3fb3b6'), -.13, .28, .02), K.mesh(new THREE.CylinderGeometry(.042, .042, .14, 12), K.M('#e8a33d'), .02, .265, -.06), K.mesh(new THREE.CylinderGeometry(.055, .055, .19, 12), K.M('#7a4fd0'), .15, .29, .04))); g.position.set(x, y, z); g.rotation.y = ry; return g; };
const gateP = (add, x, z) => { const g = add(K.group(K.box(.15, 2.2, .15, K.M('#8a5a34'), -1.15, 1.1, 0), K.box(.15, 2.2, .15, K.M('#8a5a34'), 1.15, 1.1, 0), K.box(2.6, .17, .13, K.M('#8a5a34'), 0, 2.02, 0))); g.position.set(x, 0, z); };

/* notebook page inserts */
const pageDraw = solved => (x, W, H) => {
  const w = H * .66, h = H * .82;
  x.save(); x.translate(W * .5, H * .53); x.rotate(-.035);
  x.shadowColor = 'rgba(30,10,60,.35)'; x.shadowBlur = H * .04; x.shadowOffsetY = H * .015;
  x.fillStyle = '#fffdf3'; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent';
  x.strokeStyle = '#2c0c72'; x.lineWidth = H * .006; x.strokeRect(-w / 2, -h / 2, w, h);
  x.strokeStyle = '#b9d2f2'; x.lineWidth = H * .0035;
  for (let i = 0; i < 9; i++) { const y = -h / 2 + H * .14 + i * H * .075; x.beginPath(); x.moveTo(-w / 2 + H * .04, y); x.lineTo(w / 2 - H * .04, y); x.stroke(); }
  x.strokeStyle = '#f2a3a3'; x.lineWidth = H * .004; x.beginPath(); x.moveTo(-w / 2 + H * .1, -h / 2 + H * .05); x.lineTo(-w / 2 + H * .1, h / 2 - H * .05); x.stroke();
  if (solved) {
    x.fillStyle = '#2c2a9a'; x.font = 'italic 700 ' + (H * .05) + 'px Georgia, serif'; x.textBaseline = 'middle';
    x.fillText('7 x 8 = 56', -w / 2 + H * .14, -h / 2 + H * .105);
    x.strokeStyle = '#e0342a'; x.lineWidth = H * .009; x.lineCap = 'round';
    x.beginPath(); x.moveTo(-w / 2 + H * .44, -h / 2 + H * .1); x.lineTo(-w / 2 + H * .475, -h / 2 + H * .135); x.lineTo(-w / 2 + H * .53, -h / 2 + H * .07); x.stroke();
  }
  x.restore();
  bigHand(x, W, H, {who: 'kobi', shape: 'open', px: .3, py: .8, size: .3, rot: -Math.PI / 2 + .5});
  bigHand(x, W, H, {who: 'kobi', shape: 'open', px: .72, py: .82, size: .3, rot: -Math.PI / 2 - .5, flip: -1});
};

/* seated helpers (classroom). Default heading 1.5 = 3/4 toward back-right camera. */
const HERO_SEAT = [0.6, 0, 1.32], KH_SEAT = [2.05, 0, 1.32];
const hSit = (face, o = {}) => { const a = sits('kobi', HERO_SEAT, o.h ?? 1.5, face, {seat: .37}); return {...a, ...(o.hands ? {hands: o.hands} : {}), headYaw: o.headYaw || 0, headPitch: o.headPitch || 0, lean: o.lean || 0, headRoll: o.headRoll || 0}; };
const kSit = (face, o = {}) => { const a = sits('khalid', KH_SEAT, o.h ?? 1.8, face, {seat: .37}); return {...a, ...(o.hands ? {hands: o.hands} : {}), headYaw: o.headYaw || 0, headPitch: o.headPitch || 0, lean: o.lean || 0, headRoll: o.headRoll || 0}; };
const bagDesk = (add, kg, tilt = .06) => { const s = wsc(kg); BAG(add, .72, .66 + .24 * s, .98, {s, ry: .25, tilt}); };
const bagChair = (add, kg) => { const s = wsc(kg); BAG(add, .6, .82, 1.7, {s, ry: .15, tilt: .06}); };
/* worn bag: sits on the hero's back from go() pos+yaw (raw world heading; VW is set by the engine before U runs) */
const wornBag = (add, T, path, goOpts = {}, body = {}) => {
  const p = go('kobi', T, path, goOpts), h = p.yaw, d = body.d ?? .24;
  BAG(add, p.pos[0] - Math.sin(h) * d, (body.y ?? .95) + (p.pos[1] || 0), p.pos[2] - Math.cos(h) * d,
    {s: wsc(body.kg ?? 2), ry: h + Math.PI + (body.ryOff || 0), tilt: body.tilt ?? .06, bob: body.bob || 0});
  return p;
};
/* hand-carried bag: fist grips the top handle at the character's right side; bag hangs from the
   same body-unit hand pose (x=-132 lateral, y=-335) so glove and handle move together */
const BODY_U = 1.36 / 877; // metres per body unit (kobi)
const carryFist = h => fist(-132 * cos(Y(h)) + 12 * sin(Y(h)), -335, null, {rot: -.25});
const carrySwing = T => fist(30 * sin(T * 7.3), -248 + 9 * sin(T * 7.3 + 1.2), null, {rot: .15 * sin(T * 7.3)});
const handBagAt = (add, T, pos, h, body = {}) => {
  const R = [-cos(h), sin(h)], F = [sin(h), cos(h)], lat = (body.lat ?? 132) * BODY_U + (body.out ?? .015);
  const fore = 12 * BODY_U + (body.swing ? .4 * body.swing * sin(T * 6.8 - .9) : 0);
  BAG(add, pos[0] + R[0] * lat + F[0] * fore, (pos[1] || 0) + 335 * BODY_U - (body.drop ?? .14) + (body.bob || 0), pos[2] + R[1] * lat + F[1] * fore,
    {s: wsc(body.kg ?? 2), ry: h - PI / 2 + (body.ryOff || 0), tilt: (body.tilt ?? .07) + (body.swing ? .13 * sin(T * 6.8 - .9) : 0)});
};
const handBagGo = (add, T, path, goOpts = {}, body = {}) => { const p = go('kobi', T, path, {...goOpts, carry: 1}); handBagAt(add, T, p.pos, p.yaw, {...body, bob: (p.hipY || 0) * BODY_U + (body.bob || 0)}); return p; };

/* ================= BEDROOM ================= */
S(0, 'أنت صحيت الصبح بدري. أخذت شنطتك من جنب السرير.', {set: 'bedroom', cam: cam([1.15, 1.5, 2.5], [-0.2, .8, 0.05], 38),
  U: ({add}, T) => BAG(add, -0.38, .24 * wsc(2) + ramp(T, 2.2, 3.4) * .3, 0.30, {s: wsc(2), ry: .4, tilt: ramp(T, 2.2, 3.4) * -.12}),
  C: (t, T) => [walk('kobi', T, [[0, [-0.15, 0, 0.35]], [2.0, [-0.05, 0, -0.05]]], {end: -0.7}, fc(act(T, [[0, F.sleepy], [1.2, F.deadpan]]), t, .4), {hands: HD('kobi', T, [[0, [{}, {}]], [2.2, [fist(-70, -300, null, {rot: -.4}), {}]]], .15)})]});
S(3.56, 'رفعتها بيد واحدة بس.', {set: 'bedroom', cam: cam([-1.75, 1.3, 1.7], [-0.15, .95, 0.0], 36),
  U: ({add}, T) => handBagAt(add, T, [0.0, 0, 0.05], -0.35, {swing: .012, tilt: .05}),
  C: (t, T) => [me([0.0, 0, 0.05], -0.35, fc(F.deadpan, t, .9), {hands: [carryFist(-0.35), {}], headPitch: .18})]});
S(5.48, 'كانت خفيفة... كيلوين بس.', {set: 'bedroom', cam: cam([-1.55, 1.28, 1.95], [-0.15, .98, 0.0], 35),
  U: ({add}, T) => handBagAt(add, T, [0.0, 0, 0.05], -0.35, {swing: .02, tilt: .06, bob: .01 * abs(sin(T * 5))}),
  C: (t, T) => [me([0.0, 0, 0.05], -0.35, fc(F.happy, t, 1.4, say(T, [6.2, 7.2])), {hands: [carryFist(-0.35), {}], squash: 1 + .035 * bang(T, 5.9)})]});
S(7.69, 'حطيت دفتر الواجب تحت الكتب.', {set: 'bedroom', cam: cam([1.05, 1.4, 1.35], [-0.55, .85, -1.05], 36),
  U: ({add}, T) => { BAG(add, -0.78, .85, -1.05, {s: wsc(2), ry: .3, tilt: .28}); noteP(add, -0.8, .98, -1.02, .15); },
  C: (t, T) => [me([-0.12, 0, -1.0], -1.65, fc(F.deadpan, t, 2.1), {hands: HD('kobi', T, [[0, [{}, {}]], [8.3, [fist(-120, -520, null, {rot: -.2, over: true}), fist(120, -520, null, {rot: .1, over: true})]], [9.4, [{}, {}]]], .12), headPitch: .22, lean: .15})]});
S(9.85, 'أمك حطت علبة الغداء فوق الدفتر.', {set: 'bedroom', open: (t, T) => ramp(T, 9.95, 10.35), cam: cam([-1.6, 1.45, 2.3], [0.6, .9, -0.6], 40),
  U: ({add}, T) => { BAG(add, -0.78, .85, -1.05, {s: wsc(2), ry: .3, tilt: .28}); const p = go('noor', T, [[9.9, [3.15, 0, 1.5]], [11.7, [0.7, 0, -0.6]]], {}); lunchP(add, p.pos[0] - .23, .96, p.pos[2] - .2, -.5); },
  C: (t, T) => [walk('noor', T, [[9.9, [3.15, 0, 1.5]], [11.7, [0.7, 0, -0.6]]], {end: -2.05}, fc(F.happy, t, .6, say(T, [10.6, 11.4])), {hands: [fist(-70, -470, null, {rot: -.3}), fist(90, -470, null, {rot: .3})]}),
    me([-0.02, 0, -0.55], act(T, [[0, -2.0], [10.6, -1.9]], .3), fc(F.deadpan, t, 1.1)) ]});
S(12.48, 'أنت نسيت مكان دفترك تمامًا.', {set: 'bedroom', cam: cam([1.0, 1.35, 1.3], [-0.5, .9, -1.05], 33),
  U: ({add}, T) => { BAG(add, -0.78, .85, -1.05, {s: wsc(2), ry: .3, tilt: .28}); noteP(add, -0.8, .98, -1.02, .15); },
  C: (t, T) => [me([-0.12, 0, -1.0], -1.65, fc(F.worried, t, 1.8), {headYaw: .4 * sin(T * 2.2), hands: [fist(-60, -720, null, {rot: .3, over: true}), {}], headPitch: .1})]});

/* ================= ROAD TO SCHOOL ================= */
S(14.82, 'مشيت فيها إلى المدرسة.', {set: 'road', cam: cam([-2.05, 1.28, 3.8], [-0.75, .85, 1.0], 37),
  U: ({add}, T) => handBagGo(add, T, [[14.82, [-2.2, 0, 1.1]], [16.43, [0.1, 0, 1.0]]], {}, {swing: .03}),
  C: (t, T) => [walk('kobi', T, [[14.82, [-2.2, 0, 1.1]], [16.43, [0.1, 0, 1.0]]], {carry: 1}, fc(F.deadpan, t, .3), {hands: [carryFist(1.61), carrySwing(T)]})]});
S(16.43, 'قابلت خالد عند باب المدرسة.', {set: 'road', cam: cam([2.65, 1.35, 3.3], [1.0, .95, .8], 36),
  U: ({add}, T) => { gateP(add, 1.8, -.25); handBagGo(add, T, [[16.43, [0.1, 0, 1.02]], [18.05, [0.82, 0, 1.05]]], {end: 1.15}, {swing: .025}); },
  C: (t, T) => [walk('kobi', T, [[16.43, [0.1, 0, 1.02]], [18.05, [0.82, 0, 1.05]]], {end: 1.15, carry: 1}, fc(F.happy, t, .8), {hands: HD('kobi', T, [[16.43, [carryFist(1.53), {}]], [17.75, [carryFist(1.53), open(150, -540, {rot: -.5})]]], .3)}),
    who('khalid', [1.75, 0, .65], -1.15, fc(F.happy, t, 1.6), {hands: [{}, open(120, -560, {rot: -.4})]}) ]});
S(18.43, 'سلمت عليه بضحكة الصبح العادية.', {set: 'road', cam: cam([1.2, 1.3, 3.5], [1.25, .98, .85], 34),
  U: ({add}, T) => { gateP(add, 1.8, -.3); handBagAt(add, T, [0.85, 0, 1.05], 1.2, {swing: .01}); },
  C: (t, T) => [me([0.85, 0, 1.05], 1.2, fc(F.joy, t, .5, say(T, [18.7, 20.4])), {hands: [carryFist(1.2), open(160, -600, {rot: -2.6})], squash: 1 + .03 * bang(T, 19.1, 19.9)}),
    who('khalid', [1.75, 0, .65], -1.2, fc(F.joy, t, 1.9, say(T, [19.2, 20.8])), {hands: [open(-150, -580, {rot: -2.4}), {}], squash: 1 + .03 * bang(T, 19.5)}) ]});
S(21.49, 'قال لك: شنطتك خفيفة اليوم.', {set: 'road', cam: cam([2.05, 1.35, 2.75], [1.72, 1.08, .65], 30),
  U: ({add}, T) => {},
  C: (t, T) => [who('khalid', [1.75, 0, .65], -1.15, fc(F.happy, t, 2.4, say(T, [21.7, 23.1])), {hands: [open(-160, -480, {rot: .5}), {}], headRoll: .05 * sin(T * 4)})]});
S(23.56, 'قلت له: أيوه... كيلوين بس.', {set: 'road', cam: cam([.25, 1.35, 2.85], [.82, 1.05, 1.02], 30),
  U: ({add}, T) => handBagAt(add, T, [0.85, 0, 1.05], 1.2, {swing: .015, bob: .01 * sin(T * 7)}),
  C: (t, T) => [me([0.85, 0, 1.05], 1.2, fc(F.smug, t, 1.2, say(T, [23.8, 24.9])), {hands: [carryFist(1.2), open(150, -420, {rot: -.6})]})]});
S(25.23, 'مشيتم معًا إلى الفصل بسرعة.', {set: 'road', cam: cam([-2.2, 1.3, 4.3], [-1.1, .95, 1.05], 38, [1.5, 1.3, 4.3], [1.75, .95, 1.0]),
  U: ({add}, T) => handBagGo(add, T, [[25.23, [-1.7, 0, 1.35]], [28.09, [1.7, 0, 1.3]]], {}, {swing: .035}),
  C: (t, T) => [walk('kobi', T, [[25.23, [-1.7, 0, 1.35]], [28.09, [1.7, 0, 1.3]]], {carry: 1}, fc(F.happy, t, .7), {hands: [carryFist(1.59), carrySwing(T)]}),
    walk('khalid', T, [[25.23, [-2.45, 0, .95]], [28.09, [1.05, 0, .9]]], {}, fc(F.happy, t, 2.2))]});
S(28.09, 'تسبقه ويسبقك بالضحك دائمًا.', {set: 'road', cam: cam([1.1, 1.3, 4.5], [2.05, .9, 1.05], 36),
  U: ({add}, T) => handBagGo(add, T, [[28.09, [1.7, 0, 1.3]], [29.84, [2.5, 0, 1.28]]], {}, {swing: .04}),
  C: (t, T) => [walk('kobi', T, [[28.09, [1.7, 0, 1.3]], [29.84, [2.5, 0, 1.28]]], {carry: 1}, fc(F.joy, t, 1.5), {hands: [carryFist(1.57), carrySwing(T)]}),
    walk('khalid', T, [[28.09, [1.05, 0, .9]], [29.84, [2.95, 0, .88]]], {}, fc(F.joy, t, 2.8, say(T, [28.4, 29.2])))]});

/* ================= ENTER CLASSROOM ================= */
S(29.84, 'دخلت الفصل وضحكتك على وجهك. وشنطتك على كتفك... ترقص تقريبًا.', {set: 'classroom', open: (t, T) => ramp(T, 29.9, 30.25), cam: cam([1.2, 1.6, 2.9], [3.4, .95, 1.3], 40, [0.3, 1.5, 2.9], [1.15, .95, 1.1]),
  U: ({add}, T) => handBagGo(add, T, [[29.84, [4.15, 0, 1.5]], [32.3, [0.85, 0, 1.35]]], {end: -1.6}, {swing: .04}),
  C: (t, T) => [walk('kobi', T, [[29.84, [4.15, 0, 1.5]], [32.3, [0.85, 0, 1.35]]], {end: -1.6, carry: 1}, fc(F.joy, t, .4, say(T, [30.1, 31.4])), {hands: [carryFist(-1.62), carrySwing(T)]}),
    walk('khalid', T, [[29.84, [4.3, 0, 1.9]], [32.3, [2.1, 0, 1.55]]], {end: 1.8}, fc(F.joy, t, 2.0))]});
S(33.88, 'ما كنت تعرف شيئًا عن وزنها. ولا عن اليوم الطويل الجاي.', {set: 'classroom', cam: cam([3.55, 1.65, 3.45], [1.05, .95, 1.3], 39),
  U: ({add}, T) => bagChair(add, 2),
  C: (t, T) => [hSit(fc(F.deadpan, t, .8), {headYaw: .55, hands: [fist(-120, -420, null, {rot: -.3}), {}]}),
    kSit(fc(F.happy, t, 1.7), {hands: [fist(-120, -420, null, {rot: -.2}), {}], headPitch: .25})]});
S(38.86, 'وكنت تمشي مستقيمًا تمامًا.', {set: 'classroom', cam: cam([2.3, 1.25, 3.0], [.1, .9, .7], 36),
  U: ({add}, T) => handBagGo(add, T, [[38.86, [0.6, 0, 1.35]], [40.7, [-0.35, 0, 0.15]]], {end: -2.5}, {swing: .03}),
  C: (t, T) => [walk('kobi', T, [[38.86, [0.6, 0, 1.35]], [40.7, [-0.35, 0, 0.15]]], {end: -2.5, carry: 1}, fc(F.deadpan, t, 1.3), {lean: 0, headPitch: -.06, hands: [carryFist(-2.47), carrySwing(T)]})]});

/* ================= MATH LESSON 1 ================= */
S(41.29, 'أول حصة كانت رياضيات الصبح.', {set: 'classroom', cam: cam([3.7, 2.5, 4.1], [-0.3, 1.05, -1.1], 42),
  U: ({add}, T) => bagChair(add, 2),
  C: (t, T) => [hSit(fc(F.deadpan, t, .6), {h: OUT}), kSit(fc(F.deadpan, t, 1.4), {h: OUT, headPitch: .2})]});
S(43.55, 'المعلمة دخلت الفصل بسرعة كبيرة.', {set: 'classroom', open: (t, T) => ramp(T, 43.6, 43.95), cam: cam([3.5, 2.3, 3.7], [0.05, 1.0, -0.7], 40),
  U: ({add}, T) => bagChair(add, 2),
  C: (t, T) => [walk('teacher', T, [[43.55, [4.3, 0, 1.5]], [44.7, [0.15, 0, -1.25]]], {end: 0}, fc(F.deadpan, t, .9)),
    hSit(fc(F.deadpan, t, .6), {h: OUT}), kSit(fc(F.deadpan, t, 1.4), {h: OUT, headPitch: .15})]});
S(46.13, 'قالت: طلّعوا دفتر الواجب الحين.', {set: 'classroom', cam: cam([0.8, 1.55, 0.4], [-0.25, 1.25, -1.6], 36),
  C: (t, T) => [who('teacher', [-0.2, 0, -1.55], 0, fc(F.deadpan, t, 1.1, say(T, [46.35, 47.9])), {hands: HD('teacher', T, [[0, [{}, {}]], [46.5, [open(-200, -520, {rot: 2.8}), open(210, -500, {rot: .4})]], [47.9, [{}, {}]]], .12)})]});
S(48.31, 'أنت قلبت شنطتك كلها فورًا.', {set: 'classroom', cam: cam([2.4, 1.35, 0.1], [0.55, .85, 1.2], 34),
  U: ({add}, T) => { const k = ramp(T, 48.45, 49.05); const s = wsc(2); BAG(add, lerp(.6, .5, k), lerp(.82, .8, k), lerp(1.7, 1.08, k), {s, ry: .3, tilt: lerp(.05, .42, k)});
    if (T > 49.05) { books3(add, .48, .66, .98, .2); lunchP(add, .88, .69, 1.02, .4); } },
  C: (t, T) => [hSit(fc(act(T, [[0, F.deadpan], [48.6, F.effort]]), t, 1.5), {hands: HD('kobi', T, [[0, [{}, {}]], [48.5, [fist(-150, -390, null, {rot: -.3, over: true}), fist(150, -390, null, {rot: .3, over: true})]]], .1), lean: .3 * ramp(T, 48.4, 48.95), headPitch: .35})]});
S(50.49, 'الكتب طاحت على الأرض.', {set: 'classroom', cam: cam([1.85, 1.25, 3.3], [0.5, .68, 1.5], 38),
  U: ({add}, T) => { books3(add, .42, 0, 1.62, .4); },
  C: (t, T) => [hSit(fc(F.worried, t, 2.2), {h: OUT, headPitch: .5, lean: .1})]});
S(52.05, 'علبة الغداء طاحت بعدها.', {set: 'classroom', cam: cam([1.85, 1.18, 3.3], [0.66, .7, 1.42], 38),
  U: ({add}, T) => lunchP(add, .78, .06 + .05 * bang(T, 52.2), 1.52, .7, .05),
  C: (t, T) => [hSit(fc(F.worried, t, 2.6), {h: OUT, headPitch: .55, hands: [{}, fist(160, -380, null, {rot: -.2})]})]});
S(53.94, 'لكن الدفتر... ما لقيته أبدًا.', {set: 'classroom', cam: cam([1.95, 1.35, 2.8], [0.62, .95, 1.25], 33),
  U: ({add}, T) => { const s = wsc(2); BAG(add, .62, .85, 1.14, {s, ry: .2, tilt: .3}); },
  C: (t, T) => [hSit(fc(F.worried, t, 1.9), {hands: HD('kobi', T, [[0, [fist(-150, -460, null, {rot: -.4, over: true}), fist(150, -460, null, {rot: .4, over: true})]]], .05), headPitch: .35, lean: .25, headYaw: .18 * sin(T * 7)})]});
S(56.34, 'الحقيقة؟ كان تحت علبة الغداء.', {set: 'classroom', cam: cam([2.1, 1.55, 2.8], [0.66, .8, 1.25], 35),
  U: ({add}, T) => { lunchP(add, .66, .7 + ramp(T, 56.9, 57.4) * .04, 1.04, .15, ramp(T, 56.9, 57.4) * .05); noteP(add, .84, .675, 1.1, -.4); },
  C: (t, T) => [hSit(fc(F.worried, t, 1.2), {hands: [{x: -120, y: -430, shape: 'fist', rot: -.3, over: true}, {}], headPitch: .4, lean: .2})]});
S(58.56, 'وأنت ظنيته ناسيه بالبيت أصلًا.', {set: 'classroom', cam: cam([1.9, 1.4, 2.8], [0.64, 1.0, 1.3], 32),
  U: ({add}, T) => { const s = wsc(2); BAG(add, .62, .85, 1.14, {s, ry: .2, tilt: .3}); lunchP(add, .9, .69, 1.04, .3); },
  C: (t, T) => [hSit(fc(F.wide, t, 2.0), {headPitch: .15, hands: [fist(-120, -430, null, {rot: -.3}), fist(140, -420, null, {rot: .3})]})]});
S(60.69, 'والواجب داخله... فاضي تمامًا.', {set: 'classroom', dof: 34, cam: cam([.6, 1.1, 2.2], [.6, .8, 1.2], 30),
  C: t => [{insert: pageDraw(false)}]});
S(61.97, 'خفت المعلمة تشوف الصفحة الفاضية.', {set: 'classroom', cam: cam([1.85, 1.38, 2.75], [0.62, 1.0, 1.3], 32),
  U: ({add}, T) => { const s = wsc(2); BAG(add, .68, .79, 1.02, {s, ry: .15, tilt: .12}); noteP(add, .52, .68, 1.04, -.2); },
  C: (t, T) => [hSit(fc(F.worried, t, .9), {h: 1.9, hands: [fist(-90, -380, null, {rot: -.4}), fist(70, -380, null, {rot: .4})], headYaw: act(T, [[0, -.2], [63.2, -.65], [64.8, .1]], .3), headPitch: .12, lean: .14})]});
S(65.28, 'خفت تزعل منك قدام الفصل.', {set: 'classroom', cam: cam([-0.05, 1.45, -0.6], [0.62, 1.05, 1.28], 27),
  U: ({add}, T) => { const s = wsc(2); BAG(add, .68, .79, 1.02, {s, ry: .15, tilt: .12}); },
  C: (t, T) => [hSit(fc(F.worried, t, 1.6), {h: OUT, hands: [{x: -90 + 3 * sin(T * 30), y: -380, shape: 'fist', rot: -.4}, {x: 70 + 3 * sin(T * 30 + 1), y: -380, shape: 'fist', rot: .4}], headPitch: -.08})]});
S(67.2, 'لذلك قررت تكذب بسرعة كبيرة.', {set: 'classroom', cam: cam([2.0, 1.35, 2.85], [0.62, .98, 1.3], 33),
  U: ({add}, T) => { const s = wsc(2); BAG(add, .68, .79, 1.02, {s, ry: .15, tilt: .12}); },
  C: (t, T) => [hSit(fc(act(T, [[0, F.worried], [67.9, F.annoyed], [68.7, F.deadpan]]), t, 2.3), {headYaw: act(T, [[0, -.7], [68.3, 0]], .15), headPitch: .1 * ramp(T, 68.1, 68.5) - .12 * ramp(T, 68.5, 68.9)})]});
S(69.85, 'المعلمة وقفت جنب طاولتك.', {set: 'classroom', cam: cam([2.55, 1.58, 3.25], [1.1, 1.1, .95], 37),
  U: ({add}, T) => { const s = wsc(2); BAG(add, .68, .79, 1.02, {s, ry: .15, tilt: .12}); },
  C: (t, T) => [who('teacher', [1.38, 0, 1.0], -0.8, fc(F.deadpan, t, 1.0), {headPitch: .18}),
    hSit(fc(F.worried, t, .7), {h: 1.9, hands: [fist(-90, -380, null, {rot: -.4}), fist(70, -380, null, {rot: .4})], headPitch: -.22})]});
S(71.13, 'سألتك بهدوء: وين دفترك؟', {set: 'classroom', cam: cam([0.45, 1.45, 2.75], [1.35, 1.25, 0.95], 34),
  C: (t, T) => [who('teacher', [1.38, 0, 1.0], -0.9, fc(F.deadpan, t, 1.4, say(T, [71.35, 72.6])), {hands: [open(-190, -480, {rot: 2.7}), {}], headPitch: .1})]});
S(73.02, 'قلت بسرعة: نسيته بالبيت.', {set: 'classroom', cam: cam([1.95, 1.38, 2.8], [0.64, 1.0, 1.3], 31),
  U: ({add}, T) => { const s = lerp(wsc(2), wsc(5), ramp(T, 74.25, 74.95)); BAG(add, .68, .66 + .24 * s, 1.12, {s, ry: .15, tilt: lerp(.12, .2, ramp(T, 74.25, 74.95))}); },
  C: (t, T) => [hSit(fc(F.worried, t, 1.1, say(T, [73.2, 74.6])), {hands: [fist(-140, -420, null, {rot: -.5}), fist(150, -420, null, {rot: .5})], headYaw: .3 * sin(T * 3), lean: .1})]});
S(74.91, 'حزام الشنطة ضغط على كتفك.', {set: 'classroom', cam: cam([1.95, 1.42, 2.85], [0.7, 1.06, 1.3], 32),
  U: ({add}, T) => { const s = wsc(5); BAG(add, .94, .85, 1.2, {s, ry: -.5, tilt: .18}); },
  C: (t, T) => [hSit(fc(act(T, [[0, F.annoyed], [75.6, F.worried]]), t, 1.7), {hands: [{x: 170, y: -540, shape: 'fist', rot: .2, over: true}, {}], lean: .08, headPitch: .12})]});
S(77.02, 'مسكت الشنطة بيدينك الاثنتين.', {set: 'classroom', cam: cam([2.0, 1.3, 2.8], [0.66, .95, 1.3], 32),
  U: ({add}, T) => { const s = wsc(5); BAG(add, .88, .84, 1.26, {s, ry: -.3, tilt: .14}); },
  C: (t, T) => [hSit(fc({...F.effort, eyes: .25, red: .3, sweat: .5}, t, 2.5), {hands: [fist(-170, -430, null, {rot: -.4, over: true}), fist(170, -430, null, {rot: .4, over: true})], lean: .2, headPitch: .25})]});
S(78.83, 'ليش صارت ثقيلة كذا فجأة؟', {set: 'classroom', cam: cam([1.8, 1.38, 2.7], [0.66, 1.05, 1.3], 30),
  U: ({add}, T) => { const s = wsc(5); BAG(add, .88, .84, 1.26, {s, ry: -.3, tilt: .14}); },
  C: (t, T) => [hSit(fc(F.wide, t, .4, say(T, [79.4, 80.2])), {hands: [fist(-170, -430, null, {rot: -.4, over: true}), fist(170, -430, null, {rot: .4, over: true})], headPitch: .3, lean: .12})]});
S(81.09, 'المعلمة رفعت الشنطة بنفسها.', {set: 'classroom', cam: cam([2.75, 1.6, 3.3], [1.05, 1.06, 1.05], 37),
  U: ({add}, T) => { const k = ramp(T, 81.25, 82.15); const s = wsc(5); BAG(add, lerp(.64, 1.24, k), lerp(.82, 1.04, k), lerp(1.16, 1.08, k), {s, ry: lerp(.1, .5, k), tilt: lerp(.14, -.12, k)}); },
  C: (t, T) => [who('teacher', [1.44, 0, 1.02], -0.9, fc(act(T, [[0, F.deadpan], [81.5, F.effort]]), t, 1.3), {hands: HD('teacher', T, [[0, [{}, {}]], [81.3, [fist(-160, -420, null, {rot: -.3, over: true}), fist(160, -420, null, {rot: .3, over: true})]]], .12), lean: .25 * ramp(T, 81.2, 81.7), headPitch: .3}),
    hSit(fc(F.worried, t, .9), {headPitch: -.15})]});
S(82.91, 'قالت بدهشة: خمسة كيلو!', {set: 'classroom', label: {text: '5 KG', at: .2, until: 2.05}, cam: cam([0.15, 1.5, 2.55], [1.28, 1.12, 1.05], 33),
  U: ({add}, T) => { const s = wsc(5); BAG(add, 1.26, 1.02, 1.08, {s, ry: .35, tilt: -.1}); },
  C: (t, T) => [who('teacher', [1.44, 0, 1.02], -0.6, fc(F.wide, t, 1.8, say(T, [83.1, 84.1])), {hands: [fist(-160, -430, null, {rot: -.3, over: true}), fist(160, -430, null, {rot: .3, over: true})], headRoll: .08 * bang(T, 83.0)})]});
S(85.14, 'أمس كانت كيلوين بس يا بطل.', {set: 'classroom', cam: cam([.35, 1.45, -1.3], [.95, 1.18, 1.1], 34),
  U: ({add}, T) => { const s = wsc(5); BAG(add, 1.26, 1.02, 1.08, {s, ry: .35, tilt: -.1}); },
  C: (t, T) => [who('teacher', [1.44, 0, 1.02], -0.9, fc(F.raise, t, 1.5, say(T, [85.4, 86.7])), {hands: [fist(-160, -430, null, {rot: -.3, over: true}), fist(160, -430, null, {rot: .3, over: true})]}),
    hSit(fc(F.worried, t, .5), {h: OUT, headPitch: .3, headYaw: -.4})]});
S(87.44, 'أنت ضحكت ضحكة غريبة قصيرة.', {set: 'classroom', cam: cam([1.9, 1.35, 2.75], [0.66, 1.0, 1.3], 31),
  U: ({add}, T) => bagDesk(add, 5),
  C: (t, T) => [hSit(fc(act(T, [[0, F.joy], [88.3, F.smug]]), t, 2.1, say(T, [87.7, 88.4]) * .9), {headRoll: .06 * sin(T * 11) * ramp(T, 87.5, 87.9) * (1 - ramp(T, 88.3, 88.8)), hands: [open(-180, -440, {rot: 2.9}), {}]})]});
S(89.7, 'وقلت: الكتب كثيرة اليوم.', {set: 'classroom', cam: cam([1.75, 1.38, 2.8], [0.66, 1.04, 1.3], 31),
  U: ({add}, T) => bagDesk(add, 5),
  C: (t, T) => [hSit(fc(F.smug, t, 1.4, say(T, [89.9, 91.1])), {hands: [open(-190, -460, {rot: 2.7}), open(190, -460, {rot: .5})], headRoll: .05 * sin(T * 6)})]});
S(91.52, 'كتفك وجعك... وجع حقيقي.', {set: 'classroom', cam: cam([1.65, 1.3, 2.5], [0.66, 1.0, 1.3], 29),
  U: ({add}, T) => bagDesk(add, 5, .2),
  C: (t, T) => [hSit(fc(F.annoyed, t, 2.2), {hands: [{x: 170, y: -540, shape: 'fist', rot: .2, over: true}, {}], lean: .16, headPitch: .2})]});
S(93.55, 'بس ما قلت شي ثاني أبدًا.', {set: 'classroom', cam: cam([2.6, 1.55, 3.35], [0.85, 1.08, 1.3], 36),
  U: ({add}, T) => bagDesk(add, 5),
  C: (t, T) => [hSit(fc(F.deadpan, t, .8), {headYaw: .42 * sin(T * 2.4) * ramp(T, 94.6, 94.9) * (1 - ramp(T, 95.6, 96.0)), hands: [fist(-120, -400, null, {rot: -.4}), fist(120, -400, null, {rot: .4})]}),
    who('teacher', [1.44, 0, 1.02], -0.9, fc(F.suspicious, t, 1.6), {headPitch: .12})]});
S(96.33, 'المعلمة جلستك في مكانك.', {set: 'classroom', cam: cam([3.05, 1.72, 3.15], [0.55, 1.02, 1.05], 38),
  U: ({add}, T) => bagDesk(add, 5),
  C: (t, T) => [who('teacher', [1.44, 0, 1.02], -0.7, fc(F.deadpan, t, 1.2, say(T, [96.6, 97.8])), {hands: [{}, open(170, -440, {rot: .3})]}),
    hSit(fc(F.deadpan, t, .5), {h: act(T, [[0, 1.9], [97.2, OUT]], .3), headPitch: -.1})]});
S(98.31, 'وأعطتك فرصة تفتح الشنطة.', {set: 'classroom', cam: cam([2.55, 1.6, 3.25], [1.12, 1.14, 1.05], 34),
  U: ({add}, T) => bagDesk(add, 5),
  C: (t, T) => [who('teacher', [1.44, 0, 1.02], -0.8, fc(F.raise, t, 2.0, say(T, [98.6, 99.7])), {hands: [open(-170, -450, {rot: 2.7}), open(190, -400, {rot: .6})], headPitch: .05}),
    hSit(fc(F.worried, t, .9), {headPitch: .15})]});
S(100.14, 'أنت هزيت راسك بالنفي بسرعة.', {set: 'classroom', cam: cam([1.9, 1.35, 2.7], [0.66, 1.0, 1.3], 31),
  U: ({add}, T) => bagDesk(add, 5),
  C: (t, T) => [hSit(fc(F.worried, t, 1.5), {headYaw: .5 * sin(T * 10) * ramp(T, 100.3, 100.6) * (1 - ramp(T, 101.8, 102.1)), hands: [open(-180, -480, {rot: 2.8, over: true}), open(180, -480, {rot: .4, over: true})]})]});
S(102.17, 'وقلت: نسيته... أكيد نسيته.', {set: 'classroom', cam: cam([1.8, 1.4, 2.85], [0.66, 1.08, 1.3], 30),
  U: ({add}, T) => bagDesk(add, 5),
  C: (t, T) => [hSit(fc(F.deadpan, t, 2.4, say(T, [102.35, 103.2])), {headYaw: act(T, [[0, 0], [102.6, -.5]], .2), hands: [fist(-120, -400, null, {rot: -.4}), fist(140, -400, null, {rot: .4})]})]});
S(103.58, 'شنطتك ما خفت أبدًا.', {set: 'classroom', cam: cam([2.2, 1.35, 2.9], [0.68, .9, 1.32], 33),
  U: ({add}, T) => bagDesk(add, 5, .2),
  C: (t, T) => [hSit(fc(F.deadpan, t, .7), {lean: .2, headPitch: .28, hands: [{}, {}]})]});
S(105.56, 'نفس الخمسة كيلو... بالضبط.', {set: 'classroom', label: {text: '5 KG', at: .3, until: 2.1}, cam: cam([1.5, 1.22, 2.85], [0.66, .96, 1.3], 32),
  U: ({add}, T) => bagDesk(add, 5, .22),
  C: (t, T) => [hSit(fc(F.deadpan, t, 1.8), {headPitch: .35, lean: .22, hands: [fist(-140, -400, null, {rot: -.4, over: true}), fist(140, -400, null, {rot: .4, over: true})]})]});

/* ================= MATH₂: THE HAND RAISE ================= */
S(107.81, 'بعد شوي بدت حصة الحساب الثانية.', {set: 'classroom', cam: cam([3.9, 2.4, 4.1], [-0.8, 1.05, -1.0], 40),
  U: ({add}, T) => bagDesk(add, 5),
  C: (t, T) => [walk('teacher', T, [[107.81, [0.6, 0, -1.3]], [109.6, [-0.3, 0, -2.2]]], {end: OUT}, fc(F.deadpan, t, 1.1)),
    hSit(fc(F.deadpan, t, .6), {h: OUT}), kSit(fc(F.deadpan, t, 1.4), {h: OUT})]});
S(110.09, 'المعلمة كتبت مسائل على السبورة.', {set: 'classroom', cam: cam([1.7, 1.55, 0.4], [0.0, 1.3, -2.3], 40),
  C: (t, T) => [who('teacher', [0.15, 0, -2.5], OUT, fc(F.deadpan, t, .5), {hands: [{x: 150, y: -640, shape: 'fist', rot: -.2, over: true}, {}], headPitch: -.15})]});
S(112.36, 'سألت: مين حل الصفحة كاملة؟', {set: 'classroom', cam: cam([0.6, 1.58, -0.3], [-0.1, 1.26, -2.0], 35),
  C: (t, T) => [who('teacher', [0.0, 0, -2.1], act(T, [[0, OUT], [112.6, 0.25]], .25), fc(F.raise, t, 1.6, say(T, [112.7, 113.8])), {hands: [open(-220, -500, {rot: 2.8}), open(220, -500, {rot: .5})]})]});
S(114.15, 'أنت رفعت يدك بسرعة كبيرة.', {set: 'classroom', cam: cam([1.95, 1.4, 2.8], [0.72, 1.05, 1.3], 33),
  U: ({add}, T) => bagDesk(add, 5),
  C: (t, T) => [hSit(fc(F.wide, t, .9), {hands: HD('kobi', T, [[0, [{}, {}]], [114.35, [{}, {x: 200, y: -860, shape: 'open', rot: .2, over: true}]]], .08), lean: -.06}),
    kSit(fc(F.deadpan, t, 2.0), {headYaw: -.5})]});
S(116.89, 'قلت بصوت عالٍ وواثق: أنا حليت كل شي.', {set: 'classroom', cam: cam([1.85, 1.38, 2.7], [0.7, 1.0, 1.3], 31),
  U: ({add}, T) => { const s = lerp(wsc(5), wsc(10), ramp(T, 118.3, 119.0)); BAG(add, .66, .66 + .24 * s, 1.1, {s, ry: .15, tilt: lerp(.1, .2, ramp(T, 118.3, 119.0))}); },
  C: (t, T) => [hSit(fc(F.smug, t, 1.5, say(T, [117.1, 118.7])), {hands: [{x: 150, y: -480, shape: 'open', rot: .2}, point(-60, -460, {rot: -.8})], headPitch: -.1})]});
S(118.8, 'أنا حليت كل شي!', {set: 'classroom', label: {text: '10 KG', at: 1.45, until: 1.88}, cam: cam([-0.1, 1.52, -1.1], [0.66, 1.16, 1.28], 32),
  U: ({add}, T) => BAG(add, .98, .66 + .24 * wsc(10), 1.02, {s: wsc(10), ry: .15, tilt: .2}),
  C: (t, T) => [hSit(fc(F.smug, t, 2.2, say(T, [118.95, 120.3])), {h: OUT, hands: [{x: 180, y: -840, shape: 'open', rot: .2}, {}], headPitch: -.14, lean: -.05})]});
S(120.7, 'الحقيقة؟ حليت سؤال واحد بس.', {set: 'classroom', dof: 34, cam: cam([.6, 1.1, 2.2], [.6, .8, 1.2], 30),
  C: t => [{insert: pageDraw(true)}]});
S(123.3, 'بقية الصفحة... كانت فاضية تمامًا.', {set: 'classroom', dof: 34, cam: cam([.6, 1.05, 2.2], [.6, .78, 1.2], 30),
  C: t => [{insert: pageDraw(false)}]});
S(124.45, 'المعلمة قالت: ممتاز يا بطل.', {set: 'classroom', cam: cam([0.7, 1.58, -0.1], [-0.2, 1.26, -1.65], 36),
  C: (t, T) => [who('teacher', [-0.2, 0, -1.6], 0, fc(F.happy, t, 1.3, say(T, [124.7, 126.1])), {hands: HD('teacher', T, [[0, [{}, {}]], [125.2, [fist(-120, -480, null, {rot: -.6}), fist(120, -480, null, {rot: .6})]]], .15)})]});
S(127.31, 'بس شنطتك نزلت على الأرض.', {set: 'classroom', cam: cam([2.0, 1.42, 3.05], [0.66, .88, 1.32], 34),
  U: ({add}, T) => { const s = wsc(10); const y = kf(T, [[127.31, .66 + .24 * s], [127.7, .66 + .24 * s], [127.95, .24 * s]]); BAG(add, lerp(.66, .62, ramp(T, 127.7, 127.95)), y, lerp(1.1, 1.48, ramp(T, 127.7, 127.95)), {s, ry: .15, tilt: lerp(.2, .34, ramp(T, 127.7, 127.95))}); },
  C: (t, T) => [hSit(fc(F.worried, t, 1.1), {hands: HD('kobi', T, [[0, [fist(-160, -440, null, {over: true}), fist(160, -440, null, {over: true})]]], .05), headPitch: act(T, [[0, -.1], [127.8, .35]], .15)})]});
S(129.94, 'صارت عشرة كيلو كاملة الآن.', {set: 'classroom', label: {text: '10 KG', at: .2, until: 2.0}, cam: cam([1.78, 1.36, 3.5], [0.64, .82, 1.45], 34),
  U: ({add}, T) => { const s = wsc(10); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .34}); },
  C: (t, T) => [hSit(fc({...F.effort, eyes: .3, red: .25, sweat: .4}, t, 2.0), {lean: .28, headPitch: .3, hands: [{}, {}]})]});
S(132.18, 'من كيلوين الصبح... لعشرة كيلو.', {set: 'classroom', cam: cam([2.85, 1.6, 3.65], [1.05, .95, 1.32], 35),
  U: ({add}, T) => { const s = wsc(10); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .34}); },
  C: (t, T) => [hSit(fc(F.deadpan, t, .4), {lean: .34, headPitch: .42, hands: [{}, {}]}),
    kSit(fc(F.worried, t, 1.3), {headYaw: act(T, [[0, 0], [132.7, -.6]], .3)})]});
S(134.51, 'خالد الجالس جنبك لاحظ.', {set: 'classroom', cam: cam([3.05, 1.45, 2.9], [1.62, 1.02, 1.32], 31),
  U: ({add}, T) => { const s = wsc(10); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .34}); },
  C: (t, T) => [kSit(fc(F.raise, t, 2.1), {headYaw: -.55, headPitch: .1}),
    hSit(fc(F.deadpan, t, .8), {lean: .34, headPitch: .42, headYaw: .5})]});
S(136.42, 'قال لك: ليش تمشي منحني كذا؟', {set: 'classroom', cam: cam([3.05, 1.4, 2.6], [2.07, 1.05, 1.32], 30),
  C: (t, T) => [kSit(fc(F.worried, t, 1.6, say(T, [136.65, 138.05])), {headYaw: -.6, hands: [point(-170, -450, {rot: 1.1}), {}], headRoll: .06})]});
S(138.57, 'رفعت كتفك... وما جاوبت شي.', {set: 'classroom', cam: cam([1.85, 1.4, 2.75], [0.68, 1.0, 1.32], 31),
  U: ({add}, T) => { const s = wsc(10); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .34}); },
  C: (t, T) => [hSit(fc(F.deadpan, t, 1.9), {hands: [open(-200, -470, {rot: 2.8}), open(200, -470, {rot: .4})], headYaw: .45, lean: .3, headPitch: .3}),
    kSit(fc(F.worried, t, 1.2), {headYaw: -.6})]});
S(140.66, 'بس كتفك... كان يوجع كثير.', {set: 'classroom', cam: cam([1.8, 1.35, 2.65], [0.66, 1.02, 1.32], 28),
  U: ({add}, T) => { const s = wsc(10); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .34}); },
  C: (t, T) => [hSit(fc(F.annoyed, t, 2.6), {hands: [{x: 165 + 14 * sin(T * 3.2), y: -535 + 10 * cos(T * 3.2), shape: 'fist', rot: .2, over: true}, {}], lean: .3, headPitch: .3})]});
S(142.8, 'والمعلمة دخلت بصندوق التجارب.', {set: 'classroom', open: (t, T) => ramp(T, 142.85, 143.2), cam: cam([1.2, 1.6, 2.9], [3.2, .95, 1.35], 40, [0.5, 1.5, 2.9], [1.7, .95, 1.0]),
  U: ({add}, T) => { const p = go('teacher', T, [[142.8, [4.25, 0, 1.5]], [144.6, [1.55, 0, 0.95]]], {}); expBoxP(add, p.pos[0] - .37, .8, p.pos[2] - .08, -.5); },
  C: (t, T) => [walk('teacher', T, [[142.8, [4.25, 0, 1.5]], [144.6, [1.55, 0, 0.95]]], {end: .5}, fc(F.happy, t, 1.2), {hands: [fist(-90, -470, null, {rot: -.4, over: true}), fist(90, -470, null, {rot: .4, over: true})]}),
    hSit(fc(F.deadpan, t, .6), {headYaw: -.4, lean: .3, headPitch: .3})]});
S(145.04, 'ووقفت عند طاولتك أنت وخالد.', {set: 'classroom', cam: cam([3.15, 1.72, 3.45], [1.35, 1.06, 1.1], 37),
  U: ({add}, T) => { const k = ramp(T, 145.5, 146.1); expBoxP(add, lerp(1.37, 1.95, k), lerp(.94, .82, k), lerp(.68, .95, k), lerp(.3, .1, k)); },
  C: (t, T) => [who('teacher', [1.55, 0, 0.95], .45, fc(F.happy, t, 1.7, say(T, [145.3, 146.2])), {hands: HD('teacher', T, [[0, [fist(-90, -470, null, {over: true}), fist(90, -470, null, {over: true})]], [146.1, [{}, {}]]], .1), headPitch: .22}),
    hSit(fc(F.raise, t, 1.1), {headPitch: -.18, lean: .18}),
    kSit(fc(F.raise, t, 2.3), {headPitch: -.15})]});

/* ================= PART 2 props/helpers ================= */
const bottleP = (add, x, y, z, o = {}) => { const g = add(K.group(
  K.mesh(new THREE.CylinderGeometry(.075, .085, .17, 18), K.M('#7fd4d8', {roughness: .15}), 0, -.13, 0),
  K.mesh(new THREE.CylinderGeometry(.03, .075, .07, 18), K.M('#7fd4d8', {roughness: .15}), 0, -.01, 0),
  K.mesh(new THREE.CylinderGeometry(.032, .032, .05, 14), K.M('#c98a4a', {roughness: .7}), 0, .045, 0),
  K.mesh(new THREE.CylinderGeometry(.06, .068, .07, 18), K.M('#3fb3b6', {roughness: .3}), 0, -.17, 0)));
  g.position.set(x, y, z); g.rotation.set(o.pitch || 0, o.spin || 0, o.tilt || 0); return g; };
const BD = [.85, .88, .98]; // bottle base origin on the desk between the boys (desk top y .665)
const shardsP = (add, cx, cz) => { for (let i = 0; i < 16; i++) { const a = i * 2.39, r = .1 + .3 * abs(sin(i * 12.7)), sz = .03 + .05 * abs(sin(i * 7.3));
  const sh = add(K.box(sz, .012, sz * .7, K.M(i % 3 ? '#a8e6ea' : '#eafcff', {roughness: .1}), cx + cos(a) * r, .012, cz + sin(a) * r)); sh.rotation.y = a * 1.7; sh.rotation.z = .15 * sin(i * 3.1); }
  const neck = add(K.mesh(new THREE.CylinderGeometry(.03, .045, .12, 12), K.M('#7fd4d8', {roughness: .15}), cx + .22, .035, cz + .1)); neck.rotation.set(0, .4, PI / 2 - .12); };
const dustP = (add, T, T0, x, z, r = .55) => { const u = (T - T0) / .8; if (u < 0 || u > 1) return;
  for (let i = 0; i < 14; i++) { const a = i * 2.4, w = .5 + .5 * abs(sin(i * 37));
    const b = add(K.mesh(K.S0(), K.M('#e6d0ba', {transparent: true, opacity: (1 - u) * .24, roughness: 1}), x + sin(a) * (r * u + .05), .06 + u * .35 * w, z + cos(a) * (r * u + .05)));
    b.scale.setScalar((.045 + .10 * u) * (0.6 + w * .7)); b.castShadow = false; } };
const sandwichP = (add, x, y, z, ry = 0) => { const g = add(K.group(
  K.rbox(.16, .045, .13, .02, K.M('#f0d9a8', {roughness: .8})),
  K.box(.165, .018, .135, K.M('#7fae4c', {roughness: .8}), 0, -.032, 0),
  K.rbox(.16, .045, .13, .02, K.M('#f0d9a8', {roughness: .8}), 0, -.068, 0)));
  g.position.set(x, y, z); g.rotation.y = ry; return g; };
const kFar = (face, o = {}) => { const a = sits('khalid', [-2.3, 0, -0.43], o.h ?? OUT, face, {seat: .37}); return {...a, ...(o.hands ? {hands: o.hands} : {}), headYaw: o.headYaw || 0, headPitch: o.headPitch || 0, lean: o.lean || 0, headRoll: o.headRoll || 0}; };
const aFar = (face, o = {}) => { const a = sits('kobi', [-0.85, 0, 1.32], o.h ?? OUT, face, {seat: .37}); return {...a, ...(o.hands ? {hands: o.hands} : {}), headYaw: o.headYaw || 0, headPitch: o.headPitch || 0, lean: o.lean || 0, headRoll: o.headRoll || 0}; };
const bagFloor20 = add => { const s = wsc(20); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .34}); };

/* ================= PART 2: SCIENCE CLASS ================= */
S(147.39, 'دخلت حصة العلوم بعد الحساب.', {set: 'classroom', cam: cam([3.7, 2.5, 4.1], [-0.3, 1.05, -1.1], 42),
  U: ({add}, T) => { bagChair(add, 10); expBoxP(add, -2.1, .92, -2.15, .2); },
  C: (t, T) => [walk('teacher', T, [[147.39, [3.4, 0, -0.6]], [149.71, [1.5, 0, -1.15]]], {end: -2.6}, fc(F.deadpan, t, 1.1)),
    hSit(fc(F.deadpan, t, .6), {h: OUT}), kSit(fc(F.deadpan, t, 1.4), {h: OUT})]});
S(149.71, 'المعلمة حطت زجاجة التجارب قدامكم.', {set: 'classroom', cam: cam([3.6, 1.9, 2.9], [1.15, 1.05, 1.0], 36),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [who('teacher', [1.35, 0, 0.3], 0.15, fc(F.deadpan, t, .7, say(T, [150.1, 151.6])), {hands: [open(-120, -430, {rot: 2.9}), open(120, -430, {rot: .3})], lean: .18, headPitch: .2}),
    hSit(fc(F.deadpan, t, .6), {h: OUT}), kSit(fc(F.deadpan, t, 1.4), {h: OUT})]});
S(152.81, 'وقالت: انتبهوا... الزجاجة خفيفة جدًا.', {set: 'classroom', cam: cam([2.6, 1.45, 2.6], [1.25, 1.0, 0.9], 33),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [who('teacher', [1.3, 0, 0.3], 0.3, fc(F.deadpan, t, 1.1, say(T, [153.0, 154.3])), {hands: [point(-60, -560, {rot: 2.6}), {}], headPitch: .08}),
    hSit(fc(F.deadpan, t, .6), {h: OUT})]});
S(154.6, 'لا تلفونها بيد واحدة أبدًا.', {set: 'classroom', cam: cam([2.5, 1.35, 2.4], [1.28, 1.05, .95], 36),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [who('teacher', [1.3, 0, 0.3], 0.3, fc(F.deadpan, t, 1.9, say(T, [154.8, 156.6])), {hands: [point(-90 + 25 * sin(T * 6), -560, {rot: 2.6}), {}], headRoll: .06 * sin(T * 6)}),
    hSit(fc(F.deadpan, t, .6), {h: OUT})]});
S(157.29, 'أنت مسكتها بيد واحدة فورًا.', {set: 'classroom', cam: cam([0.2, 1.4, 2.6], [0.65, 1.0, 1.25], 32),
  U: ({add}, T) => { bagChair(add, 10); const k = ramp(T, 157.35, 157.75); bottleP(add, lerp(BD[0], .38, k), lerp(BD[1], 1.12, k), lerp(BD[2], 1.66, k), {spin: .4 * (1 - k), tilt: .25 * (1 - k)}); },
  C: (t, T) => [hSit(fc(F.deadpan, t, .6), {headYaw: -.3, hands: HD('kobi', T, [[0, [{}, {}]], [157.4, [fist(-190, -540, null, {rot: -.5, over: true}), {}]]], .08)}),
    kSit(fc(F.deadpan, t, 1.4), {h: OUT, headPitch: .15})]});
S(159.77, 'ولفيت بها قدام خالد بسرعة.', {set: 'classroom', cam: cam([0.4, 1.5, 3.4], [.85, .98, 1.3], 36),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, .38, 1.12 + .02 * sin(T * 9), 1.66, {spin: (T - 159.77) * 11, tilt: .3 + .12 * sin(T * 11), pitch: .2 * sin(T * 9)}); },
  C: (t, T) => [hSit(fc(F.smug, t, .8), {hands: [fist(-190, -540, null, {rot: -.5, over: true}), {}], headYaw: -.55, headRoll: .08 * sin(T * 5)}),
    kSit(fc(F.raise, t, 1.6), {headYaw: -.4, hands: [fist(-120, -420, null, {rot: -.3}), {}]})]});
S(162.24, 'كنت تستعرض بها على صاحبك.', {set: 'classroom', cam: cam([0.25, 1.35, 2.55], [.75, .95, 1.28], 32),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, .38, 1.12 - .10 * ramp(T, 163.4, 164.4), 1.66, {spin: (T - 162.24) * 7, tilt: .25, pitch: .15 * sin(T * 8)}); },
  C: (t, T) => [hSit(fc(F.smug, t, 1.3), {hands: [fist(-190, -540 + 60 * ramp(T, 163.4, 164.4), null, {rot: -.5, over: true}), {}], headYaw: -.45, headPitch: -.08}),
    kSit(fc(F.deadpan, t, 1.9), {headYaw: -.35, headRoll: .1})]});

const chalkP = (add, T, T0) => { for (let i = 0; i < 4; i++) { const k = ramp(T, T0 + i * .38, T0 + i * .38 + .3); if (k <= 0) continue; const w = 1.9 * k; add(K.box(w, .055, .012, K.M('#f2f5ea', {roughness: 1}), -2.05 + w / 2, 1.88 - i * .15, -3.0)); } };
const PALM = [.38, 1.12, 1.66]; // verified bottle-in-fist anchor for the raised fist(-190,-540) pose

/* ============ PART 2 batch 2: board lesson, hand-raise, one-hand grab ============ */
S(164.72, 'المعلمة شرحت التجربة على السبورة.', {set: 'classroom', cam: cam([1.3, 1.8, 0.6], [-0.4, 1.8, -2.6], 43),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [who('teacher', [-0.2, 0, -2.3], 2.7, fc(F.deadpan, t, 1.1, say(T, [165.0, 166.6])), {hands: [fist(80 + 16 * sin(T * 3.1), -1140 + 8 * sin(T * 4.3), null, {rot: -.6}), open(-150, -520, {rot: 2.9})], headPitch: .12}),
    hSit(fc(F.deadpan, t, .6), {h: OUT}), kSit(fc(F.deadpan, t, 1.4), {h: OUT, headPitch: .1})]});
S(167.19, 'كتبت خطوات السلامة كلها بحذر.', {set: 'classroom', cam: cam([0.6, 2.0, -0.4], [-0.6, 1.8, -3.0], 38),
  U: ({add}, T) => { bagChair(add, 10); },
  C: (t, T) => [who('teacher', [-1.0, 0, -2.35], PI, fc(F.deadpan, t, .8), {hands: [{}, fist(90 + 18 * sin(T * 5.2), -1160 + 12 * sin(T * 6.7), null, {rot: -.6})], headPitch: .15})]});
S(169.67, 'وقالت: الزجاجة تنمسك بيدين اثنتين.', {set: 'classroom', cam: cam([-1.35, 1.75, 2.6], [1.05, 1.32, -1.1], 38),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [who('teacher', [1.0, 0, -1.0], .35, fc(F.deadpan, t, 1.1, say(T, [169.9, 171.4])), {hands: [open(-150, -540, {rot: -.9}), open(150, -540, {rot: 4.0})], headPitch: .1, lean: .06}),
    hSit(fc(F.deadpan, t, .6), {h: OUT}), kSit(fc(F.deadpan, t, 1.4), {h: OUT})]});
S(172.15, 'وقالت: مين يمسكها الحين قدامنا؟', {set: 'classroom', cam: cam([2.5, 2.35, 3.5], [0.35, 1.25, -1.05], 42),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [who('teacher', [0.7, 0, -1.3], .2, fc(F.deadpan, t, 1.1, say(T, [172.3, 174.2])), {hands: [point(-80 + 45 * sin(T * 1.5), -560, {rot: 2.6}), {}], headRoll: .07 * sin(T * 1.5)}),
    hSit(fc(F.deadpan, t, .6), {h: OUT}), kSit(fc(F.deadpan, t, 1.4), {h: OUT})]});
S(174.88, 'الفصل كله سكت بهدوء تام.', {set: 'classroom', cam: cam([3.6, 2.7, 4.6], [-0.7, 0.85, -0.7], 46),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [who('teacher', [1.2, 0, -1.5], .3, fc(F.deadpan, t, .9), {}),
    hSit(fc(F.deadpan, t, .6), {h: OUT}), kSit(fc(F.deadpan, t, 1.4), {h: OUT}),
    aFar(fc(F.deadpan, t, 2.1), {h: OUT}), kFar(fc(F.deadpan, t, 2.8), {h: OUT})]});
S(177.62, 'أنت رفعت يدك بسرعة كبيرة.', {set: 'classroom', cam: cam([1.55, 1.4, 2.55], [0.62, 1.12, 1.3], 34),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [hSit(fc(F.raise, t, .6), {hands: HD('kobi', T, [[0, [{}, {}]], [177.68, [open(-175, -650, {rot: -.35, over: true}), {}]]], .07), headPitch: -.12, lean: -.05}),
    kSit(fc(F.raise, t, 1.9), {h: OUT, headYaw: .5})]});
S(179.57, 'وقلت: أنا يا أبلة... أنا أمسكها.', {set: 'classroom', cam: cam([1.85, 1.55, 2.85], [0.6, 1.08, 1.28], 36),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [hSit(fc(F.raise, t, .6, say(T, [179.9, 181.8])), {hands: [open(-175, -650 + 12 * sin(T * 6), {rot: -.35, over: true}), {}], headPitch: -.1}),
    kSit(fc(F.deadpan, t, 1.4), {h: OUT, headYaw: .4}),
    who('teacher', [1.5, 0, -0.5], .5, fc(F.deadpan, t, 1.7), {})]});
S(182.72, 'المعلمة قالت: امسكها بيدين اثنتين.', {set: 'classroom', cam: cam([0.9, 1.6, 2.2], [1.4, 1.3, -0.5], 36),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [who('teacher', [1.35, 0, -0.55], .45, fc(F.deadpan, t, 1.1, say(T, [182.9, 184.6])), {hands: [open(-150, -540, {rot: -1.1}), open(150, -540, {rot: 4.2})], headPitch: .18}),
    hSit(fc(F.deadpan, t, .6), {h: OUT, headYaw: -.3})]});
S(185.37, 'أنت هزيت راسك بالموافقة التامة.', {set: 'classroom', cam: cam([1.35, 1.35, 2.35], [0.6, 1.12, 1.3], 31),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, BD[0], BD[1], BD[2], {}); },
  C: (t, T) => [hSit(fc(F.smug, t, .8), {hands: HD('kobi', T, [[0, [open(-175, -650, {rot: -.35, over: true}), {}]], [185.5, [{}, {}]]], .12), headPitch: .16 + .14 * sin(T * 8.5), headYaw: -.25}),
    kSit(fc(F.deadpan, t, 1.4), {h: OUT})]});
S(187.5, 'بس مسكتها بيد واحدة فقط.', {set: 'classroom', cam: cam([0.0, 1.5, 2.8], [0.55, 1.08, 1.3], 34),
  U: ({add}, T) => { bagChair(add, 10); const k = ramp(T, 187.65, 188.05); bottleP(add, lerp(BD[0], PALM[0], k), lerp(BD[1], PALM[1], k), lerp(BD[2], PALM[2], k), {spin: .4 * (1 - k), tilt: .25 * (1 - k)}); },
  C: (t, T) => [hSit(fc(F.suspicious, t, .6), {hands: HD('kobi', T, [[0, [{}, {}]], [187.65, [fist(-190, -540, null, {rot: -.5, over: true}), {}]]], .09), headYaw: -.35, headPitch: .1, lean: .08}),
    kSit(fc(F.raise, t, 1.6), {h: OUT, headYaw: .45}),
    who('teacher', [-0.9, 0, -2.3], PI, fc(F.deadpan, t, 1.3), {hands: [fist(70 + 14 * sin(T * 4), -1140 + 8 * sin(T * 5), null, {rot: -.6}), {}]})]});
S(189.97, 'كنت تبي تبهر خالد جنبك.', {set: 'classroom', cam: cam([0.45, 1.5, 3.35], [0.9, 1.0, 1.32], 39),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, PALM[0], PALM[1] + .015 * sin(T * 7), PALM[2], {spin: (T - 189.97) * 2, tilt: .22}); },
  C: (t, T) => [hSit(fc(F.smug, t, .8), {hands: [fist(-190, -540, null, {rot: -.5, over: true}), {}], headYaw: -.55}),
    kSit(fc(F.raise, t, 1.6), {h: OUT, headYaw: .55, lean: .12})]});
S(192.45, 'وتبين إنك قوي وسريع دائمًا.', {set: 'classroom', cam: cam([0.1, 1.42, 2.7], [0.6, 1.0, 1.3], 31),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, PALM[0], PALM[1] + .02 * sin(T * 9), PALM[2], {spin: (T - 192.55) * 10, tilt: .3 + .1 * sin(T * 11), pitch: .18 * sin(T * 9)}); },
  C: (t, T) => [hSit(fc(F.smug, t, .8), {hands: [fist(-190, -540, null, {rot: -.5, over: true}), fist(185, -430, null, {rot: .5})], headYaw: -.4, headRoll: .07 * sin(T * 5)}),
    kSit(fc(F.deadpan, t, 1.9), {h: OUT, headYaw: .4})]});
S(195.1, 'المعلمة كانت تكتب على السبورة.', {set: 'classroom', cam: cam([1.1, 1.75, -0.3], [-0.7, 1.9, -2.9], 38),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, PALM[0], PALM[1] + .02 * sin(T * 9), PALM[2], {spin: (T - 195.1) * 10, tilt: .3}); },
  C: (t, T) => [who('teacher', [-0.7, 0, -2.3], PI, fc(F.deadpan, t, 1.1), {hands: [fist(85 + 16 * sin(T * 5), -1150 + 10 * sin(T * 6), null, {rot: -.6}), {}], headPitch: .18})]});

/* ============ PART 2 batch 3: spin, bottle flies & breaks, the blame ============ */
const SHARDX = 1.35, SHARDZ = 1.95; // where the bottle lands and shatters
S(197.61, 'وما شافت يدك الواحدة أبدًا.', {set: 'classroom', cam: cam([0.55, 1.6, 3.3], [0.3, 1.08, 1.0], 42),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, PALM[0], PALM[1] + .015 * sin(T * 7), PALM[2], {spin: (T - 197.61) * 3, tilt: .24}); },
  C: (t, T) => [hSit(fc(F.suspicious, t, .6), {hands: [fist(-190, -540, null, {rot: -.5, over: true}), {}], headYaw: .35, headPitch: .08, lean: .08}),
    kSit(fc(F.deadpan, t, 1.4), {h: OUT, headYaw: .4}),
    who('teacher', [-0.9, 0, -2.3], PI, fc(F.deadpan, t, 1.3), {hands: [fist(75 + 14 * sin(T * 4), -1140 + 8 * sin(T * 5), null, {rot: -.6}), {}]})]});
S(199.91, 'بعدين بدأت تلفها بسرعة كبيرة.', {set: 'classroom', cam: cam([0.15, 1.4, 2.65], [0.6, 1.02, 1.3], 32),
  U: ({add}, T) => { bagChair(add, 10); const u = (T - 199.91) ** 2; bottleP(add, PALM[0], PALM[1] + .02 * sin(T * 10), PALM[2], {spin: u * 5.5, tilt: .25 + .09 * u, pitch: .16 * sin(T * 11)}); },
  C: (t, T) => [hSit(fc(F.smug, t, .8), {hands: [fist(-190, -540, null, {rot: -.5, over: true}), {}], headYaw: -.4, headRoll: .06 * sin(T * 6)}),
    kSit(fc(F.worried, t, 1.9), {h: OUT, headYaw: .4, headPitch: .12})]});
S(202.22, 'الزجاجة فلتت من يدك فجأة.', {set: 'classroom', cam: cam([1.35, 1.45, 3.05], [0.95, 0.62, 1.6], 40),
  U: ({add}, T) => { bagChair(add, 10); const k = ramp(T, 202.35, 203.35, ease.out); const x = lerp(PALM[0], SHARDX, k), z = lerp(PALM[2], SHARDZ, k), y = lerp(PALM[1], .3, k) + .45 * sin(k * PI) * (1 - k); bottleP(add, x, y, z, {spin: (T - 202.22) * 13, tilt: .3 + 1.1 * k, pitch: .4 * sin(T * 12)}); },
  C: (t, T) => [hSit(fc(F.wide, t, .6), {hands: HD('kobi', T, [[0, [fist(-190, -540, null, {rot: -.5, over: true}), {}]], [202.3, [fist(-165, -470, null, {rot: -.3, over: true}), {}]]], .08), headYaw: -.3, headPitch: .28}),
    kSit(fc(F.wide, t, 1.9), {h: OUT, headYaw: .5, headPitch: .2})]});
S(204.96, 'طاحت على الأرض وانكسرت بصوت.', {set: 'classroom', cam: cam([2.1, 1.35, 3.7], [1.15, 0.45, 1.75], 38),
  U: ({add}, T) => { bagChair(add, 10); bottleP(add, SHARDX, .09, SHARDZ, {spin: .6, tilt: 1.5, pitch: .2}); dustP(add, T, 205.25, SHARDX, SHARDZ, .3); },
  C: (t, T) => [hSit(fc(F.wide, t, .6), {headYaw: -.2, headPitch: .38, lean: .18}),
    kSit(fc(F.wide, t, 1.9), {h: OUT, headYaw: .45, headPitch: .3})]});
S(207.26, 'قطع الزجاج تناثرت في كل مكان.', {set: 'classroom', cam: cam([1.9, 1.15, 3.3], [1.2, 0.45, 1.85], 42, [1.55, 0.8, 2.7], [1.25, 0.35, 1.9], 38),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc(F.worried, t, .6), {headYaw: -.2, headPitch: .4, lean: .2}),
    kSit(fc(F.worried, t, 1.9), {h: OUT, headYaw: .4, headPitch: .32})]});
S(209.76, 'صوتها سمعه الفصل كله بوضوح.', {set: 'classroom', cam: cam([3.2, 2.4, 4.2], [-0.5, 0.9, -0.5], 44),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [who('teacher', [1.2, 0, -1.5], .3, fc(F.wide, t, .9), {headYaw: -.4, headPitch: .15}),
    hSit(fc(F.worried, t, .6), {h: OUT, headYaw: -.5, headPitch: .3}),
    kSit(fc(F.wide, t, 1.4), {h: OUT, headYaw: -.5, headPitch: .25}),
    aFar(fc(F.wide, t, 2.1), {h: OUT, headYaw: -.4}), kFar(fc(F.wide, t, 2.8), {h: OUT, headYaw: -.4})]});
S(212.55, 'المعلمة سألت: من كسر الزجاجة؟ من؟', {set: 'classroom', cam: cam([-0.35, 2.0, 2.55], [1.1, 1.45, -1.2], 38),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [who('teacher', [1.05, 0, -1.15], .3, fc(F.annoyed, t, 1.1, say(T, [212.7, 214.6])), {hands: [point(-90, -680, {rot: 2.4}), open(150, -460, {rot: 2.9})], headPitch: .12, lean: .1}),
    hSit(fc(F.worried, t, .6), {h: OUT, headYaw: -.3, headPitch: .25})]});
S(215.4, 'أنت نظرت إلى خالد بسرعة كبيرة.', {set: 'classroom', cam: cam([0.55, 1.45, 2.7], [0.65, 1.1, 1.3], 34),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc(F.wide, t, .6), {headYaw: lerp(.35, -.62, ramp(T, 215.52, 215.8)), headPitch: .18}),
    kSit(fc(F.wide, t, 1.9), {h: OUT, headYaw: .3})]});
S(218.71, 'قلبك دق... دق بسرعة مخيفة.', {set: 'classroom', cam: cam([1.45, 1.35, 2.4], [0.62, 1.1, 1.3], 30),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc({...F.worried, sweat: .8, red: .35}, t, .6), {hands: [fist(-115, -425, null, {rot: -.3, over: true}), {}], headPitch: .22, squash: 1 + .045 * abs(sin(T * 9))}),
    kSit(fc(F.worried, t, 1.9), {h: OUT, headYaw: .35})]});
S(221.09, 'وقلت: هو الذي كسرها يا أبلة.', {set: 'classroom', cam: cam([0.7, 1.5, 3.2], [1.2, 1.05, 1.3], 40),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc(F.worried, t, .6, say(T, [221.3, 222.9])), {hands: [point(165, -540, {rot: -.5}), {}], headYaw: -.5, lean: .12}),
    kSit(fc(F.wide, t, 1.9), {h: OUT, headYaw: .5})]});
S(223.79, 'خالد فتح فمه بدهشة كبيرة.', {set: 'classroom', cam: cam([3.3, 1.5, 2.3], [2.02, 1.12, 1.32], 34),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [kSit(fc({...F.wide, mouthOpen: .9}, t, 1.6), {headYaw: -.25, hands: [open(-135, -470, {rot: -.6}), open(135, -470, {rot: 3.7})]}),
    hSit(fc(F.worried, t, .6), {h: OUT, headYaw: -.4})]});
S(226.1, 'قال: أنا؟ أنا ما لمستها أبدًا.', {set: 'classroom', cam: cam([3.15, 1.55, 2.45], [2.0, 1.1, 1.32], 36),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [kSit(fc(F.wide, t, 1.6, say(T, [226.3, 228.4])), {headYaw: -.2, headRoll: .08 * sin(T * 5), hands: [open(-160, -470, {rot: -.8}), open(160, -470, {rot: 3.9})]}),
    hSit(fc(F.worried, t, .6), {h: OUT, headYaw: -.35, headPitch: .15})]});
S(229.6, 'المعلمة نظرت إلى خالد طويلًا.', {set: 'classroom', cam: cam([0.4, 1.55, 2.6], [1.5, 1.3, -0.2], 38),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [who('teacher', [1.3, 0, -0.7], .36, fc(F.suspicious, t, 1.1), {hands: [{x: 49, y: -718, shape: 'fist', rot: -.12}, {x: -49, y: -692, shape: 'fist', rot: 3.2}], headPitch: .1}),
    kSit(fc(F.worried, t, 1.9), {h: OUT, headYaw: -.2})]});

/* ============ PART 2 batch 4: interrogation, bag falls & becomes 20kg, the stare ============ */
S(232.06, 'وسألته: أنت كنت واقف جنبها؟', {set: 'classroom', cam: cam([0.85, 1.75, 2.7], [1.8, 1.25, 0.1], 40),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [who('teacher', [1.5, 0, -0.5], .29, fc(F.annoyed, t, 1.1, say(T, [232.3, 233.9])), {hands: [point(120, -560, {rot: 2.6}), open(140, -430, {rot: 2.9})], headPitch: .14}),
    kSit(fc(F.worried, t, 1.9), {headYaw: -.3, headPitch: .1}),
    hSit(fc(F.worried, t, .6), {h: OUT, headPitch: .3})]});
S(234.48, 'خالد قال الحقيقة كاملة فورًا.', {set: 'classroom', cam: cam([3.25, 1.5, 2.35], [2.02, 1.12, 1.32], 34),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [kSit(fc(F.worried, t, 1.6, say(T, [234.7, 236.4])), {headYaw: -.2, hands: [open(-155, -480 + 8 * sin(T * 5), {rot: -.7}), open(155, -480 + 8 * cos(T * 5), {rot: 3.8})]}),
    hSit(fc(F.worried, t, .6), {h: OUT, headPitch: .32})]});
S(237.01, 'بس المعلمة ما صدقته أبدًا.', {set: 'classroom', cam: cam([0.5, 1.55, 2.3], [1.45, 1.3, -0.4], 37),
  U: ({add}, T) => { bagChair(add, 10); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [who('teacher', [1.45, 0, -0.6], .35, fc(F.suspicious, t, 1.1), {hands: [{x: 49, y: -718, shape: 'fist', rot: -.12}, {x: -49, y: -692, shape: 'fist', rot: 3.2}], headRoll: .1 * sin(T * 3.1), headPitch: .12}),
    kSit(fc(F.worried, t, 1.9), {headYaw: -.25, headPitch: .18})]});
S(239.48, 'شنطتك انزلقت من كتفك فجأة.', {set: 'classroom', cam: cam([1.6, 1.45, 2.9], [0.65, 0.95, 1.45], 36),
  U: ({add}, T) => { const s = wsc(10), k = ramp(T, 239.7, 240.4, ease.in); BAG(add, lerp(.6, .62, k), lerp(.82, .24 * s - .04 * sin(k * PI), k), lerp(1.7, 1.55, k), {s, ry: lerp(.15, .3, k), tilt: lerp(.06, .34, k)}); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc(F.wide, t, .6), {hands: [fist(-140, -390, null, {rot: .3}), fist(140, -390, null, {rot: -.3})], headYaw: -.2, headPitch: .32, lean: .14}),
    kSit(fc(F.wide, t, 1.9), {headYaw: -.3})]});
S(241.96, 'سقطت على الأرض بصوت ثقيل.', {set: 'classroom', cam: cam([1.7, 1.15, 3.1], [0.7, 0.72, 1.6], 38),
  U: ({add}, T) => { const s = wsc(10); BAG(add, .62, .24 * s, 1.52, {s, ry: .3, tilt: .34}); shardsP(add, SHARDX, SHARDZ); dustP(add, T, 242.1, .62, 1.55, .4); },
  C: (t, T) => [hSit(fc(F.wide, t, .6), {headYaw: -.25, headPitch: .36, lean: .16, squash: 1 + .04 * bang(T, 242.2)}),
    kSit(fc(F.wide, t, 1.9), {headYaw: -.3, headPitch: .2})]});
S(244.93, 'صارت عشرين كيلو كاملة الآن.', {set: 'classroom', cam: cam([1.72, 1.3, 3.05], [0.62, 0.9, 1.6], 38, [1.45, 1.0, 2.65], [0.68, 0.85, 1.75], 35),
  U: ({add}, T) => { const s = lerp(wsc(10), wsc(20), ramp(T, 245.1, 246.2)); BAG(add, .62, .24 * s, 1.52, {s, ry: .3, tilt: .34}); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc(F.worried, t, .6), {headYaw: -.2, headPitch: .38, lean: .2}),
    kSit(fc(F.worried, t, 1.9), {headYaw: -.3, headPitch: .22})]});
S(246.91, 'من كيلوين الصبح... لعشرين كيلو.', {set: 'classroom', tint: '#e6d9ee', cam: cam([1.8, 1.02, 3.2], [0.65, 0.68, 1.6], 38),
  U: ({add}, T) => { const s = lerp(wsc(2), wsc(20), ramp(T, 247.3, 248.7)); BAG(add, .62, .24 * s, 1.52, {s, ry: .3, tilt: .34}); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc(F.worried, t, .6), {headPitch: .4, lean: .22})]});
S(249.36, 'أنت جلست وما قدرت تقوم.', {set: 'classroom', cam: cam([1.55, 1.35, 2.7], [0.62, 1.0, 1.35], 34),
  U: ({add}, T) => { bagFloor20(add); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc({...F.effort, sweat: .7}, t, .6), {hands: [fist(-150, -400, null, {rot: .3}), fist(150, -400, null, {rot: -.3})], headPitch: .3 + .05 * sin(T * 2.3), lean: .24 + .07 * sin(T * 2.3), squash: 1 + .03 * sin(T * 4.6)}),
    kSit(fc(F.worried, t, 1.9), {headYaw: -.3, headPitch: .15})]});
S(251.86, 'المعلمة قالت: خالد ينظف المختبر اليوم.', {set: 'classroom', cam: cam([0.3, 1.55, 2.5], [1.5, 1.3, -0.3], 38),
  U: ({add}, T) => { bagFloor20(add); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [who('teacher', [1.45, 0, -0.55], .35, fc(F.annoyed, t, 1.1, say(T, [252.1, 253.7])), {hands: [point(130, -560, {rot: 2.6}), {}], headPitch: .15}),
    kSit(fc(F.worried, t, 1.9), {headYaw: -.25, headPitch: .2})]});
S(254.29, 'وقالت: خالد ممنوع من التجارب أسبوعًا.', {set: 'classroom', cam: cam([0.7, 1.55, 1.9], [1.45, 1.35, -0.55], 34),
  U: ({add}, T) => { bagFloor20(add); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [who('teacher', [1.45, 0, -0.55], .35, fc(F.annoyed, t, 1.1, say(T, [254.5, 256.4])), {hands: [open(-60, -620, {rot: -1.3}), {}], headPitch: .16, lean: .08}),
    kSit(fc(F.worried, t, 1.9), {headYaw: -.25, headPitch: .22})]});
S(257.8, 'خالد طالع فيك... نظرة طويلة.', {set: 'classroom', cam: cam([1.3, 1.45, 2.9], [1.32, 1.1, 1.32], 38),
  U: ({add}, T) => { bagFloor20(add); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc(F.worried, t, .6), {headYaw: -.2, headPitch: .22}),
    kSit(fc(F.suspicious, t, 1.9), {h: 4.71, headYaw: 0, headPitch: .08})]});
S(259.81, 'نظرة ما تنساها أبدًا.', {set: 'classroom', cam: cam([3.2, 1.5, 2.4], [2.05, 1.15, 1.32], 32, [2.95, 1.42, 2.15], [2.08, 1.18, 1.32], 28),
  U: ({add}, T) => { bagFloor20(add); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [kSit(fc(F.suspicious, t, 1.9), {headYaw: -.3, headPitch: .05}),
    hSit(fc(F.worried, t, .6), {h: OUT, headPitch: .3})]});
S(262.3, 'وبعد الحصة جلس بعيدًا عنك.', {set: 'classroom', cam: cam([2.8, 2.2, 4.0], [-0.9, 0.85, -0.3], 46),
  U: ({add}, T) => { bagFloor20(add); shardsP(add, SHARDX, SHARDZ); },
  C: (t, T) => [hSit(fc(F.worried, t, .6), {h: OUT, headYaw: -.5, headPitch: .25}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .15})]});

/* ============ PART 2 batch 5: break alone, sandwich offering ============ */
const bagFloor20F = add => { const s = wsc(20); BAG(add, -0.5, .24 * s, 1.55, {s, ry: .3, tilt: .34}); };
const sandwichAt = (add, T, path, y = .92) => { const p = go('kobi', T, path, {carry: 1}); const F = [sin(p.yaw), cos(p.yaw)]; sandwichP(add, p.pos[0] + F[0] * .34, y + (p.hipY || 0) * BODY_U, p.pos[2] + F[1] * .34, p.yaw); };
S(264.18, 'ما جلس جنبك في الفسحة أبدًا.', {set: 'classroom', cam: cam([2.6, 2.0, 3.8], [-0.7, 0.9, -0.2], 45),
  U: ({add}, T) => { bagFloor20(add); },
  C: (t, T) => [hSit(fc(F.worried, t, .6), {h: OUT, headYaw: -.55, headPitch: .28}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .18})]});
S(267.71, 'أنت أكلت سندويشك لوحدك بهدوء.', {set: 'classroom', cam: cam([1.5, 1.4, 2.6], [0.62, 1.08, 1.3], 33),
  U: ({add}, T) => { bagFloor20(add); sandwichP(add, .55, .7, .95, .3); },
  C: (t, T) => [hSit(fc(F.deadpan, t, .6), {hands: [fist(-125, -445 + 28 * sin(T * 2.2), null, {rot: -.4}), {}], headPitch: .2, headYaw: -.2}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .2})]});
S(270.18, 'الشنطة جنبك على الأرض الثقيلة.', {set: 'classroom', cam: cam([1.45, 0.85, 2.85], [0.62, 0.68, 1.55], 37, [1.4, 0.9, 2.6], [0.62, 0.72, 1.55], 35),
  U: ({add}, T) => { bagFloor20(add); },
  C: (t, T) => [hSit(fc(F.worried, t, .6), {h: OUT, headPitch: .35, headYaw: -.25}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .2})]});
S(272.66, 'كل ما تحاول تشيلها تفشل وتفشل.', {set: 'classroom', cam: cam([1.6, 1.25, 2.8], [0.62, 0.8, 1.42], 36),
  U: ({add}, T) => { const s = wsc(20); BAG(add, .62, .24 * s + .012 * abs(sin(T * 3.4)), 1.52, {s, ry: .3, tilt: .34 + .05 * sin(T * 3.4)}); },
  C: (t, T) => [hSit(fc({...F.effort, sweat: .6}, t, .6), {hands: [fist(-145, -360, null, {rot: .3}), fist(145, -360, null, {rot: -.3})], headPitch: .34, lean: .3 + .05 * sin(T * 3.4)}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .3})]});
S(275.63, 'والسؤال صار يوجعك أكثر:', {set: 'classroom', cam: cam([1.5, 1.35, 2.55], [0.62, 1.08, 1.32], 32),
  U: ({add}, T) => { bagFloor20(add); },
  C: (t, T) => [hSit(fc(F.worried, t, .6), {hands: [fist(-105, -465, null, {rot: -.5, over: true}), {}], headPitch: .26, headYaw: -.3}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .22})]});
S(277.61, 'لو كذبت كذبة ثانية... كم بتصير؟', {set: 'classroom', cam: cam([1.35, 1.3, 2.5], [0.62, 1.05, 1.35], 30, [1.28, 1.34, 2.4], [0.62, 1.12, 1.35], 29),
  U: ({add}, T) => { bagFloor20(add); },
  C: (t, T) => [hSit(fc({...F.worried, sweat: .5}, t, .6), {hands: [fist(-95, -480, null, {rot: -.4, over: true}), fist(95, -480, null, {rot: .4, over: true})], headPitch: .2, headYaw: -.25}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .25})]});
S(280.3, 'جلست عند طاولة بعيدة لوحدك.', {set: 'classroom', cam: cam([1.8, 2.1, 4.2], [-1.3, 0.9, 0.6], 46),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [aFar(fc(F.worried, t, .8), {h: OUT, headPitch: .3}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .2})]});
S(283.6, 'أخرجت سندويشك بهدوء شديد كبير.', {set: 'classroom', cam: cam([0.6, 1.45, 1.15], [-0.92, 1.0, 1.2], 36),
  U: ({add}, T) => { bagFloor20F(add); sandwichP(add, -0.72, .7, 1.05, .35); },
  C: (t, T) => [aFar(fc(F.deadpan, t, .8), {hands: [fist(-130, -405 + 6 * sin(T * 3), null, {rot: .3}), fist(130, -405 + 6 * cos(T * 3), null, {rot: -.3})], headPitch: .24})]});
S(285.53, 'قسمته نصفين مثل العادة دايمًا.', {set: 'classroom', cam: cam([0.45, 1.5, 1.2], [-0.9, 0.95, 1.15], 34),
  U: ({add}, T) => { bagFloor20F(add); sandwichP(add, -0.88, .7, 1.02, .5); sandwichP(add, -0.62, .7, 1.1, -.2); },
  C: (t, T) => [aFar(fc(F.deadpan, t, .8), {hands: [fist(-105 + 14 * sin(T * 2.4), -445, null, {rot: -.4}), fist(105 - 14 * sin(T * 2.4), -445, null, {rot: .4})], headPitch: .26})]});
S(288.01, 'ومشيت به لطاولة خالد القريبة.', {set: 'classroom', cam: cam([0.85, 1.9, 3.35], [-1.72, 0.95, 0.1], 44),
  U: ({add}, T) => { bagFloor20F(add); sandwichAt(add, T, [[288.01, [-0.85, 0, 1.32]], [289.2, [-1.65, 0, 0.55]], [290.2, [-1.78, 0, 0.12]]]); },
  C: (t, T) => [walk('kobi', T, [[288.01, [-0.85, 0, 1.32]], [289.2, [-1.65, 0, 0.55]], [290.2, [-1.78, 0, 0.12]]], {end: -2.2, carry: 1}, fc(F.worried, t, .8), {hands: [fist(-160, -510, null, {rot: -.5, over: true}), {}], headPitch: .12}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headYaw: .35, headPitch: .15})]});
S(290.48, 'قلت له: خذ نصي يا صاحبي.', {set: 'classroom', cam: cam([-0.85, 1.5, -1.55], [-2.05, 1.02, -0.15], 42),
  U: ({add}, T) => { bagFloor20F(add); sandwichP(add, -2.08, .92, -0.16, -.5); },
  C: (t, T) => [who('kobi', [-1.78, 0, 0.12], -2.2, fc(F.worried, t, .8, say(T, [290.7, 292.3])), {hands: [fist(-160, -510, null, {rot: -.5, over: true}), {}], headPitch: .1, lean: .1}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headYaw: .5, headPitch: .22})]});

/* ============ PART 2 batch 6: refusal, announcement, name on board ============ */
const chalkTextP = (add, txt, x, y, z, w, h, fs = 84) => { const c = document.createElement('canvas'); c.width = 640; c.height = 180; const g = c.getContext('2d'); g.font = 'bold ' + fs + 'px sans-serif'; g.fillStyle = '#f2f5ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 320, 96); return add(K.mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, opacity: 0}), x, y, z)); };
const boardPatch = add => add(K.box(1.9, .62, .012, K.M('#3a7563', {roughness: .95}), -0.5, 1.8, -3.005));
S(293.56, 'خالد نظر إلى السندويش بهدوء.', {set: 'classroom', cam: cam([-1.05, 1.45, -1.5], [-2.28, 1.08, -0.4], 36),
  U: ({add}, T) => { bagFloor20F(add); sandwichP(add, -2.08, .92, -0.16, -.5); },
  C: (t, T) => [who('kobi', [-1.78, 0, 0.12], -2.2, fc(F.worried, t, .8), {hands: [fist(-160, -510, null, {rot: -.5, over: true}), {}], headPitch: .12}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headYaw: .4, headPitch: .3})]});
S(295.72, 'ثم نظر إليك أنت طويلًا جدًا.', {set: 'classroom', cam: cam([-1.15, 1.42, -1.45], [-2.28, 1.12, -0.42], 33),
  U: ({add}, T) => { bagFloor20F(add); sandwichP(add, -2.08, .92, -0.16, -.5); },
  C: (t, T) => [who('kobi', [-1.78, 0, 0.12], -2.2, fc(F.worried, t, .8), {hands: [fist(-160, -510, null, {rot: -.5, over: true}), {}], headPitch: .14}),
    kFar(fc({...F.deadpan, brow: [-.3, .35, .05, -.05], smile: -.1}, t, 2.8), {h: OUT, headYaw: .55, headPitch: .02})]});
S(299.11, 'وقال: أنا مو جوعان اليوم أبدًا.', {set: 'classroom', cam: cam([-1.1, 1.48, -1.5], [-2.28, 1.1, -0.42], 35),
  U: ({add}, T) => { bagFloor20F(add); sandwichP(add, -2.08, .92, -0.16, -.5); },
  C: (t, T) => [who('kobi', [-1.78, 0, 0.12], -2.2, fc(F.worried, t, .8), {hands: [fist(-160, -510, null, {rot: -.5, over: true}), {}], headPitch: .16}),
    kFar(fc(F.deadpan, t, 2.8, say(T, [299.3, 300.9])), {h: OUT, headYaw: .45, headRoll: .06 * sin(T * 3), hands: [fist(-120, -380, null, {rot: .3}), fist(120, -380, null, {rot: -.3})]})]});
S(301.87, 'رجعت السندويش لطاولتك وحيدًا.', {set: 'classroom', cam: cam([0.7, 1.8, 3.3], [-1.35, 0.95, 0.6], 43),
  U: ({add}, T) => { bagFloor20F(add); sandwichAt(add, T, [[301.87, [-1.78, 0, 0.12]], [302.7, [-1.45, 0, 0.75]], [303.3, [-0.85, 0, 1.32]]], .68); },
  C: (t, T) => [walk('kobi', T, [[301.87, [-1.78, 0, 0.12]], [302.7, [-1.45, 0, 0.75]], [303.3, [-0.85, 0, 1.32]]], {end: PI, carry: 1}, fc(F.worried, t, .8), {hands: [fist(-140, -430, null, {rot: -.3}), {}], headPitch: .2}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headYaw: .3, headPitch: .18})]});
S(303.4, 'أكلت وأنت تحس بطعم غريب.', {set: 'classroom', cam: cam([0.55, 1.45, 1.2], [-0.88, 1.02, 1.28], 35),
  U: ({add}, T) => { bagFloor20F(add); sandwichP(add, -0.95, .7, 1.0, .35); },
  C: (t, T) => [aFar(fc(F.worried, t, .8), {hands: [fist(-125, -445 + 26 * sin(T * 2), null, {rot: -.4}), {}], headPitch: .22, headYaw: -.15})]});
S(305.88, 'المعلمة دخلت الفصل بعد الفسحة.', {set: 'classroom', open: (t, T) => ramp(T, 306.0, 306.5), cam: cam([3.5, 2.1, 4.1], [1.3, 1.0, 0.8], 44),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [walk('teacher', T, [[305.88, [4.25, 0, 1.5]], [307.5, [1.6, 0, 0.7]]], {end: .45}, fc(F.deadpan, t, 1.1)),
    aFar(fc(F.worried, t, .8), {h: OUT, headYaw: .3, headPitch: -.08})]});
S(308.37, 'وقالت: الزجاجة ثمنها غالٍ جدًا.', {set: 'classroom', cam: cam([0.2, 1.55, 2.2], [1.55, 1.35, -0.2], 37),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [who('teacher', [1.55, 0, -0.4], .3, fc(F.annoyed, t, 1.1, say(T, [308.6, 310.3])), {hands: [open(-140, -480, {rot: -.8}), open(140, -480, {rot: 3.9})], headPitch: .14}),
    aFar(fc(F.worried, t, .8), {h: OUT, headYaw: .3, headPitch: -.05})]});
S(311.68, 'المدرسة بتشتري غيرها بكرة بدري.', {set: 'classroom', cam: cam([0.9, 1.5, 2.3], [1.52, 1.32, -0.35], 35),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [who('teacher', [1.55, 0, -0.4], .3, fc(F.deadpan, t, 1.1, say(T, [311.9, 313.5])), {hands: [fist(-55, -415, null, {rot: -.3}), fist(55, -415, null, {rot: .3})], headPitch: .12}),
    aFar(fc(F.worried, t, .8), {h: OUT, headYaw: .3, headPitch: -.02})]});
S(314.24, 'وخالد... بيتحمل التنظيف اليوم كله.', {set: 'classroom', cam: cam([0.5, 1.6, 2.4], [1.0, 1.4, -1.2], 39),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [who('teacher', [1.3, 0, -0.9], 2.6, fc(F.annoyed, t, 1.1, say(T, [314.5, 316.0])), {hands: [point(-110, -610, {rot: 2.5}), {}], headYaw: -.3, headPitch: .1}),
    aFar(fc(F.worried, t, .8), {h: OUT, headYaw: .3, headPitch: .05})]});
S(316.23, 'أنت بلعت ريقك بصعوبة كبيرة.', {set: 'classroom', cam: cam([0.55, 1.45, 1.2], [-0.88, 1.08, 1.3], 32),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [aFar(fc({...F.worried, sweat: .6}, t, .8), {hands: [fist(-85, -460, null, {rot: -.4, over: true}), {}], headPitch: .16 + .13 * sin(T * 3.6), headRoll: .05 * sin(T * 3.6)})]});
S(318.7, 'شنطتك كانت على الأرض جنبك.', {set: 'classroom', cam: cam([0.2, 0.95, 2.9], [-0.52, 0.68, 1.55], 38),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [aFar(fc(F.worried, t, .8), {h: OUT, headPitch: .35})]});
S(321.18, 'كل ما تسمع اسم خالد... تثقل.', {set: 'classroom', cam: cam([0.25, 1.05, 3.0], [-0.55, 1.0, 1.5], 40, [0.05, 1.05, 2.9], [-0.55, 1.05, 1.5], 40),
  U: ({add}, T) => { const s = wsc(20) * (1 + .035 * sin(T * 2.4)); BAG(add, -0.5, .24 * s, 1.55, {s, ry: .3, tilt: .34 + .02 * sin(T * 2.4)}); },
  C: (t, T) => [aFar(fc(F.worried, t, .8), {h: OUT, headPitch: .32})]});
S(324.39, 'ليش السكوت صار أثقل من الكلام؟', {set: 'classroom', cam: cam([3.4, 2.5, 4.4], [-1.0, 0.95, -0.4], 46),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [who('teacher', [1.3, 0, -1.4], .3, fc(F.deadpan, t, 1.1), {}),
    aFar(fc(F.deadpan, t, .8), {h: OUT, headPitch: .2}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .15})]});
S(326.74, 'والمعلمة كتبت اسمه على السبورة.', {set: 'classroom', cam: cam([0.8, 1.9, -0.5], [-0.6, 1.82, -3.0], 36),
  U: ({add}, T) => { boardPatch(add); chalkTextP(add, 'خالد', -0.5, 1.9, -2.99, 1.15, .33, 92).material.opacity = ramp(T, 327.9, 328.5); },
  C: (t, T) => [who('teacher', [-0.55, 0, -2.35], PI, fc(F.deadpan, t, 1.1), {hands: [fist(80 + 14 * sin(T * 5), -1150 + 10 * sin(T * 6.3), null, {rot: -.6}), {}], headPitch: .18})]});
S(329.12, 'تحت كلمة: تنظيف المختبر اليوم.', {set: 'classroom', cam: cam([1.05, 1.8, -0.1], [-0.5, 1.78, -3.0], 41),
  U: ({add}, T) => { boardPatch(add); chalkTextP(add, 'خالد', -0.5, 1.9, -2.99, 1.15, .33, 92).material.opacity = 1; chalkTextP(add, 'تنظيف المختبر اليوم', -0.5, 1.62, -2.99, 1.85, .3, 60).material.opacity = ramp(T, 329.5, 330.2); },
  C: (t, T) => [who('teacher', [0.35, 0, -2.2], PI - .4, fc(F.deadpan, t, 1.1), {hands: [point(110, -1050, {rot: 2.2}), {}], headPitch: .12})]});
S(331.88, 'والفسحة خلصت بسرعة غريبة.', {set: 'classroom', cam: cam([3.6, 2.6, 4.6], [-0.8, 0.9, -0.6], 46),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [aFar(fc(F.deadpan, t, .8), {h: OUT, headPitch: .25})]});
S(334.12, 'وجت الحصة اللي بتكشفك أكثر.', {set: 'classroom', open: (t, T) => ramp(T, 334.35, 334.95), cam: cam([-2.2, 1.65, 3.2], [1.0, 1.12, 1.3], 48),
  U: ({add}, T) => { bagFloor20F(add); },
  C: (t, T) => [aFar(fc(F.worried, t, .8), {h: OUT, headYaw: .45, headPitch: -.05}),
    who('teacher', [3.55, 0, 1.45], -1.57, fc(F.deadpan, t, 1.1), {})]});


/* ================= PART 3 (Gate 2 test shots — look frames before full write) ================= */
const bagDrag = (add, T, path, kg = 20) => { const p = go('kobi', T, path, {carry: 1}); const s = wsc(kg);
  BAG(add, p.pos[0] - sin(p.yaw) * .42 - cos(p.yaw) * .16, .24 * s, p.pos[2] - cos(p.yaw) * .42 + sin(p.yaw) * .16, {s, ry: p.yaw - PI / 2, tilt: .16}); return p; };
S(342.0, 'أنت جررت شنطتك وراءك ببطء.', {set: 'schoolyard', cam: cam([-1.9, 1.25, 3.3], [-2.3, .85, 1.15], 38, [-0.9, 1.2, 3.4], [-0.6, .8, 1.2], 38),
  U: ({add}, T) => { bagDrag(add, T, [[342, [-3.4, 0, 1.2]], [346.5, [0.4, 0, 1.2]]], 20); },
  C: (t, T) => [walk('kobi', T, [[342, [-3.4, 0, 1.2]], [346.5, [0.4, 0, 1.2]]], {carry: 1, end: 1.35}, fc(F.effort, t, .6), {hands: [fist(-95, -335, null, {rot: .25}), {}], lean: .2, headPitch: .28}),
    walk('sam', T, [[342, [-1.2, 0, -.7]], [345.5, [2.6, 0, -.9]]], {end: 1.5}, fc(F.happy, t, 2.2)),
    who('layla', [2.3, 0, -1.6], .4, fc(F.happy, t, 3.1), {hands: [open(-140, -540, {rot: 2.9}), {}]}) ]});
S(348.5, 'درج المدرسة صار جبلًا عاليًا.', {set: 'stairs', cam: cam([1.5, 1.05, 4.5], [0, 1.35, -.6], 40), U: ({add}, T) => { const s = wsc(20); BAG(add, .25, kf(T, [[348.5, .26], [349.35, .26], [349.75, .26], [350.55, .64], [350.95, .64], [351.3, .64]]), kf(T, [[348.5, 2.15], [349.35, 1.35], [349.75, 1.35], [350.55, .77], [350.95, .77], [351.3, .77]]), {s, ry: PI - .4, tilt: .18 + .03 * abs(sin(T * 9))}); }, C: (t, T) => [walk('kobi', T, [[348.5, [.25, 0, 1.75]], [349.1, [.25, .19, 1.05]], [349.75, [.25, .19, 1.05]], [350.3, [.25, .57, .49]], [350.95, [.25, .57, .49]], [351.3, [.25, .57, .49]]], {end: PI}, fc({...F.effort, sweat: .35}, t, .6), {hands: [fist(-95, -335, null, {rot: .25}), {}], lean: act(T, [[348.5, .36], [351.3, .46]], .3), headPitch: .3, headYaw: -.5}) ]})
S(351.30, 'تصعد درجة... وتستريح خمسًا.', {set: 'stairs', cam: cam([1.35, .85, 2.7], [0, 1.5, -.7], 42), U: ({add}, T) => { const s = wsc(20); BAG(add, .25, kf(T, [[351.3, .64], [352.0, 1.02], [352.35, 1.4], [352.9, 1.4]]), kf(T, [[351.3, .77], [352.0, .21], [352.35, -.35], [352.9, -.35]]), {s, ry: PI - .4, tilt: .2 + .03 * abs(sin(T * 9))}); }, C: (t, T) => [walk('kobi', T, [[351.3, [.25, .57, .49]], [351.75, [.25, .95, -.07]], [352.0, [.25, .95, -.07]], [352.35, [.25, 1.33, -.63]], [352.9, [.25, 1.33, -.63]]], {end: PI}, fc({...F.effort, sweat: .55}, t, .6), {hands: [fist(-95, -335, null, {rot: .25}), {}], lean: act(T, [[351.3, .46], [352.9, .54]], .3), headPitch: .34, headYaw: -.5}) ]});
S(376.99, 'الطلاب ضحكوا... وأنت ضحكت معهم.', {set: 'pitch', cam: cam([1.15, 1.52, 3.3], [0, 1.03, .1], 36),
  C: (t, T) => [me([0, 0, .8], .35, fc(act(T, [[376.99, F.joy], [378.7, {...F.joy, smile: -.2}]]), t, .6), {squash: 1 + .04 * bang(T, 377.4), headRoll: .06 * sin(T * 9)}),
    who('sam', [-1.5, 0, -.6], .3, fc(F.joy, t, 2.2), {squash: 1 + .035 * bang(T, 377.8)}),
    who('layla', [1.45, 0, -.75], -.2, fc(F.joy, t, 3.0), {squash: 1 + .035 * bang(T, 378.1)}),
    who('mina', [-.7, 0, -1.5], .15, fc(F.happy, t, 3.8), {}),
    who('zuri', [.75, 0, -1.6], -.1, fc(F.happy, t, 4.4), {}) ]});
S(382.28, 'خالد اقترب منك بسرعة كبيرة.', {set: 'pitch', cam: cam([1.55, 1.55, 2.9], [.6, 1.15, .7], 34), C: (t, T) => [me([.25, 0, .7], 1.25, fc(F.wide, t, .6), {headYaw: .25, headPitch: .05, hands: [fist(-110, -400, null, {rot: -.3}), {}]}), walk('khalid', T, [[382.28, [2.6, 0, .9]], [383.9, [1.1, 0, .65]]], {end: -1.85}, fc(F.annoyed, t, 1.9), {lean: .22, headYaw: -.15, hands: [{}, {}]}) ]})
S(383.86, 'همس لك: أنت قلت أنا كسرتها؟', {set: 'pitch', cam: cam([.55, 1.35, 3.1], [.62, 1.05, .66], 36), C: (t, T) => [me([.25, 0, .7], 1.5, fc(F.wide, t, .6), {headYaw: .15, headPitch: .06, hands: [fist(-110, -400, null, {rot: -.3}), {}]}), who('khalid', [1.05, 0, .66], -1.57, fc(F.annoyed, t, 1.9, say(T, [384.1, 386.6])), {lean: .45, headPitch: .18, headYaw: .1, hands: [fist(-30, -640, null, {rot: -.4, over: true}), {}]}) ]});
S(392.72, 'شنطتك صارت أثقل من قبل بكثير.', {set: 'pitch', label: {text: '23 KG', at: 3.0, until: 4.9}, cam: cam([3.4, 1.1, 2.4], [2.15, .5, -.2], 38),
  U: ({add}, T) => { const s = lerp(wsc(20), wsc(23), ramp(T, 395.3, 396.1)); BAG(add, 2.2, .24 * s, -.5, {s, ry: .4, tilt: .22}); dustP(add, T, 395.95, 2.2, -.5, .5); },
  C: (t, T) => [me([2.15, 0, .5], -.35, fc({...F.worried, sweat: .5}, t, .6), {headPitch: .42, lean: .16}) ]});
S(454.32, 'المعلمة نظرت حول الفصل كله.', {set: 'classroom', cam: cam([3.9, 2.75, 4.7], [-0.7, .75, -0.5], 48),
  U: ({add}, T) => { const s = wsc(25); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .3}); },
  C: (t, T) => [who('teacher', [1.3, 0, -1.2], .3, fc(F.suspicious, t, 1.1), {headYaw: .55 * sin(T * .8)}),
    hSit(fc(F.worried, t, .6), {h: OUT, headPitch: .3, headYaw: -.3}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .2}) ]});
S(486.62, 'وأنت جلست على الدكة لوحدك.', {set: 'pitch', cam: cam([2.4, 1.5, -.8], [-.7, .8, 2.1], 38),
  U: ({add}, T) => { const s = wsc(30); BAG(add, -.1, .24 * s, 1.8, {s, ry: PI, tilt: .12}); },
  C: (t, T) => { const a = sits('kobi', [-1.0, 0, 2.1], PI, fc(F.worried, t, .6), {seat: .48}); return [{...a, hands: [fist(-110, -380, null, {rot: -.3}), fist(110, -380, null, {rot: .3})], headPitch: .34, headYaw: -.35, lean: .12}]; }});


/* ================= PART 3 batch 1: break, drag, stairs foot, Khalid tries ================= */
S(336.68, 'الفسحة بدأت في الساحة الكبيرة.', {set: 'schoolyard', cam: cam([-4.6, 2.6, 5.2], [0, 1.0, -1.5], 44),
  U: ({add}, T) => { const s = wsc(20); BAG(add, .85, .24 * s, -4.4, {s, ry: .2, tilt: .3}); },
  C: (t, T) => [me([.4, 0, -4.6], .15, fc(F.deadpan, t, .6), {headPitch: .2}),
    walk('sam', T, [[336.68, [-1.2, 0, -5]], [340, [-2.5, 0, 1.5]]], {end: .3}, fc(F.joy, t, 2.2)),
    walk('layla', T, [[336.68, [.9, 0, -5.1]], [340, [1.6, 0, 1.2]]], {end: -.2}, fc(F.joy, t, 3.0)),
    walk('zuri', T, [[336.68, [-2.4, 0, -4.9]], [340, [-3.4, 0, .8]]], {end: .5}, fc(F.happy, t, 3.8)) ]});
S(338.91, 'الأولاد ركضوا ولعبوا بالكرة بسرعة.', {set: 'schoolyard', cam: cam([3.6, 1.5, 3.8], [-1.0, .9, -.3], 40), U: ({add}, T) => { const s = wsc(20); BAG(add, -3.02, .24 * s, 1.52, {s, ry: .5, tilt: .18}); const bx = lerp(-2, 2.5, ramp(T, 339.2, 341.6)); const ball = add(K.mesh(new THREE.SphereGeometry(.13, 16, 12), K.M('#f4f1e4', {roughness: .5}), bx, .13 + .3 * abs(sin(T * 3.2)), -.8 + .5 * sin(T * 1.7))); ball.castShadow = true; }, C: (t, T) => [me([-3.4, 0, 1.2], 1.35, fc({...F.effort, sweat: .3}, t, .6), {hands: [fist(-95, -335, null, {rot: .25}), {}], lean: .18, headPitch: .22, headYaw: .3}), walk('sam', T, [[338.91, [-3.5, 0, -1]], [341.9, [2.8, 0, -.6]]], {end: 1.5}, fc(F.joy, t, 2.2)), walk('zuri', T, [[338.91, [3, 0, -2]], [341.9, [-2.6, 0, -1.6]]], {end: -1.5}, fc(F.happy, t, 3.8)), walk('layla', T, [[338.91, [-2, 0, 1.8]], [341.9, [1.5, 0, 1.2]]], {end: 1.4}, fc(F.joy, t, 3.0)), who('mina', [-3.4, 0, -3.0], 2.9, fc(F.happy, t, 4.4), {}) ]});
S(346.51, 'تمشي خطوة وتتوقف خطوة.', {set: 'schoolyard', cam: cam([.6, 1.05, 3.4], [1.0, .75, 1.2], 37),
  U: ({add}, T) => { bagDrag(add, T, [[346.51, [.4, 0, 1.2]], [347.2, [1.05, 0, 1.2]], [347.8, [1.12, 0, 1.2]], [348.5, [1.7, 0, 1.2]]], 20); },
  C: (t, T) => [walk('kobi', T, [[346.51, [.4, 0, 1.2]], [347.2, [1.05, 0, 1.2]], [347.8, [1.12, 0, 1.2]], [348.5, [1.7, 0, 1.2]]], {carry: 1, end: 1.4}, fc(F.effort, t, .6), {hands: [fist(-95, -335, null, {rot: .25}), {}], lean: .22, headPitch: .3}) ]});
S(352.90, 'خالد حاول يساعدك تشيلها فورًا.', {set: 'schoolyard', cam: cam([3.2, 1.5, 3.9], [1.9, .85, 1.25], 38),
  U: ({add}, T) => { const s = wsc(20); BAG(add, 2.25, .24 * s, 1.35, {s, ry: .5, tilt: .18}); },
  C: (t, T) => [me([1.7, 0, 1.2], 1.1, fc(F.effort, t, .6), {hands: [fist(-95, -335, null, {rot: .25}), {}], lean: .2, headPitch: .24}),
    walk('khalid', T, [[352.9, [3.4, 0, 1.9]], [353.8, [2.78, 0, 1.52]]], {end: -1.9}, fc(F.effort, t, 1.9), {hands: [fist(-140, -380, null, {rot: -.3, over: true}), fist(140, -380, null, {rot: .3, over: true})], lean: .3}) ]});
S(355.36, 'لكنها ما تحركت من الأرض أبدًا.', {set: 'schoolyard', cam: cam([3.6, 1.5, 4.0], [2.0, .85, 1.3], 38),
  U: ({add}, T) => { const s = wsc(20); BAG(add, 2.25, .24 * s, 1.35, {s, ry: .5, tilt: .18}); },
  C: (t, T) => [who('khalid', [2.78, 0, 1.52], -1.9, fc(act(T, [[355.36, F.effort], [357.6, F.wide]]), t, 1.9, say(T, [359.1, 360.6])), {hands: [fist(-140, -360, null, {rot: -.3, over: true}), fist(140, -360, null, {rot: .3, over: true})], lean: .38 * (1 - ramp(T, 357.8, 358.6)) + .08, squash: 1 + .02 * sin(T * 18) * (1 - ramp(T, 357.8, 358.6))}),
    me([1.7, 0, 1.2], 1.1, fc({...F.worried, sweat: .4}, t, .6), {headYaw: .35, headPitch: .2}) ]});
S(361.57, 'أنت ما جاوبت خالد شي أبدًا.', {set: 'schoolyard', cam: cam([3.3, 1.45, 3.3], [2.05, .95, 1.3], 37),
  U: ({add}, T) => { const s = wsc(20); BAG(add, 2.25, .24 * s, 1.35, {s, ry: .5, tilt: .18}); },
  C: (t, T) => [me([1.7, 0, 1.2], 1.1, fc({...F.worried, sweat: .5}, t, .6), {headYaw: -.55, headPitch: .22, lean: .18}),
    who('khalid', [2.78, 0, 1.52], -1.9, fc({...F.deadpan, brow: [-.3, .35, .05, -.05], smile: -.1}, t, 1.9), {headPitch: .15, lean: .08}) ]});


/* ================= PART 3 batch 2: PE class, fall, denial, Khalid leaves ================= */
S(364.06, 'حصة الرياضة جاءت بعدها مباشرة.', {set: 'pitch', cam: cam([3.4, 2.0, 3.0], [-.2, .9, -.5], 42), U: ({add}, T) => { const s = wsc(20); BAG(add, -1.55, .24 * s, .95, {s, ry: .5, tilt: .22}); }, C: (t, T) => [who('coach', [0, 0, -1.8], .2, fc(F.deadpan, t, 1.3), {hands: [open(-160, -480, {rot: 2.8}), open(160, -480, {rot: .4})], headPitch: .08}), who('sam', [-1.6, 0, .5], PI, fc(F.happy, t, 2.2), {}), who('layla', [-.5, 0, .7], PI, fc(F.happy, t, 3.0), {}), who('mina', [.6, 0, .6], PI, fc(F.happy, t, 3.8), {}), who('zuri', [1.6, 0, .5], PI, fc(F.happy, t, 4.4), {}), me([-2.15, 0, .65], PI - .3, fc(F.effort, t, .6), {headPitch: .3, lean: .12}) ]})
S(366.67, 'المعلم قال: الكل يركض لفة كاملة.', {set: 'pitch', cam: cam([2.6, 1.7, 2.2], [-.2, .95, -1.4], 38), U: ({add}, T) => { const s = wsc(20); BAG(add, -1.55, .24 * s, .95, {s, ry: .5, tilt: .22}); }, C: (t, T) => [who('coach', [0, 0, -1.8], .2, fc(F.deadpan, t, 1.3, say(T, [366.9, 368.9])), {hands: [point(-130, -540, {rot: 2.7}), open(160, -480, {rot: .4})], headPitch: .08, headYaw: .25 * sin(T * 1.2)}), who('sam', [-1.6, 0, .5], PI, fc(F.happy, t, 2.2), {}), who('layla', [-.5, 0, .7], PI, fc(F.happy, t, 3.0), {}), who('mina', [.6, 0, .6], PI, fc(F.happy, t, 3.8), {}), who('zuri', [1.6, 0, .5], PI, fc(F.happy, t, 4.4), {}), me([-2.15, 0, .65], PI - .3, fc(F.effort, t, .6), {headPitch: .3, lean: .12}) ]});
S(369.31, 'أنت حاولت تركض خطوتين فقط.', {set: 'pitch', cam: cam([-1.5, 1.3, 1.7], [-2.25, .85, -1.0], 38), U: ({add}, T) => { bagDrag(add, T, [[369.31, [-2.6, 0, -1.0]], [370.3, [-1.7, 0, -1.05]], [371.25, [-1.85, 0, -1.05]], [372.07, [-1.85, 0, -1.05]]], 20); }, C: (t, T) => [walk('kobi', T, [[369.31, [-2.6, 0, -1.0]], [370.3, [-1.7, 0, -1.05]], [371.25, [-1.85, 0, -1.05]], [372.07, [-1.85, 0, -1.05]]], {carry: 1, end: 1.5}, fc(F.effort, t, .6), {hands: [fist(-120 + 30 * sin(T * 9), -420, null, {rot: -.3}), fist(120 - 30 * sin(T * 9), -420, null, {rot: .3})], lean: .16, headYaw: .45, headPitch: .15}) ]})
S(372.07, 'لكن الشنطة سحبتك للخلف بشدة.', {set: 'pitch', cam: cam([-1.2, 1.3, 1.9], [-2.1, .85, -1.05], 38), U: ({add}, T) => { bagDrag(add, T, [[372.07, [-1.85, 0, -1.05]], [372.45, [-2.4, 0, -1.02]], [373.1, [-2.55, 0, -1.0]], [374.53, [-2.2, 0, -1.08]]], 20); }, C: (t, T) => [walk('kobi', T, [[372.07, [-1.85, 0, -1.05]], [372.45, [-2.4, 0, -1.02]], [373.1, [-2.55, 0, -1.0]], [374.53, [-2.2, 0, -1.08]]], {carry: 1, end: 1.5}, fc(F.wide, t, .6), {hands: [fist(-120 + 45 * sin(T * 14), -420, null, {rot: -.3}), fist(120 - 45 * sin(T * 14), -420, null, {rot: .3})], lean: act(T, [[372.07, -.15], [372.6, -.3], [374.53, -.08]], .2), headYaw: .4, headPitch: .1}) ]});
S(374.53, 'وقعت على الأرض قدام الكل.', {set: 'pitch', cam: cam([-.2, 1.0, 1.4], [-1.9, .55, -1.1], 38),
  U: ({add}, T) => { const s = wsc(20); BAG(add, -1.5, .24 * s, -1.55, {s, ry: .7, tilt: .3}); },
  C: (t, T) => { const a = sits('kobi', [-2.0, 0, -1.2], .8, fc(F.wide, t, .6), {seat: .04}); return [{...a, hands: [fist(-130, -380, null, {rot: -.4}), fist(130, -380, null, {rot: .4})], headPitch: .32, lean: .3, headRoll: .12 * sin(T * 5)}]; }});
S(387.59, 'قلبك دق بسرعة كبيرة جدًا.', {set: 'pitch', cam: cam([1.5, 1.5, 3.0], [.35, 1.15, .7], 34), C: (t, T) => [me([.25, 0, .7], 1.0, fc({...F.wide, sweat: .45}, t, .6), {squash: 1 + .05 * abs(sin(T * 10)), headYaw: .2, headPitch: .12, hands: [fist(-100, -430, null, {rot: -.4, over: true}), {}]}), who('khalid', [1.15, 0, .6], -1.85, fc(F.annoyed, t, 1.9), {lean: .18, headPitch: .1}) ]})
S(389.77, 'قلت له: لا... مو أنا أبدًا.', {set: 'pitch', cam: cam([1.25, 1.45, 2.35], [.38, 1.12, .7], 34), C: (t, T) => [me([.25, 0, .7], 1.05, fc({...F.worried, sweat: .7}, t, .6, say(T, [390.0, 392.1])), {squash: 1 + .04 * abs(sin(T * 10)), headYaw: .3, headPitch: .1, hands: [open(-150, -470, null, {rot: -.5, over: true}), open(150, -470, null, {rot: .5, over: true})]}), who('khalid', [1.15, 0, .6], -1.85, fc(F.annoyed, t, 1.9), {lean: .18, headPitch: .1}) ]});
S(398.13, 'خالد ابتعد عنك بهدوء تام.', {set: 'pitch', cam: cam([3.6, 1.8, 3.4], [.1, .9, .1], 40), U: ({add}, T) => { const s = wsc(23); BAG(add, 2.2, .24 * s, -.5, {s, ry: .4, tilt: .22}); }, C: (t, T) => [me([2.15, 0, .5], -.35, fc({...F.worried, sweat: .5}, t, .6), {headPitch: .42, lean: .16}), walk('khalid', T, [[398.13, [1.45, 0, .55]], [399.3, [-.6, 0, .05]], [400.59, [-2.4, 0, -.6]]], {end: -1.9}, fc(F.deadpan, t, 1.9), {headPitch: .22}) ]});
S(400.59, 'وما عاد جلس جنبك أبدًا.', {set: 'pitch', cam: cam([.5, 3.3, 5.4], [-.3, .6, -.3], 46), U: ({add}, T) => { const s = wsc(23); BAG(add, 2.2, .24 * s, -.5, {s, ry: .4, tilt: .22}); }, C: (t, T) => [me([2.15, 0, .5], -.35, fc({...F.worried, sweat: .4}, t, .6), {headPitch: .4, lean: .14}), who('khalid', [-2.4, 0, -.6], .8, fc(F.deadpan, t, 1.9), {headPitch: .2}), who('sam', [-1.55, 0, -.15], .6, fc(F.happy, t, 2.2), {}), who('layla', [-2.95, 0, -1.15], 1.2, fc(F.happy, t, 3.0), {}) ]});
S(403.05, 'رجعتم الفصل بعد الحصة الرياضية.', {set: 'classroom', cam: cam([1.2, 1.6, 2.9], [2.6, .95, 1.4], 40, [.3, 1.5, 2.9], [1.15, .95, 1.1]),
  U: ({add}, T) => { bagDrag(add, T, [[403.05, [3.6, 0, 1.4]], [404.8, [.85, 0, 1.35]]], 23); },
  C: (t, T) => [walk('kobi', T, [[403.05, [3.6, 0, 1.4]], [404.8, [.85, 0, 1.35]]], {carry: 1, end: -1.6}, fc({...F.effort, sweat: .6}, t, .6), {hands: [fist(-95, -335, null, {rot: .25}), {}], lean: .2, headPitch: .26}),
    walk('khalid', T, [[403.05, [3.9, 0, 1.8]], [404.8, [2.1, 0, 1.55]]], {end: 1.8}, fc({...F.deadpan, sweat: .5}, t, 1.9), {headPitch: .18}) ]})
S(405.50, 'ثيابكم مبلولة من التعب والحر.', {set: 'classroom', cam: cam([1.7, 1.45, 3.0], [.62, 1.0, 1.32], 36), U: ({add}, T) => { bagFloorKg(23)(add); for (let i = 0; i < 6; i++) { const ph = (T * .8 + i * .17) % 1; add(K.mesh(new THREE.SphereGeometry(.016 + (i % 3) * .004, 8, 6), K.M('#7fd4ff', {roughness: .1, transparent: true, opacity: .85}), i % 2 ? .8 : .44, 1.12 - ph * .5, 1.5)); } }, C: (t, T) => [hSit(fc({...F.effort, sweat: .9, eyes: .35}, t, .6), {lean: .32, headPitch: .34, hands: [fist(-145, -375, null, {rot: -.4, over: true}), {}]}), kSit(fc({...F.deadpan, sweat: .7}, t, 1.9), {headPitch: .26}) ]});
S(408.40, 'الأولاد شربوا موية من البرادة.', {set: 'classroom', cam: cam([-0.2, 1.55, 3.1], [-1.9, .9, .7], 40), U: ({add}, T) => { const s = wsc(23); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .3}); const cool = add(K.group(K.mesh(new THREE.CylinderGeometry(.27, .3, .9, 18), K.M('#3f7fd0', {roughness: .4}), 0, .45, 0), K.mesh(new THREE.CylinderGeometry(.15, .17, .5, 16), K.M('#bfe3f5', {roughness: .2, transparent: true, opacity: .85}), 0, 1.15, 0))); cool.position.set(-3.2, 0, .6); const cupM = K.M('#f4f7fa', {roughness: .35}); add(K.mesh(new THREE.CylinderGeometry(.045, .036, .11, 12), cupM, -2.81, 1.0, .66)); add(K.mesh(new THREE.CylinderGeometry(.045, .036, .11, 12), cupM, -2.86, 1.0, 1.16)); }, C: (t, T) => [who('sam', [-2.6, 0, .72], -1.84, fc(F.happy, t, 2.2), {hands: [fist(-70, -580, null, {rot: -.5, over: true}), {}], headPitch: -.12}), who('layla', [-2.75, 0, 1.35], -2.6, fc(F.happy, t, 3.0), {hands: [fist(-90, -580, null, {rot: .4, over: true}), {}], headPitch: -.12}), hSit(fc(F.worried, t, .6), {headYaw: -.4, headPitch: .3}), kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .22}) ]});


/* ================= PART 3 batch 3: quiz trap — pen inside the heavy bag ================= */
const sitKid = (name, pos, yaw, face, o = {}) => { const a = sits(name, pos, yaw, face, {seat: .37}); return {...a, ...(o.hands ? {hands: o.hands} : {}), headYaw: o.headYaw || 0, headPitch: o.headPitch || 0, lean: o.lean || 0}; };
const bagFloorKg = kg => add => { const s = wsc(kg); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .3}); };
S(410.42, 'جلست على كرسيك منهكًا تمامًا.', {set: 'classroom', cam: cam([1.7, 1.4, 2.75], [0.6, .95, 1.3], 33),
  U: ({add}, T) => bagFloorKg(23)(add),
  C: (t, T) => [hSit(fc({...F.effort, sweat: .6}, t, .6), {hands: [fist(-145, -375, null, {rot: -.4, over: true}), {}], lean: .34, headPitch: .36}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .24}) ]})
S(412.35, 'حاولت تفتح الشنطة بيد واحدة.', {set: 'classroom', cam: cam([1.7, 1.35, 2.9], [.62, .85, 1.4], 35), U: ({add}, T) => { const s = wsc(23); const bg = BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .3}); const fg = new THREE.BoxGeometry(.34, .035, .22); fg.translate(0, 0, .11); const flap = K.mesh(fg, K.M('#d98a2b', {roughness: .6}), 0, .235, -.09); flap.rotation.x = -kf(T, [[412.35, 0], [412.9, .15], [413.6, .8], [414.3, .85], [414.9, .12], [415.2, 0]]); bg.add(flap); }, C: (t, T) => [hSit(fc({...F.effort, sweat: .7}, t, .6), {hands: [fist(-150, -375, null, {rot: -.4, over: true}), fist(60, -300, null, {rot: .2})], lean: act(T, [[412.35, .3], [413.6, .42], [414.9, .34]], .3), headPitch: .4, headYaw: -.2}), kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .24}) ]});
S(415.33, 'ما قدرت أصلًا ترفع غطاءها.', {set: 'classroom', cam: cam([1.7, 1.35, 3.15], [.62, .95, 1.35], 36), U: ({add}, T) => { const s = wsc(23); const bg = BAG(add, .62, .24 * s + .008 * abs(sin(T * 14)), 1.5, {s, ry: .3, tilt: .3 + .025 * sin(T * 14)}); const fg = new THREE.BoxGeometry(.34, .035, .22); fg.translate(0, 0, .11); const flap = K.mesh(fg, K.M('#d98a2b', {roughness: .6}), 0, .235, -.09); flap.rotation.x = -kf(T, [[415.33, 0], [415.9, .5], [416.4, .55], [416.9, 0], [417.2, .08], [417.6, 0]]); bg.add(flap); }, C: (t, T) => [hSit(fc({...F.effort, eyes: .3, red: .3, sweat: .6}, t, .6), {hands: [fist(-155, -360, null, {rot: -.4, over: true}), fist(155, -360, null, {rot: .4, over: true})], lean: .38, headPitch: .34}), kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .26}) ]});
S(417.79, 'خالد رجع يجلس بعيدًا عنك.', {set: 'classroom', cam: cam([2.9, 2.0, 3.9], [-.8, .85, .1], 44),
  U: ({add}, T) => bagFloorKg(23)(add),
  C: (t, T) => [hSit(fc(F.worried, t, .6), {h: OUT, headYaw: -.5, headPitch: .28}),
    kFar(fc(F.deadpan, t, 2.8), {h: OUT, headYaw: .45, headPitch: .3}) ]});
S(422.22, 'المعلمة كتبت تاريخ اليوم الدراسي.', {set: 'classroom', cam: cam([0.6, 1.8, 0.2], [-0.7, 1.85, -2.9], 38), U: ({add}, T) => { boardPatch(add); const l1 = chalkTextP(add, 'التاريخ:', 0.32, 1.99, -2.985, 1.05, .3, 72); l1.material.opacity = ramp(T, 422.5, 422.95); const l2 = chalkTextP(add, '30 / 12 / 2026', -0.85, 1.99, -2.985, 1.35, .3, 60); l2.material.opacity = ramp(T, 423.35, 423.85); }, C: (t, T) => [who('teacher', [-1.35, 0, -2.35], PI, fc(F.deadpan, t, 1.1), {hands: [fist(80 + 14 * sin(T * 5), -1150 + 10 * sin(T * 6.3), null, {rot: -.6}), {}], headPitch: .18}) ]})
S(424.68, 'وقالت: جهزوا أدوات الاختبار القصير.', {set: 'classroom', cam: cam([1.2, 1.7, 0.6], [-1.0, 1.5, -2.2], 40), C: (t, T) => [who('teacher', [-1.35, 0, -2.35], act(T, [[424.68, PI], [425.15, .35]], .25), fc(F.deadpan, t, 1.1, say(T, [424.95, 426.25])), {hands: [open(-150, -480, {rot: 2.8}), open(150, -480, {rot: .4})], headPitch: .05}) ]});
S(426.57, 'قلبك دق دق بسرعة كبيرة.', {set: 'classroom', cam: cam([1.35, 1.4, 2.6], [.62, 1.05, 1.3], 31),
  U: ({add}, T) => bagFloorKg(23)(add),
  C: (t, T) => [hSit(fc(act(T, [[426.57, F.wide], [428.6, {...F.worried, sweat: .6}]]), t, .6), {squash: 1 + .045 * abs(sin(T * 9)), headPitch: .15, hands: [fist(-110, -400, null, {rot: -.4, over: true}), {}]}) ]})
S(430.09, 'وعرفت إنك بتحتاج قلمك الحين.', {set: 'classroom', cam: cam([1.35, 1.4, 2.6], [.62, 1.05, 1.3], 33), U: ({add}, T) => bagFloorKg(23)(add), C: (t, T) => [hSit(fc(act(T, [[430.09, F.wide], [430.7, {...F.worried, sweat: .6}]]), t, .6), {squash: 1 + .04 * abs(sin(T * 9)), headYaw: act(T, [[430.09, -.1], [430.6, -.55], [431.2, .5], [431.9, .45]], .25), headPitch: .22, hands: [fist(-110, -400, null, {rot: -.4, over: true}), {}]}) ]});
S(432.05, 'بس القلم داخل الشنطة الثقيلة.', {set: 'classroom', cam: cam([1.7, 1.3, 3.1], [.65, .92, 1.4], 36), U: ({add}, T) => { const s = wsc(23); const bg = BAG(add, .62, .24 * s + .006 * abs(sin(T * 11)), 1.5, {s, ry: .3, tilt: .3 + .02 * sin(T * 11)}); const pen = K.mesh(new THREE.CylinderGeometry(.016, .016, .15, 8), K.M('#2f3fd0', {roughness: .4}), .07, .13, .17); pen.rotation.z = .5; pen.rotation.x = .2; bg.add(pen); }, C: (t, T) => [hSit(fc({...F.effort, sweat: .5}, t, .6), {hands: [fist(-155, -365, null, {rot: -.4, over: true}), fist(155, -365, null, {rot: .4, over: true})], lean: .4, headPitch: .38}) ]})
S(434.51, 'جاء اختبار قصير بعد الرياضة.', {set: 'classroom', cam: cam([2.9, 2.05, 3.9], [-.5, .9, .3], 44), U: ({add}, T) => { bagFloorKg(23)(add); const desk = (x, z) => { noteP(add, x, .675, z, .1); const pn = K.mesh(new THREE.CylinderGeometry(.014, .014, .15, 8), K.M('#2f3fd0', {roughness: .4}), x + .12, .71, z + .02); pn.rotation.set(1.2, 0, .5); add(pn); }; desk(-.75, -.77); desk(.7, -.77); desk(-2.2, .98); desk(2.15, -.77); }, C: (t, T) => [sitKid('sam', [-0.85, 0, -0.43], OUT, fc(F.deadpan, t, 2.2), {hands: [fist(-120, -430, null, {rot: -.3}), {}], headPitch: .25}), sitKid('layla', [0.6, 0, -0.43], OUT, fc(F.deadpan, t, 3.0), {hands: [{}, fist(120, -430, null, {rot: .3})], headPitch: .25}), sitKid('mina', [-2.3, 0, 1.32], OUT, fc(F.deadpan, t, 3.8), {hands: [fist(-120, -430, null, {rot: -.3}), fist(120, -430, null, {rot: .3})], headPitch: .25}), sitKid('zuri', [2.05, 0, -0.43], OUT, fc(F.deadpan, t, 4.4), {hands: [fist(-120, -430, null, {rot: -.3}), {}], headPitch: .25}), hSit(fc(F.wide, t, .6), {headPitch: .3, headYaw: -.2}), kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .24}) ]});
S(436.71, 'المعلمة قالت: طلّعوا أدواتكم الحين.', {set: 'classroom', cam: cam([2.7, 1.9, 3.8], [.2, .9, .9], 42), U: ({add}, T) => { bagFloorKg(23)(add); const desk = (x, z) => { noteP(add, x, .675, z, .1); const pn = K.mesh(new THREE.CylinderGeometry(.014, .014, .15, 8), K.M('#2f3fd0', {roughness: .4}), x + .12, .71, z + .02); pn.rotation.set(1.2, 0, .5); add(pn); }; desk(-.75, -.77); desk(.7, -.77); desk(-2.2, .98); desk(2.15, -.77); }, C: (t, T) => [who('teacher', [1.3, 0, -1.2], .3, fc(F.deadpan, t, 1.1, say(T, [436.9, 438.8])), {hands: [open(-150, -480, {rot: 2.8}), {}], headPitch: .06, headYaw: .3 * sin(T * 1.5)}), sitKid('sam', [-0.85, 0, -0.43], OUT, fc(F.deadpan, t, 2.2), {hands: [fist(-120, -430, null, {rot: -.3}), {}], headPitch: .25}), sitKid('layla', [0.6, 0, -0.43], OUT, fc(F.deadpan, t, 3.0), {hands: [{}, fist(120, -430, null, {rot: .3})], headPitch: .25}), sitKid('mina', [-2.3, 0, 1.32], OUT, fc(F.deadpan, t, 3.8), {hands: [fist(-120, -430, null, {rot: -.3}), fist(120, -430, null, {rot: .3})], headPitch: .25}), sitKid('zuri', [2.05, 0, -0.43], OUT, fc(F.deadpan, t, 4.4), {hands: [fist(-120, -430, null, {rot: -.3}), {}], headPitch: .25}), hSit(fc(F.wide, t, .6), {headPitch: .3, headYaw: -.2}), kFar(fc(F.deadpan, t, 2.8), {h: OUT, headPitch: .24}) ]})
S(439.38, 'قلمك كان داخل الشنطة الثقيلة.', {set: 'classroom', cam: cam([1.95, 1.5, 3.3], [.78, .82, 1.12], 36), U: ({add}, T) => { const s = wsc(23); const bg = BAG(add, .92, .66 + .24 * s, 1.12, {s, ry: .35, tilt: .08}); const pen = K.mesh(new THREE.CylinderGeometry(.016, .016, .15, 8), K.M('#2f3fd0', {roughness: .4}), .07, .13, .17); pen.rotation.z = .5; pen.rotation.x = .2; bg.add(pen); }, C: (t, T) => [hSit(fc({...F.worried, sweat: .7}, t, .6), {hands: [fist(-150, -540, null, {rot: -.4, over: true}), {}], lean: .3, headPitch: .42, headYaw: -.15}) ]});
S(442.41, 'حاولت تفتح الشنطة على الطاولة.', {set: 'classroom', cam: cam([1.95, 1.45, 3.35], [.78, .85, 1.12], 36), U: ({add}, T) => { const s = wsc(23); const bg = BAG(add, .92, .66 + .24 * s + .012 * abs(sin(T * 16)), 1.12, {s, ry: .35, tilt: .08 + .03 * sin(T * 16)}); const pen = K.mesh(new THREE.CylinderGeometry(.016, .016, .15, 8), K.M('#2f3fd0', {roughness: .4}), .07, .13, .17); pen.rotation.z = .5; pen.rotation.x = .2; bg.add(pen); }, C: (t, T) => [hSit(fc({...F.effort, eyes: .3, red: .25, sweat: .6}, t, .6), {hands: [fist(-160, -355, null, {rot: -.4, over: true}), fist(160, -355, null, {rot: .4, over: true})], lean: .42, headPitch: .3}) ]})
S(444.75, 'لكنك ما قدرت ترفعها أصلًا.', {set: 'classroom', cam: cam([1.95, 1.45, 3.35], [.78, .85, 1.12], 36), U: ({add}, T) => { const s = wsc(23); const bg = BAG(add, .92, .66 + .24 * s - .05 * ramp(T, 444.8, 445.6), lerp(1.12, 1.34, ramp(T, 444.8, 445.6)), {s, ry: .35, tilt: lerp(.08, .38, ramp(T, 444.8, 445.6))}); const pen = K.mesh(new THREE.CylinderGeometry(.016, .016, .15, 8), K.M('#2f3fd0', {roughness: .4}), .07, .13, .17); pen.rotation.z = .5; pen.rotation.x = .2; bg.add(pen); }, C: (t, T) => [hSit(fc(act(T, [[444.75, F.effort], [445.3, {...F.wide, sweat: .7}]]), t, .6), {hands: HD('kobi', T, [[444.75, [fist(-160, -355, null, {rot: -.4, over: true}), fist(160, -355, null, {rot: .4, over: true})]], [445.15, [open(-180, -560, null, {rot: -.6, over: true}), open(180, -560, null, {rot: .6, over: true})]]], .08), lean: .4, headPitch: .3}) ]});
S(447.21, 'الشنطة سقطت على الأرض فجأة.', {set: 'classroom', cam: cam([2.0, 1.35, 3.4], [.85, .7, 1.35], 38), U: ({add}, T) => { const s = wsc(23); const y = kf(T, [[447.21, .89], [447.5, .89], [447.78, .24 * s]]); BAG(add, .92, y, lerp(1.34, 1.52, ramp(T, 447.5, 447.78)), {s, ry: .3, tilt: lerp(.38, .3, ramp(T, 447.5, 447.78))}); dustP(add, T, 447.85, .92, 1.52, .32); }, C: (t, T) => [hSit(fc(F.wide, t, .6), {hands: [open(-180, -560, null, {rot: -.6, over: true}), open(180, -560, null, {rot: .6, over: true})], headPitch: .2}), sitKid('sam', [-0.85, 0, -0.43], OUT, fc(F.wide, t, 2.2), {headYaw: .5, headPitch: .1}), sitKid('layla', [0.6, 0, -0.43], OUT, fc(F.wide, t, 3.0), {headYaw: .45, headPitch: .1}), sitKid('mina', [-2.3, 0, 1.32], OUT, fc(F.wide, t, 3.8), {headYaw: .5, headPitch: .1}) ]});


/* ================= PART 3 batch 4: narrow lie, sick lie, match lost, guilt ================= */
S(449.69, 'المعلمة سألت: ليش الشنطة تحت؟', {set: 'classroom', cam: cam([1.9, 1.45, 2.9], [1.05, 1.15, 1.4], 36),
  U: ({add}, T) => bagFloorKg(23)(add),
  C: (t, T) => [who('teacher', [1.44, 0, 1.02], -0.9, fc(F.annoyed, t, 1.1, say(T, [449.9, 451.6])), {hands: [point(-110, -560, {rot: 2.5}), {}], headPitch: .14, headYaw: .3 * sin(T * 1.8)}),
    hSit(fc(F.worried, t, .6, say(T, [452.0, 453.6])), {hands: [open(-170, -470, {rot: 2.8}), open(170, -470, {rot: .4})], headPitch: .18, headYaw: -.25}) ]});
S(459.31, 'أنت فهمت كذبتك... الجديدة فورًا.', {set: 'classroom', label: {text: '25 KG', at: 2.2, until: 4.2}, cam: cam([1.6, 1.35, 2.7], [.63, 1.0, 1.4], 32),
  U: ({add}, T) => { const s = lerp(wsc(23), wsc(25), ramp(T, 461.3, 462.0)); BAG(add, .62, .24 * s, 1.5, {s, ry: .3, tilt: .3}); },
  C: (t, T) => [hSit(fc(act(T, [[459.31, F.worried], [460.4, {...F.wide, sweat: .7}]]), t, .6), {hands: [fist(-150, -560, null, {rot: -.4, over: true}), fist(150, -560, null, {rot: .4, over: true})], headPitch: .22, lean: .14}) ]});
S(463.92, 'بعد الحصص جاء تمرين الكرة عصرًا.', {set: 'pitch', tint: '#f7e3b0', cam: cam([3.1, 1.7, 3.5], [-.3, .95, -.6], 42),
  U: ({add}, T) => { const s = wsc(25); BAG(add, -2.35, .24 * s, 1.55, {s, ry: .6, tilt: .3});
    const ball = add(K.mesh(new THREE.SphereGeometry(.13, 16, 12), K.M('#f4f1e4', {roughness: .5}), lerp(-1, 1.6, ramp(T, 464.2, 467.4)), .13 + .35 * abs(sin(T * 3.4)), -.9)); },
  C: (t, T) => [who('coach', [0.8, 0, -1.4], .5, fc(act(T, [[463.92, F.deadpan], [467.55, F.raise]]), t, 1.3, say(T, [467.7, 468.9])), {hands: [open(-170, -500, {rot: 2.8}), open(170, -500, {rot: .4})], headPitch: .08}),
    walk('sam', T, [[463.92, [-1.6, 0, -.7]], [466, [.4, 0, -1.1]], [467.4, [-.6, 0, -.8]]], {end: 1.2}, fc(F.happy, t, 2.2)),
    walk('layla', T, [[463.92, [1.8, 0, .4]], [466.5, [.6, 0, -.2]]], {end: -1.8}, fc(F.happy, t, 3.0)),
    me([-1.3, 0, 1.3], .9, fc(F.worried, t, .6), {headYaw: .35, headPitch: .2}) ]});
S(469.02, 'خالد كان ينظف المختبر منك.', {set: 'lab', cam: cam([1.6, 1.5, 2.2], [-.3, .8, -.8], 38), U: ({add}, T) => { const mop = add(K.group()); mop.position.set(-.5, 0, -.5); const handle = K.mesh(new THREE.CylinderGeometry(.02, .02, 1.35, 8), K.M('#a86f36', {roughness: .6}), 0, .6, 0); handle.rotation.set(.4, 0, -.22); const mhead = K.box(.3, .07, .12, K.M('#8a97a8', {roughness: .8}), -.14, .05, -.24); mop.add(handle, mhead); mop.rotation.y = .4 + .2 * sin(T * 2.2); mop.rotation.z = .12 * sin(T * 2.2 + 1.1); add(K.mesh(new THREE.CylinderGeometry(.17, .13, .3, 16), K.M('#3f7fd0', {roughness: .5}), -1.3, .15, .25)); }, C: (t, T) => [who('khalid', [-.4, 0, -.6], .5, fc(F.deadpan, t, 1.9), {hands: [fist(-160, -560 + 18 * sin(T * 2.2), null, {rot: -.4, over: true}), fist(-110, -500 + 18 * sin(T * 2.2), null, {rot: -.3, over: true})], lean: .28, headPitch: .32}) ]});
S(471.82, 'أنت قلت للمدرب بسرعة كبيرة:', {set: 'pitch', tint: '#f7e3b0', cam: cam([.7, 1.45, 3.1], [-1.1, 1.05, 1.0], 36),
  U: ({add}, T) => { const s = wsc(25); BAG(add, -2.8, .24 * s, .75, {s, ry: .6, tilt: .3}); },
  C: (t, T) => [me([-2.2, 0, .45], 1.2, fc(act(T, [[471.82, F.worried], [472.6, {...F.worried, sweat: .8}]]), t, .6, say(T, [472.9, 475.6])), {hands: [fist(-140 + 18 * sin(T * 16), -460, null, {rot: -.4, over: true}), fist(140 - 18 * sin(T * 16), -460, null, {rot: .4, over: true})], headYaw: .4 * sin(T * 2.2), headPitch: .1}),
    who('coach', [-1.25, 0, .6], 1.9, fc(F.deadpan, t, 1.3), {headPitch: .06}) ]});
S(476.69, 'شنطتك صارت ثلاثين كيلو كاملة.', {set: 'pitch', tint: '#f7e3b0', label: {text: '30 KG', at: .2, until: 2.3}, cam: cam([.7, 1.45, 3.1], [-1.1, 1.05, 1.0], 36),
  U: ({add}, T) => { const s = lerp(wsc(25), wsc(30), ramp(T, 476.9, 477.7)); BAG(add, -2.8, .24 * s, .75, {s, ry: .6, tilt: .34}); dustP(add, T, 477.7, -2.8, .75, .4); },
  C: (t, T) => [who('coach', [-1.25, 0, .6], 1.9, fc(F.happy, t, 1.3, say(T, [479.9, 481.9])), {hands: [open(-150, -470, {rot: 2.9}), {}], headPitch: .05}),
    me([-2.2, 0, .45], 1.2, fc({...F.worried, sweat: .6}, t, .6), {headPitch: .3, lean: .14}) ]});
S(482.19, 'المباراة بدأت بدون خالد نهائيًا.', {set: 'pitch', tint: '#f7e3b0', cam: cam([4.2, 2.4, 4.6], [-.5, .8, -1.5], 46),
  U: ({add}, T) => { const ball = add(K.mesh(new THREE.SphereGeometry(.13, 16, 12), K.M('#f4f1e4', {roughness: .5}), lerp(1.5, -1.8, ramp(T, 482.5, 484.4)), .13, -.6)); const s = wsc(30); BAG(add, -2.9, .24 * s, 2.3, {s, ry: .7, tilt: .3}); },
  C: (t, T) => [walk('sam', T, [[482.19, [1.8, 0, -.4]], [484.4, [.2, 0, -.8]]], {end: -1.7}, fc(F.deadpan, t, 2.2)),
    walk('layla', T, [[482.19, [-.6, 0, -2.2]], [484.4, [-1.6, 0, -2.6]]], {end: -2.6}, fc(F.deadpan, t, 3.0)),
    who('mina', [2.6, 0, -2.4], 2.8, fc(F.deadpan, t, 3.8), {}),
    who('zuri', [-2.8, 0, -3.2], 2.4, fc(F.deadpan, t, 4.4), {}),
    me([-2.7, 0, 1.95], .7, fc(F.deadpan, t, .6), {headPitch: .16}) ]})
S(484.65, 'الفريق خسر المباراة كاملة.', {set: 'pitch', tint: '#f7e3b0', cam: cam([1.8, 2.2, 0.8], [-1.0, .8, -2.2], 44), U: ({add}, T) => { const bx = lerp(-0.4, .45, ramp(T, 484.85, 485.7)); const bz = lerp(-2.6, -4.35, ramp(T, 484.85, 485.7)); const ball = add(K.mesh(new THREE.SphereGeometry(.13, 16, 12), K.M('#f4f1e4', {roughness: .5}), bx, .13 + .22 * abs(sin(T * 7)) * (1 - ramp(T, 485.2, 485.8)), bz)); ball.castShadow = true; const s = wsc(30); BAG(add, -2.9, .24 * s, 2.3, {s, ry: .7, tilt: .3}); }, C: (t, T) => [walk('sam', T, [[484.65, [.2, 0, -.8]], [485.9, [-.35, 0, -1.35]]], {end: -1.7}, fc(act(T, [[484.65, F.deadpan], [485.6, F.worried]]), t, 2.2), {lean: act(T, [[484.65, 0], [485.7, .42]], .3), headPitch: .38}), who('layla', [-1.6, 0, -2.6], 2.6, fc(act(T, [[484.65, F.deadpan], [485.7, F.worried]]), t, 3.0), {lean: act(T, [[484.65, 0], [485.8, .44]], .3), headPitch: .4}), who('mina', [2.6, 0, -2.4], 2.8, fc(F.worried, t, 3.8), {headPitch: .3}), who('zuri', [-2.8, 0, -3.2], 2.4, fc(F.worried, t, 4.4), {headPitch: .3}), me([-2.7, 0, 1.95], .7, fc(F.worried, t, .6), {headPitch: .34, lean: .18}) ]});
S(491.39, 'وذنبك صار أثقل من شنطتك.', {set: 'pitch', tint: '#f7e3b0', cam: cam([2.2, 1.5, .6], [-1.4, .8, 2.0], 38, [1.55, 1.3, 1.5], [-1.5, .75, 2.0], 34),
  U: ({add}, T) => { const s = wsc(30); BAG(add, -1.55, .24 * s, 1.55, {s, ry: PI - .3, tilt: .2}); },
  C: (t, T) => { const a = sits('kobi', [-1.0, 0, 2.1], PI, fc({...F.worried, sweat: .5}, t, .6), {seat: .48}); return [{...a, hands: [fist(-110, -380, null, {rot: -.3}), fist(110, -380, null, {rot: .3})], headPitch: .38, headYaw: -.35, lean: .14}]; }});

export const film = makeFilm(L, {format: '16:9', end: 494.0, fps: 24, audio: 'vo.wav', sfx: null, title: 'The Heavy Bag'});
;
