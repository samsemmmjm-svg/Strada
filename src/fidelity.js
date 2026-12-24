// Budgets expressed in world space. Only pixel density responds to frame
// time: the view of a hillside must not change when the GPU gets busy.
function preset(label,scale,pixels,mirror,probe,air,shadow,density,ahead,back,forest,crown,limbs,stone,verge){
  const road=Math.ceil(ahead/80)
  const rear=Math.ceil(back/80)
  const sight=Math.round(ahead*.908)
  return Object.freeze({label,scale,pixels,mirror,probe,air,shadow,density,ahead,back,forest,crown,limbs,stone,verge,road,rear,sight})
}
export const profiles=Object.freeze([
  //             size   pixel cap  road  cube air   sun   near    road rear wood 3D  forks rock plant
  preset('Auto',   0,    2100000, 0,     256,0,    0,     .87,    930,467, 734, 57,17.5,174,  1.07),
  preset('Low',    .74,  1630000, .344,  192,.72,  1280,  .68,    774,467, 568, 43,13.2,127,   .81),
  preset('Medium', .935, 2350000, .487,  256,.935, 1792,  .935,   935,467, 754, 64,18.3,188,  1.16),
  // High preserves the old Ultra resolution and reflection budget.
  preset('High',   1,    4020000, .64,   320,1,    2304,  1.,    1088,549, 924, 81,23.5,226,  1.37),
  preset('X-High', 1.067,5120000, .763,  384,1.14, 3072,  1.18,  1250,625,1082,102,31.0,282,  1.58),
  preset('Ultra',  1.17, 6720000, .875,  512,1.28, 3840,  1.38,  1410,709,1235,126,37.5,336,  1.83)
])
export const qualityNames=profiles.map(q=>q.label)
export function pixelBudget(index,adaptive,parked,dynamic=index===0,weak=false){
  const view=profiles[index]||profiles[0]
  const ceiling=view.scale||1
  const driving=dynamic&&!parked
  const scale=driving?Math.min(ceiling,adaptive):ceiling
  let mirrorScale=view.mirror||(scale>.93?.463:.354)
  if(parked&&index!==1)mirrorScale=Math.max(mirrorScale,.712)
  // A wet road only samples the low frequencies of the reflection.
  // Scale this pass separately while protecting the finest preset at rest.
  if(driving&&scale<1)mirrorScale=Math.min(mirrorScale,.219+scale*.363)
  // A weak handset driving is asked for the road reflection at its own cost
  // and it is a heavy one: measured on an emulated two-gigabyte handset,
  // the mirror and the body probe together drew 249,494 of the 984,552
  // triangles in a single frame, a quarter of the whole picture, and both
  // are second and third renders of the same scene. Giving them up is the
  // single largest saving available and it costs a sheen on wet tarmac.
  if(weak&&driving)mirrorScale=0
  return {view,scale,mirrorScale,driving}
}

// Limit the offscreen buffers on high-DPI handsets, independently of photo export.
// A handset the device tier called weak gets a tighter ceiling again, so
// its very first frame is one it can finish.
export const WEAK_AUTO_PIXELS=760000,WEAK_LOW_PIXELS=620000
export function renderPixelCap(view,handheld,weak=false){
  if(handheld&&view===profiles[0])return weak?WEAK_AUTO_PIXELS:1280000
  if(handheld&&view===profiles[1])return weak?WEAK_LOW_PIXELS:960000
  return view.pixels
}

// Preserve automatic scaling when a dense display is already pixel-capped.
// Fixed oversampling stops at the GPU budget even on a large monitor.
export function screenScale(width,height,dpr,scale,maxPixels){
  const limit=Math.sqrt(maxPixels/(width*height))
  return Math.min(dpr*scale,limit*Math.min(1,scale))
}

// World placement, coverage and lens are independent of off-screen buffers.
// The light can cover 76 m with a 30 mm texel while the moving view is
// sub-HD. Changes are amortized at the next complete shadow publication.
export function effectPlan(view,scale,adaptive,exportPixels=0){
  const driven=adaptive&&!exportPixels
  const air=view.air||scale
  const detail=driven?Math.min(air,.545+scale*.471):air
  const atlas=driven&&scale<.88?Math.min(view.shadow,scale<.673?2560:3072):view.shadow
  const paint=driven&&scale<.896?Math.min(view.probe,scale<.673?224:288):view.probe
  return {detail,atlas,paint}
}

// A puddle projects a fixed patch of the world. Distance and rotation
// invalidate that projection ahead of the normal multi-frame cadence.
// Refresh one face of the body probe on a different frame. A shadow
// refresh can borrow the spare slot, unless motion forces a refresh.
export function reflectionSchedule(frame,skip,moving,busy,roadTravel,headingChange,paintTravel,roadAge,paintAge,weak=false){
  // Nothing is refreshed when the passes themselves have been given up.
  if(weak)return 0
  if(!moving)return (Number(!skip||frame%2===0||roadTravel>1.636||headingChange>.072))|
    (Number(paintTravel>.38&&(!skip||frame%2===1||paintTravel>1.795))<<1)
  const road=roadTravel>3.1||headingChange>.052||roadAge>=4||roadAge>=3&&!busy
  const paint=paintTravel>3.77||paintTravel>.62&&(paintAge>=4||paintAge>=2&&!road&&!busy)
  return Number(road)|(Number(paint)<<1)
}

// Resolution is only one of the levers. The rule above, that only pixel
// density answers the frame time, keeps a hillside from changing shape
// while the GPU is busy, and it is the right rule frame to frame. But it
// leaves a weak handset with nothing to give: it keeps the full forest,
// the full shadow atlas and the full reflection, and only grows blurrier.
// The result is a blurry picture that still misses its frames, which is
// worse than a sharp cheap one.
//
// So Auto alone is allowed to fall back to the next profile down. It only
// does so once the adaptive scale has already reached its floor, so
// resolution has genuinely run out, and only after the rate has been short
// for several windows, so a single busy moment cannot trigger it. Coming
// back up is deliberately much slower, because a picture that keeps
// changing detail is more distracting than one that stays cheap.
export const AUTO_PROFILE=0,LOW_PROFILE=1

export class DetailFallback {
  constructor(shortWindows=3,longWindows=20){
    this.shortWindows=shortWindows
    this.longWindows=longWindows
    this.reset()
  }
  reset(){this.short=0;this.long=0;this.dropped=false}
  // framesPerSecond is the measured rate of ordinary frame intervals;
  // floor is the lowest scale the current plan allows.
  consider({profile,scale,floor,framesPerSecond,target=60}){
    if(profile!==AUTO_PROFILE){this.reset();return false}
    const want=target||60
    if(!(framesPerSecond>0)||!(floor>0))return false
    // Only a plan that has spent its resolution may ask for less detail.
    const spent=scale<=floor*1.06
    if(spent&&framesPerSecond<want*.8){
      this.short++;this.long=0
      if(!this.dropped&&this.short>=this.shortWindows){
        this.dropped=true
        return true
      }
    }else if(this.dropped&&framesPerSecond>want*.94){
      this.long++;this.short=0
      if(this.long>=this.longWindows){
        this.reset()
        return true
      }
    }else{
      this.short=0;this.long=0
    }
    return false
  }
  // The profile the game should actually draw with. The player's own
  // setting is never rewritten, so Auto stays Auto in the menu.
  resolve(profile){return profile===AUTO_PROFILE&&this.dropped?LOW_PROFILE:profile}
}
