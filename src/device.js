// How much phone the game has been given.
//
// A coarse pointer and a small screen tell us the player is on a handset,
// but nothing about which handset. A budget phone from several years ago
// and this year's flagship both answered the same, so both started on the
// same automatic budget and the weak one spent its first seconds of
// driving discovering it could not keep up. Those are the seconds in
// which somebody decides whether to keep a game.
//
// Only generic capability counts are read here. The project deliberately
// keeps no list of renderer names, which go stale and mislabel whole
// families, so nothing in this file looks at what the GPU calls itself.

export const WEAK=0,FAIR=1,STRONG=2

// navigator.deviceMemory reports gigabytes, rounded down to a power of two
// and capped at eight. Browsers that do not implement it report nothing,
// which must not be read as a weak device.
function memoryScore(memory){
  if(!Number.isFinite(memory)||memory<=0)return null
  if(memory<=2)return WEAK
  if(memory<=4)return FAIR
  return STRONG
}
function coreScore(cores){
  if(!Number.isFinite(cores)||cores<=0)return null
  if(cores<=2)return WEAK
  if(cores<=4)return FAIR
  return STRONG
}
// Screen size says almost nothing about power. The commonest budget
// handset in the world is three hundred and sixty by eight hundred, and so
// is a current one, so this may only mark out the genuinely small and
// genuinely old. It must never flatter a device the other counts have
// already judged, and it must never condemn an ordinary phone for its
// ordinary dimensions.
function screenScore(width,height){
  const short=Math.min(width,height)
  if(!(short>0))return null
  return short<=320?WEAK:null
}

// The worst signal wins. A handset with eight cores and one gigabyte of
// memory is held back by the memory, not helped by the cores.
export function deviceTier({coarse=false,memory,cores,width=0,height=0}={}){
  if(!coarse)return STRONG
  const scores=[memoryScore(memory),coreScore(cores),screenScore(width,height)].filter(s=>s!==null)
  if(!scores.length)return FAIR
  return Math.min(...scores)
}

export function tierName(tier){
  return tier===WEAK?'weak':tier===FAIR?'fair':'strong'
}

// Read the real browser. Every property is optional, so this is safe on a
// desktop, in a worker, and in the staging build the tests drive.
export function readDevice(view=globalThis){
  const nav=view.navigator??{}
  const canvas=view.document?.getElementById?.('world')
  const width=canvas?.clientWidth||view.innerWidth||0
  const height=canvas?.clientHeight||view.innerHeight||0
  const coarse=!!view.matchMedia?.('(pointer:coarse)').matches
  return {
    coarse,
    memory:Number.isFinite(nav.deviceMemory)?nav.deviceMemory:undefined,
    cores:Number.isFinite(nav.hardwareConcurrency)?nav.hardwareConcurrency:undefined,
    width,height
  }
}

// What a first run should choose before anybody has touched the settings.
// A player who has already picked their own keeps what they picked; these
// are only the defaults a brand new install opens with. Thirty frames a
// second that never miss look far better than sixty that keep stumbling,
// and motion blur is a whole extra full-screen pass.
export function gentleDefaults(tier){
  if(tier===WEAK)return {frameLimit:1,motion:false}
  if(tier===FAIR)return {frameLimit:0,motion:true}
  return null
}
