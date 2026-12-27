import test from 'node:test'
import assert from 'node:assert/strict'
import {deviceTier,readDevice,gentleDefaults,tierName,WEAK,FAIR,STRONG} from '../src/device.js'
import {DetailFallback,renderPixelCap,profiles,WEAK_AUTO_PIXELS,WEAK_LOW_PIXELS} from '../src/fidelity.js'
import {resolutionPlan} from '../src/driving-resolution.js'
import {screenScale} from '../src/fidelity.js'

const handset=(memory,cores,width=390,height=844)=>({coarse:true,memory,cores,width,height})

test('A handset is judged by its weakest part, not its strongest',()=>{
  assert.equal(deviceTier(handset(1,8,390,844)),WEAK)
  assert.equal(deviceTier(handset(8,2,390,844)),WEAK)
  assert.equal(deviceTier(handset(8,8,320,480)),WEAK)
  assert.equal(deviceTier(handset(8,4,390,844)),FAIR)
  assert.equal(deviceTier(handset(4,8,390,844)),FAIR)
  // A bottom-tier GPU family floors the verdict however many cores the
  // handset advertises; an unlisted family says nothing either way, and
  // the digit guard keeps flagship Mali-G710/G715 out of the G71 verdict.
  const gpuHandset=gpu=>({coarse:true,memory:8,cores:8,width:390,height:844,gpu})
  assert.equal(deviceTier(gpuHandset('ANGLE (Samsung, Mali-G52 MC2, OpenGL ES 3.2)')),WEAK)
  assert.equal(deviceTier(gpuHandset('Adreno (TM) 505')),WEAK)
  assert.equal(deviceTier(gpuHandset('PowerVR GE8320')),WEAK)
  assert.equal(deviceTier(gpuHandset('SwiftShader Device (Subzero)')),WEAK)
  assert.equal(deviceTier(gpuHandset('ANGLE (Google, Vulkan 1.3.0, Adreno (TM) 740)')),STRONG)
  assert.equal(deviceTier(gpuHandset('Mali-G710 MC10')),STRONG)
  assert.equal(deviceTier(gpuHandset('Mali-G715 MC7')),STRONG)
  assert.equal(deviceTier(handset(8,8,390,844)),STRONG)
  // A modern handset's ordinary dimensions must never read as weakness.
  assert.equal(deviceTier(handset(8,8,414,896)),STRONG)
  assert.equal(deviceTier(handset(8,8,360,800)),STRONG)
  assert.equal(deviceTier({coarse:false,memory:1,cores:2,width:390,height:844}),STRONG)
  assert.equal(deviceTier({coarse:true}),FAIR)
  assert.equal(deviceTier({coarse:true,width:0,height:0}),FAIR)
  assert.equal(deviceTier({}),STRONG)
  assert.deepEqual([WEAK,FAIR,STRONG].map(tierName),['weak','fair','strong'])
})
test('A browser that reports nothing is never called weak',()=>{
  // deviceMemory is absent on several engines. Silence is not evidence, so
  // an unknown handset is placed in the middle rather than at the bottom.
  assert.equal(deviceTier({coarse:true,width:414,height:896}),FAIR)
  assert.equal(deviceTier({coarse:true,memory:undefined,cores:undefined,width:414,height:896}),FAIR)
  assert.equal(deviceTier({coarse:true,memory:NaN,cores:NaN,width:414,height:896}),FAIR)
  const view={navigator:{},innerWidth:414,innerHeight:896,matchMedia:()=>({matches:true})}
  assert.deepEqual(readDevice(view),{coarse:true,memory:undefined,cores:undefined,width:414,height:896,gpu:undefined})
  const bare=readDevice({})
  assert.equal(bare.coarse,false)
  assert.equal(deviceTier(bare),STRONG)
})
test('A first run on a weak handset opens at a cadence it can hold',()=>{
  assert.deepEqual(gentleDefaults(WEAK),{frameLimit:1,motion:false})
  assert.deepEqual(gentleDefaults(FAIR),{frameLimit:0,motion:true})
  assert.equal(gentleDefaults(STRONG),null)
  // Thirty frames a second is frameRates[1], and it halves the work asked
  // for every second. Nothing here touches a player who already chose.
  assert.equal(gentleDefaults(WEAK).frameLimit,1)
})
test('A weak handset is given a smaller offscreen buffer than a capable one',()=>{
  assert.equal(renderPixelCap(profiles[0],true,false),1280000)
  assert.equal(renderPixelCap(profiles[1],true,false),960000)
  assert.equal(renderPixelCap(profiles[0],true,true),WEAK_AUTO_PIXELS)
  assert.equal(renderPixelCap(profiles[1],true,true),WEAK_LOW_PIXELS)
  assert(WEAK_AUTO_PIXELS<1280000&&WEAK_LOW_PIXELS<960000)
  assert(WEAK_LOW_PIXELS<WEAK_AUTO_PIXELS)
  // A desktop is never capped, whatever it reports about itself.
  for(const q of profiles)assert.equal(renderPixelCap(q,false,true),q.pixels)
  // Even the tighter cap still resolves a handheld screen without starving
  // it, so the first frame is cheap rather than unreadable.
  const r=Math.sqrt(WEAK_LOW_PIXELS/(390*844))
  assert(r>.9&&r<1.6,'scale '+r)
})
test('Auto gives up detail only after it has run out of pixels',()=>{
  const plan=resolutionPlan(profiles[0],390,844,2.75,30)
  const floor=plan.floor
  const slow={profile:0,scale:floor,floor,framesPerSecond:14,target:30}
  const f=new DetailFallback()
  // Plenty of resolution left: fewer pixels may still fix it, so hold.
  for(let i=0;i<9;i++)
    assert.equal(f.consider({...slow,scale:floor*2.4}),false)
  assert.equal(f.dropped,false)
  // A single short window must not change the picture.
  assert.equal(f.consider(slow),false)
  assert.equal(f.consider(slow),false)
  assert.equal(f.dropped,false)
  assert.equal(f.consider(slow),true)
  assert.equal(f.dropped,true)
  assert.equal(f.resolve(0),1)
  // The player's own setting is never rewritten.
  assert.equal(f.resolve(2),2)
  assert.equal(f.resolve(5),5)
})
test('Auto recovers slowly and only when the handset is comfortable again',()=>{
  const f=new DetailFallback(3,20)
  const floor=.4
  for(let i=0;i<3;i++)f.consider({profile:0,scale:floor,floor,framesPerSecond:12,target:30})
  assert.equal(f.resolve(0),1)
  const fine={profile:0,scale:floor,floor,framesPerSecond:30,target:30}
  // Not yet: a handful of good seconds must not flip the detail back.
  for(let i=0;i<19;i++)assert.equal(f.consider(fine),false)
  assert.equal(f.resolve(0),1)
  assert.equal(f.consider(fine),true)
  assert.equal(f.resolve(0),0)
  assert.equal(f.dropped,false)
})
test('A chosen quality is never overridden by the fallback',()=>{
  for(const profile of [1,2,3,4,5]){
    const f=new DetailFallback()
    for(let i=0;i<40;i++)
      assert.equal(f.consider({profile,scale:.3,floor:.3,framesPerSecond:8,target:60}),false)
    assert.equal(f.dropped,false)
    assert.equal(f.resolve(profile),profile)
  }
})
test('The fallback ignores a browser pause and an unmeasured window',()=>{
  const f=new DetailFallback()
  const floor=.4
  assert.equal(f.consider({profile:0,scale:floor,floor,framesPerSecond:0,target:60}),false)
  assert.equal(f.consider({profile:0,scale:floor,floor,framesPerSecond:NaN,target:60}),false)
  assert.equal(f.consider({profile:0,scale:floor,floor:0,framesPerSecond:8,target:60}),false)
  assert.equal(f.consider({profile:0,scale:floor,floor,framesPerSecond:8}),true===false)
  assert.equal(f.dropped,false)
  // Missing cadence falls back to sixty rather than dividing by nothing.
  const g=new DetailFallback()
  for(let i=0;i<2;i++)g.consider({profile:0,scale:.4,floor:.4,framesPerSecond:10})
  assert.equal(g.consider({profile:0,scale:.4,floor:.4,framesPerSecond:10}),true)
})

