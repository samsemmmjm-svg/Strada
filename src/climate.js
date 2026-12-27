import {smooth,tunnelShade,ROUTE_ID} from './route.js'

// Distance fixes each rain band to the landscape. The player can double
// back through a front, or jump to a sector without waiting for a fade.
export const weatherNames=['Changing','After rain','Rain','Dry']
const front=(x,a,b,c,d)=>smooth(a,b,x)*(1-smooth(c,d,x))

const SERABANDS={
  rain:[[.867,4440,4690,4970,5310],[.56,5760,6010,6510,6900],[1,12370,12910,13725,14310],[.39,18510,18780,19150,19660]],
  cover:[[.912,4110,4700,5150,5790],[.665,5530,5950,6570,7380],[.966,11580,12870,13750,14920],[.475,18020,18610,19130,19890]],
  damp:[[.725,7800,9250,11450,12520],[.822,14370,16600,17900,18670]]
}
// On the Cristallo the same fronts arrive as snowfall and pass cloud.
const NEVEBANDS={
  rain:[[.38,500,900,1500,2100],[.66,4250,4600,5100,5600],[.82,11800,12400,13300,14100],[1,16050,16600,17450,18200],[.42,19700,20100,20700,21400]],
  cover:[[.7,300,900,1900,2600],[.85,4000,4600,5300,5900],[.95,15600,16400,17600,18500],[.5,20400,21000,21800,22600]],
  damp:[[.55,20500,21400,22600,23500]]
}
const BANDS=ROUTE_ID==='neve'?NEVEBANDS:SERABANDS

export function climate(out,mode,d){
  let rain=0,cover=0,damp=1
  if(mode===0){
    // Cool air gathers beneath the canopy and again on the upper climb.
    // Mist arrives before the first drops. Pavement takes longer to dry.
    for(const [w,a,b,c,e] of BANDS.rain)rain+=w*front(d,a,b,c,e)
    for(const [w,a,b,c,e] of BANDS.cover)cover+=w*front(d,a,b,c,e)
    for(const [w,a,b,c,e] of BANDS.damp)damp-=w*front(d,a,b,c,e)
  }else if(mode===2){
    rain=1
    cover=.974
  }else if(mode===3){
    damp=0
  }
  out.wetness=damp
  out.rain=rain*(1-tunnelShade(d))
  out.cover=cover
  return out
}
