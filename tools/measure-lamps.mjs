/* Measure where each car's main beam projectors sit, in the model frame.
 *
 *   node tools/measure-lamps.mjs [id...]
 *
 * A projector is a run of emitter faces (finish tag 10) at the front of the
 * shell. For each one we report the centre and radius of the emitter disc,
 * which is what tests/headlamps.test.js asserts against. Runs the same
 * prepareGlass-independent path as the game, straight off the packed file.
 */
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {dirname,join} from 'node:path'
import {Ray,Vector3 as Point} from 'three'
import {vehicleData,lineup} from '../src/motor.js'

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..')
const prior=globalThis.fetch
globalThis.fetch=async p=>new Response(await readFile(join(ROOT,'public',String(p).replace(/^\.?\//,''))))

const EMITTER=10
const store=new Map()
const cache=new Map()

function lampParts(body){
  const {position:p,finish:f}=body.attributes,I=body.index.array
  const parts=[]
  for(let i=0;i<I.length;i+=3){
    const j=I[i]
    if(p.getZ(j)>-1.42||p.getY(j)<.139)continue
    const a=new Point().fromBufferAttribute(p,j)
    const b=new Point().fromBufferAttribute(p,I[i+1])
    const c=new Point().fromBufferAttribute(p,I[i+2])
    parts.push({a,b,c,material:f.getX(j)})
  }
  return parts
}
// The frontmost surface under an orthographic ray down the car's axis.
function firstSurface(parts,x,y){
  const ray=new Ray(new Point(x,y,-4),new Point(0,0,1))
  const p=new Point()
  let z=0,m=-1
  for(const {a,b,c,material} of parts){
    if(ray.intersectTriangle(a,b,c,false,p)&&p.z<z){z=p.z;m=material}
  }
  return {z,m}
}
// Does [x,y,r] satisfy the emitter / convex lens / recessed cup contract?
function probe(parts,metal,x,y,r){
  // The contract is asserted on both sides of the car, so probe both.
  for(const side of [-1,1]){
    const at=(u,v=0)=>firstSurface(parts,side*(x+u*r),y+v*r)
    const core=at(0)
    if(core.m!==10)return false
    for(const sign of [-1,1]){
      if(at(.366*sign).m!==1)return false
      if(at(0,.332*sign).m!==1)return false
      const cup=at(.718*sign)
      if(cup.m!==metal)return false
      if(!(cup.z-core.z>.062*r))return false
    }
    const crest=.5*(at(.366).z+at(-.366).z)-core.z
    if(!(crest>.018*r&&crest<.126*r))return false
  }
  return true
}
const ids=process.argv.slice(2).map(Number)
if(!ids.length)for(let i=0;i<lineup.length;i++)ids.push(i)

// Group vertices that share an emitter tag into connected blobs, then take
// the centroid and the radius of each blob in the x/y plane.
function blobs(body){
  const {position:p,finish:f}=body.attributes,I=body.index.array
  const seen=new Uint8Array(p.count),out=[]
  const key=new Map()
  for(let i=0;i<p.count;i++){
    if(f.getX(i)!==EMITTER)continue
    const z=p.getZ(i)
    if(z>-1.42||p.getY(i)<.139)continue
    key.set(i,true)
  }
  // weld by rounded position so shared corners join up
  const at=new Map()
  for(const i of key.keys()){
    const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*900)).join(',')
    if(!at.has(k))at.set(k,[])
    at.get(k).push(i)
  }
  const adj=new Map()
  const link=(a,b)=>{
    if(!adj.has(a))adj.set(a,[])
    if(!adj.has(b))adj.set(b,[])
    adj.get(a).push(b);adj.get(b).push(a)
  }
  for(let t=0;t<I.length;t+=3){
    const tri=[I[t],I[t+1],I[t+2]].filter(i=>key.has(i))
    if(tri.length<2)continue
    for(let a=0;a<tri.length;a++)for(let b=a+1;b<tri.length;b++)link(tri[a],tri[b])
  }
  for(const [,group] of at)for(let a=1;a<group.length;a++)link(group[0],group[a])
  for(const start of key.keys()){
    if(seen[start])continue
    const stack=[start];seen[start]=1;const group=[]
    while(stack.length){
      const i=stack.pop();group.push(i)
      for(const n of adj.get(i)??[])if(!seen[n]){seen[n]=1;stack.push(n)}
    }
    let x=0,y=0,z=0
    for(const i of group){x+=p.getX(i);y+=p.getY(i);z+=p.getZ(i)}
    x/=group.length;y/=group.length;z/=group.length
    let r=0
    for(const i of group)r=Math.max(r,Math.hypot(p.getX(i)-x,p.getY(i)-y))
    out.push({n:group.length,x,y,z,r})
  }
  return out.filter(b=>b.n>=6)
}

try{
  for(const id of ids){
    for(const lite of [false,true]){
      let data
      try{data=await vehicleData(id,lite)}catch(e){console.log(id,lite?'traffic':'full','—',e.message);continue}
      const found=blobs(data.body).sort((a,b)=>b.y-a.y||a.x-b.x)
      // Keep the positive-x side only; the lamps are mirrored.
      const right=found.filter(b=>b.x>0).sort((a,b)=>b.x-a.x)
      // The test probes the projector as a whole, so grow each emitter to
      // the radius of the convex lens that surrounds it.
      const {position:p,finish:f}=data.body.attributes
      for(const b of right){
        let r=b.r
        for(let i=0;i<p.count;i++){
          if(f.getX(i)!==1)continue
          if(p.getZ(i)>-1.42||p.getY(i)<.139)continue
          const d=Math.hypot(p.getX(i)-b.x,p.getY(i)-b.y)
          if(d<.14&&d>r)r=d
        }
        b.full=r
      }
      console.log(`model ${id} · ${data.label} · ${lite?'traffic':'full'} · ${found.length} emitters, ${right.length} per side`)
      // Solve for the probe radii the headlamp contract accepts, by running
      // the same ray assertions the test makes. The accepted set is not
      // contiguous, so keep every step rather than the largest one.
      const parts=lampParts(data.body)
      cache.set(id+'|'+lite,parts)
      const metal=lite?4:5
      const hits=[]
      for(const b of right){
        const ok=[]
        for(let k=6;k<=70;k++){
          const r=k*.002
          if(probe(parts,metal,b.x,b.y,r))ok.push(k)
        }
        if(ok.length)hits.push({x:b.x,y:b.y,ok})
        console.log(`   centre [${b.x.toFixed(3)}, ${b.y.toFixed(3)}]  emitter ${b.r.toFixed(3)}  -> radii ${(ok.map(k=>(k*.002).toFixed(3)).join(' ')||'none')}`)
      }
      store.set(id+'|'+lite,hits)
    }
    // A beams entry has to satisfy the detailed model and the traffic
    // model at the same time, and the traffic emitter sits a millimetre
    // away, so search centre and radius together over both shells.
    const full=store.get(id+'|false')??[],liteM=store.get(id+'|true')??[]
    const out=[]
    for(const f of full){
      const match=liteM.find(l=>Math.abs(l.x-f.x)<.012&&Math.abs(l.y-f.y)<.012)
      if(!match)continue
      const cand=f.ok.filter(k=>match.ok.includes(k))
      const wide=cand.length?cand:[...new Set([...f.ok,...match.ok])]
      let best=null
      for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){
        const x=Math.round((.5*(f.x+match.x)+dx*.001)*1000)/1000
        const y=Math.round((.5*(f.y+match.y)+dy*.001)*1000)/1000
        const ok=wide.filter(k=>probe(cache.get(id+'|false'),5,x,y,k*.002)&&
                                probe(cache.get(id+'|true'),4,x,y,k*.002))
        if(ok.length&&(!best||ok.length>best.n))best={x,y,r:ok[Math.floor(ok.length/2)]*.002,n:ok.length}
      }
      if(best)out.push([best.x,best.y,best.r])
    }
    console.log('   beams['+id+'] = ['+out.map(h=>`[${h[0].toFixed(3)},${h[1].toFixed(3)},${h[2].toFixed(3)}]`).join(',')+']')
    console.log('')
  }
}finally{globalThis.fetch=prior}