test('The adaptive plan is solved against the ceiling the renderer really applies',()=>{
  const width=390,height=844,dpr=2.75
  for(const weak of [false,true]){
    const cap=renderPixelCap(profiles[0],true,weak)
    const plan=resolutionPlan(profiles[0],width,height,dpr,weak?30:60,cap)
    // The picture can never be planned larger than the buffer it is drawn
    // into. Before this, a weak handset was told it had two million pixels.
    const start=width*height*screenScale(width,height,dpr,plan.initial,cap)**2
    assert(start<=cap+2,start+' over '+cap)
    const bottom=width*height*screenScale(width,height,dpr,plan.floor,cap)**2
    assert(bottom<=start+2)
    assert(plan.floor>0&&plan.floor<=plan.initial&&plan.initial<=plan.maxScale)
  }
  const weakPlan=resolutionPlan(profiles[0],width,height,dpr,30,renderPixelCap(profiles[0],true,true))
  const fullPlan=resolutionPlan(profiles[0],width,height,dpr,60)
  const weakStart=width*height*screenScale(width,height,dpr,weakPlan.initial,renderPixelCap(profiles[0],true,true))**2
  const fullStart=width*height*screenScale(width,height,dpr,fullPlan.initial,profiles[0].pixels)**2
  assert(weakStart<fullStart*.7,'a weak handset must open far cheaper: '+weakStart+' vs '+fullStart)
})
