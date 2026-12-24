/* Measure the cabin aperture of a STR1 shell.
 *
 * The renderer needs four numbers per chassis: the rail pair that describes
 * how far the side panes lean in with height, and the rake pairs that give
 * the windscreen and backlight slope. They are measured here from the real
 * bonded panes of the exported model instead of being guessed by hand.
 *
 * The contract the game and its tests use is
 *     |x| = rail[0] - rail[1] * (y - 1)      side panes
 *     |z| = rake[k] - rake[k+2] * (y - 1)    screens, k = 0 front, 1 rear
 * so each pair is a straight line through the pane in (y-1, distance).
 *
 * Usage: node tools/measure-cabin.mjs <modelId>
 */
import {readFile} from 'node:fs/promises'
import {Vector3} from 'three'
import {vehicleData} from '../src/motor.js'
import {prepareGlass} from '../src/damage-glass.js'

const id=Number(process.argv[2]??0)
const original=globalThis.fetch
globalThis.fetch=async p=>new Response(await readFile(new URL('../public/'+p,import.meta.url)))
let data
try{data=await vehicleData(id)}finally{globalThis.fetch=original}

const {position,normal,finish}=data.body.attributes
const {label}=prepareGlass({rest:position.array,normal:normal.array,ids:finish.array,
  variant:data.variant,scale:32000})
const panes=[[],[],[],[]]
const p=new Vector3()
for(let i=0;i<position.count;i++){
  const tag=label[i]-1
  if(tag<0)continue
  p.fromBufferAttribute(position,i)
  panes[tag].push([p.x,p.y,p.z])
}

// Least squares for v = base + m*dy.
function slope(points){
  let n=0,sx=0,sy=0,sxx=0,sxy=0
  for(const [dy,v] of points){n++;sx+=dy;sy+=v;sxx+=dy*dy;sxy+=dy*v}
  return (n*sxy-sx*sy)/(n*sxx-sx*sx)
}
// Once the slope is known, the best intercept for a worst-case check is the
// midpoint of the extremes of (v - m*dy).
function intercept(points,m){
  let lo=Infinity,hi=-Infinity
  for(const [dy,v] of points){
    const base=v-m*dy
    lo=Math.min(lo,base);hi=Math.max(hi,base)
  }
  return [(lo+hi)/2,(hi-lo)/2]
}

console.log('model',id,'·',data.label,'· panes',panes.map(q=>q.length).join('/'))

// Sample the middle of each pane's own height, exactly as the game's own
// contract does, so the numbers below are the ones that keep the worst gap
// inside tolerance rather than an average over the whole pane.
const span=panes.map(set=>set.reduce((a,[,y])=>[Math.min(a[0],y),Math.max(a[1],y)],[Infinity,-Infinity]))
const band=span.map(([lo,hi])=>[lo+.09*(hi-lo),hi-.24*(hi-lo)])
const within=(k,y)=>y>=band[k][0]&&y<=band[k][1]

// Side panes: |x| against height. rail[0] is the half width at y=1.
const sideAll=[],sideWin=[]
for(const k of [2,3])for(const [x,y,z] of panes[k]){
  sideAll.push([y-1,Math.abs(x)])
  if(Math.abs(z)<=.415)sideWin.push([y-1,Math.abs(x)])
}
const side=sideWin.length?sideWin:sideAll
// |x| = base - lean*(y-1).  lean is rail[1], the tumblehome of the side glass.
const lean0=-slope(side)
function chebyshev(lean){
  let lo=Infinity,hi=-Infinity
  for(const [dy,v] of side){const b=v+lean*dy;lo=Math.min(lo,b);hi=Math.max(hi,b)}
  return [(lo+hi)/2,(hi-lo)/2]
}
function sideGap(base,lean){
  let gap=0
  for(const [dy,v] of side)gap=Math.max(gap,Math.abs(v-(base-lean*dy)))
  return gap
}
// The renderer classifies a pane by which side of the plane
//   |x| + rail[1]*(y-1) = rail[0] - .102
// every bonded vertex falls on, so no glass vertex may sit within a
// centimetre of it. Search around the fitted pair for the pair that keeps
// that boundary clear and still holds the side panes inside tolerance.
const glass=[]
for(let i=0;i<position.count;i++){
  if(label[i]-1<0)continue
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  if(!(finish.getX(i)===1&&y>.73&&z> -1.32&&z<1.69))continue
  glass.push([Math.abs(x),y])
}
function boundaryClear(base,lean){
  let worst=Infinity
  for(const [ax,y] of glass)worst=Math.min(worst,Math.abs(ax+lean*(y-1)-(base-.102)))
  return worst
}
let best=null
for(let dl=-30;dl<=30;dl++)for(let db=-14;db<=14;db++){
  const lean=lean0+dl*.002
  const base=chebyshev(lean)[0]+db*.001
  const clear=boundaryClear(base,lean)
  if(clear<=.0106)continue
  const gap=sideGap(base,lean)
  if(gap>.034)continue
  const score=gap+Math.abs(dl)*.0006+Math.abs(db)*.0009
  if(!best||score<best.score)best={lean,base,clear,gap,score}
}
let railBase,railM,railGap
if(best){
  railBase=best.base;railM=-best.lean;railGap=best.gap
  console.log('rail boundary clearance '+best.clear.toFixed(4)+' at '+best.base.toFixed(3)+' / '+best.lean.toFixed(3))
}else{
  railBase=chebyshev(lean0)[0];railM=-lean0;railGap=chebyshev(lean0)[1]
  console.log('WARNING no rail pair keeps the projection boundary clear')
}

// Screens: |z| against height down the centreline strip.
const screens=[0,1].map(k=>{
  const all=panes[k].map(([x,y,z])=>[y-1,Math.abs(z)])
  const win=panes[k].filter(([x,y])=>Math.abs(x)<=.053&&within(k,y)).map(([x,y,z])=>[y-1,Math.abs(z)])
  const m=slope(win.length>=8?win:all)
  const [base,gap]=intercept(win.length?win:all,m)
  return {base,slope:-m,gap,n:win.length}
})

// rail[2] is the top edge of the side opening, rail[3] the sill height at z=0.
let top=-Infinity,sill=Infinity
for(const k of [2,3])for(const [x,y,z] of panes[k]){
  top=Math.max(top,y)
  sill=Math.min(sill,y-.076*z)
}
console.log('\nrail: ['+railBase.toFixed(3)+', '+(-railM).toFixed(3)+', '+top.toFixed(3)+', '+sill.toFixed(3)+']  worst gap '+railGap.toFixed(4))
console.log('rake: ['+screens[0].base.toFixed(3)+', '+screens[1].base.toFixed(3)+', '+
  screens[0].slope.toFixed(3)+', '+screens[1].slope.toFixed(3)+']  worst gaps '+
  screens[0].gap.toFixed(4)+' / '+screens[1].gap.toFixed(4))
console.log('\ncabins entry:')
console.log('  {rail:['+railBase.toFixed(3)+', '+(-railM).toFixed(3)+', '+top.toFixed(3)+', '+sill.toFixed(3)+'],'+
  'rake:['+screens.map(q=>q.base.toFixed(3)).join(', ')+', '+screens.map(q=>q.slope.toFixed(3)).join(', ')+'],'+
  'helm:[?, ?, ?, ?],rest:?}')
if(process.env.CHECK){
  const {cabins}=await import('../src/glazing.js')
  const c=cabins[id]
  if(c)console.log('shipped:',JSON.stringify(c.rail),JSON.stringify(c.rake))
}
