import {stageAt,sections,ROUTE_ID} from './route.js'

// Each station gives the driver a short approach to the subject. World
// distance is always metres, including when the HUD displays miles.
const SERA=[
  [2226,'Lakeside village','Follow the waterfront past the bell tower and stone houses.'],
  [2984,'Island fortress','Look left across the water from the viaduct to Rocca dell’Airone.'],
  [4068,'Forest falls','The cascade drops into the creek on the right, beyond the timber rail.'],
  [8180,'San Luca square','Pass the church and fountain in the old centre of San Luca.'],
  [8708,'Old harbour','Look toward the boats and the vaulted boatyard on the left.'],
  [14068,'High viaduct','Drive out of the trees onto the long crossing above Val di Rocca.'],
  [17168,'Gondola line','Watch the cabins cross above the snowy pass.'],
  [18160,'Observatory','Look left at the moving telescope inside the zinc dome.'],
  [20813,'Sunset crossing','Take the elevated curve along Costa d’Oro toward the coast.'],
  [23910,'Punta Stella','Roll into the final bend beside the lighthouse and its turning beacon.']
]
const NEVE=[
  [2200,'Valley chalets','Snowy rooftops and woodsmoke line the first bends out of Val Fonduta.'],
  [3050,'Frozen lake','Cross the bridge road along the white shore of the frozen lake.'],
  [4110,'Ice falls','The cascade hangs frozen on the right, beyond the timber rail.'],
  [8000,'Borgo square','Pass the church and fountain in the snow-covered centre of Borgo Alpino.'],
  [8800,'Shore ice','Look left toward the pale ice shelves on the far shore.'],
  [14200,'High viaduct','Drive out of the pines onto the long crossing above the gorge.'],
  [17168,'Gondola line','Watch the cabins cross above the snowy pass.'],
  [19050,'Gallery tunnel','Thread the rock gallery cut into the north face.'],
  [20813,'Sunny descent','Take the elevated curve down the south face toward the sun.'],
  [23910,'Cima Cristallo','Roll into the final bend beneath the summit beacon.']
]
export const lookouts=(ROUTE_ID==='neve'?NEVE:SERA).map(([d,name,description])=>({d,name,description,section:sections[stageAt(d)].name}))
