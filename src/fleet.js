// Local road traffic shares the three collision footprints, wheel offsets and
// swept chassis envelopes. Variant determines just the mesh, paint and roof.
// Keep its random stream independent of the traffic and time-trial simulation.
export const localVehicles=[
  'Viaggio Livia Turismo','Viaggio Rocca Q4','Viaggio Borgo Furgone'
]
const localPaint=[
  [0,4,0,5,6,7,3,5], [0,4,4,5,0,6,3,1], [4,4,2,6,1,3,4,4]
]
// Player chassis keep model files 0-6. The Viaggio road cars are published
// as model files 7-9, so a local vehicle is either its sports chassis (id)
// or one of the three Viaggio bodies (id+7).
export const trafficOffset=7
export function variantAt(id,d,direction){
  let x=Math.imul(Math.round(d*8)^(direction>0?0x4ab08325:0x688fd9dd),0x6b43a9b5)
  x=Math.imul(x^x>>>16,0x21f0aaad)
  return id+((x>>>0)<0xb3333333?trafficOffset:0)
}
export function localTint(id,variant,base){
  return variant===id?base:localPaint[id][base]
}
export const fleetKey=t=>t.variant??t.id
export const trafficModels=3
export function fetchFleet(load,players){
  // Every lite model the renderer can draw: the player chassis that exist
  // today plus the three Viaggio bodies. The result is sparse and keyed by
  // model file id, so trafficOffset can sit past the last player car.
  const ids=[]
  for(let i=0;i<players;i++)ids.push(i)
  for(let i=0;i<trafficModels;i++)ids.push(trafficOffset+i)
  return Promise.all(ids.map(i=>load(i,true))).then(list=>{
    const byId=[]
    ids.forEach((id,k)=>{byId[id]=list[k]})
    return byId
  })
}
