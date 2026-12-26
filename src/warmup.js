import * as T from 'three'
import {impactPrograms} from './damage.js'

// Queue a small number of programs per submission. WebGL separates the
// variants for linear offscreen targets and the final sRGB presentation.
// Wrapping the meshes for compilation avoids reparenting the live scene.
export function gatherPrograms(roots,seen=new Set()){
  const items=[]
  const visit=o=>{
    if(!o?.isMesh&&!o?.isPoints&&!o?.isLine)return
    const list=Array.isArray(o.material)?o.material:[o.material]
    for(const material of list){
      if(!material?.isMaterial)continue
      const key=material.id+'/'+Number(!!o.isInstancedMesh)+'/'+Number(!!o.instanceColor)
      if(seen.has(key))continue
      seen.add(key)
      const proxy=Object.create(o)
      proxy.material=material
      proxy.children=[]
      items.push(proxy)
    }
  }
  for(const root of roots)root?.traverse(visit)
  return items
}
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))

// Texture upload and program linking are the two steps that can otherwise
// stall the very first drive. No animation or frame is drawn in this stage.
export async function warmDevice(g,progress,interior=false){
  const r=g.r,trace=globalThis.__stradaBootTrace
  if(!r.compileAsync)return
  const scene=g.scene
  const [resolve,isolate,scatter,film,air]=g.optics.passes
  const seen=new Set()
  // The first frame and the home orbit only need the car, the starting
  // stretch of road, the sky, nearby nature and the post chain. Compile
  // those now; everything else (cockpit, crash effects, tunnels, houses,
  // rain) links in the background once the loader has gone, so the road
  // is drivable seconds sooner. Interior-first players keep the cabin in
  // the critical set.
  const critical=[g.car,g.reflector,g.stage,g.sky,g.nature.root,g.basin.root,g.sprigs?.root,g.ivy?.root,g.trails?.mesh,g.leaves?.mesh]
  const deferred=[g.precipitation?.mesh]
  if(g.crashes){
    g.crashes.prepareBodies?.([g.car.data,...(g.trafficData??[])])
    g.impactPrograms??=impactPrograms([g.car,g.reflector],g.crashes)
    deferred.push(...g.impactPrograms,g.crashes.root)
  }
  if(g.cockpit?.root)(interior?critical:deferred).push(g.cockpit.root)
  const critItems=gatherPrograms([...critical,resolve,isolate,scatter,air],seen)
  const defItems=gatherPrograms([...deferred,scene,g.cockpit?.sunMap?.scene],seen)
  if(g.materials?.stream)defItems.push(...gatherPrograms([new T.Mesh(g.sky.geometry,g.materials.stream)],seen))
  // The shadow overrides run on the very first shadow pass.
  const rock=g.nature.sets[5]
  if(rock){
    const instance=Object.create(rock)
    instance.material=g.nature.depth;instance.children=[]
    critItems.push(instance)
  }
  critItems.push(new T.Mesh(g.sky.geometry,g.shadowDepth))
  const buildJobs=items=>{
    const jobs=[];let row=[]
    for(const item of items){
      // A material can be compiled with several different vertex layouts.
      if(row.length===5||row.some(o=>o.material===item.material)||
         row.length&&item.material===g.impactPrograms?.[0]?.material){jobs.push([row,g.mainTarget]);row=[]}
      row.push(item)
    }
    if(row.length)jobs.push([row,g.mainTarget])
    return jobs
  }
  const collectTextures=items=>{
    const textures=new Set()
    for(const item of items)for(const entry of Object.values(item.material.uniforms??{})){
      const t=entry?.value
      if(t?.isTexture&&t.version>0&&t.image&&!t.isRenderTargetTexture&&!t.isDepthTexture&&!t.isCubeTexture)textures.add(t)
    }
    return textures
  }
  const critJobs=buildJobs(critItems);critJobs.push([[film],null])
  const defJobs=buildJobs(defItems)
  const critTex=collectTextures(critItems)
  for(const name of g.preloadMaps??[]){
    const t=g.u[name]?.value
    if(t?.isTexture&&t.image&&!t.isRenderTargetTexture)critTex.add(t)
  }
  const defTex=collectTextures(defItems)
  for(const t of critTex)defTex.delete(t)
  if(g.crashes?.wear?.image&&!critTex.has(g.crashes.wear))defTex.add(g.crashes.wear)
  const total=critTex.size+critJobs.length*2
  let done=0
  const step=n=>progress?.((done+=n)/total,'Preparing the light')
  trace?.('ready to link',critItems.length,defItems.length,critTex.size)
  // Queue a small number of programs per submission. Each submission
  // restores the render target before yielding, so the deferred pass is
  // safe to run behind the live game.
  const run=async(jobs,textures,report)=>{
    const owner=new Set()
    const overlap=!!r.extensions?.has?.('KHR_parallel_shader_compile')
    const lanes=!overlap?1:jobs.length>9&&globalThis.navigator?.hardwareConcurrency>=8?3:2
    const rows=jobs.map((_,i)=>i)
    const compile=async()=>{
      while(rows.length){
        const j=rows.findIndex(i=>jobs[i][0].every(o=>!owner.has(o.material)))
        if(j===-1)break
        const job=rows.splice(j,1)[0]
        const [items,target]=jobs[job]
        for(const o of items)owner.add(o.material)
        const group=new T.Group();group.children=items
        const back=r.getRenderTarget()
        let task
        try{r.setRenderTarget(target);task=r.compileAsync(group,g.camera,scene)}finally{r.setRenderTarget(back)}
        await task
        // The driver has linked these, but reflection on the first drawn
        // object can still force a synchronous program log query.
        for(const proxy of items){
          const program=r.properties?.get(proxy.material)?.currentProgram
          program?.getUniforms()
          program?.getAttributes()
        }
        for(const o of items)owner.delete(o.material)
        if(report)step(2)
        await tick()
      }
    }
    const upload=async()=>{
      for(const texture of textures){
        await tick()
        if(r.getContext().isContextLost())throw Error('WebGL context unavailable')
        r.initTexture(texture)
        if(report)step(1)
      }
    }
    await Promise.all([...Array.from({length:lanes},compile),upload()])
  }
  await run(critJobs,critTex,true)
  trace?.('warmed critical')
  if(defJobs.length||defTex.size){
    const later=()=>{run(defJobs,defTex,false).catch(()=>{})}
    if(globalThis.requestIdleCallback)globalThis.requestIdleCallback(later,{timeout:3500})
    else setTimeout(later,700)
  }
}
export function loaderProgress(root,label,offline){
  const start=offline?.21:.03
  let value=start
  return (amount,stage)=>{
    const pct=start+(1-start)*Math.min(1,Math.max(0,amount))
    if(pct<value)return
    value=pct
    root.style.setProperty('--loaded',String(value))
    if(label.textContent!==stage)label.textContent=stage
  }
}
