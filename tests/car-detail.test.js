import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector4} from 'three'
import {carDetail} from '../src/car-detail.js'
import {vehicleData,lineup,Motor} from '../src/motor.js'
import {PanelDamage,makeWearMap} from '../src/damage.js'

const file=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')
// Read the archived models from disk instead of over the network.
const open=globalThis.fetch
const disk=path=>new Response(readFileSync(new URL('../public/'+path,import.meta.url)))
const onDisk=async work=>{
  globalThis.fetch=async path=>disk(path)
  try{return await work()}finally{globalThis.fetch=open}
}

// A weak handset drove the same 143,160 triangles of car as a desktop while
// the traffic around it ran in eight thousand. This is the rule that says
// when that is allowed to stop.
test('Only a weak handset while the car is moving draws the compact body',()=>{
  assert.equal(carDetail(true,false),true)
  assert.equal(carDetail(true,true),false)
  assert.equal(carDetail(false,false),false)
  assert.equal(carDetail(false,true),false)
  assert.equal(carDetail(undefined,false),false)
})

const cars=await onDisk(async()=>{
  const out=[]
  for(let i=0;i<lineup.length;i++)out.push({full:await vehicleData(i),low:await vehicleData(i,true)})
  return out
})

test('Every chassis has a compact body that costs a fraction of the full one',()=>{
  for(const {full,low} of cars){
    const body=full.body.index.count/3,wheels=4*full.wheel.index.count/3
    const smallBody=low.body.index.count/3,smallWheels=4*low.wheel.index.count/3
    assert.ok(body+wheels>100000,full.label+' full '+(body+wheels))
    assert.ok(smallBody+smallWheels<12000,full.label+' compact '+(smallBody+smallWheels))
    assert.ok((body+wheels)/(smallBody+smallWheels)>13,full.label+' ratio')
    // The compact body is the car's own, so every table keyed by the
    // chassis id still finds it and the paint is authored to the same car.
    assert.equal(low.id,full.id)
    assert.equal(low.variant,full.variant)
    assert.equal(low.label,full.label)
  }
})

test('The compact body stands where the full body stands',()=>{
  for(const {full,low} of cars){
    for(const key of ['offset','radius','frontRadius','front','rear','tail'])
      assert.equal(low[key],full[key],full.label+' '+key)
    const bounds=g=>{
      const p=g.attributes.position.array,box=[1e9,-1e9,1e9,-1e9,1e9,-1e9]
      for(let i=0;i<p.length;i+=3){
        box[0]=Math.min(box[0],p[i]);box[1]=Math.max(box[1],p[i])
        box[2]=Math.min(box[2],p[i+1]);box[3]=Math.max(box[3],p[i+1])
        box[4]=Math.min(box[4],p[i+2]);box[5]=Math.max(box[5],p[i+2])
      }
      return box
    }
    const A=bounds(full.body),B=bounds(low.body)
    for(let i=0;i<6;i++){
      // The Serpe's compact tail lamp band stands twelve centimetres
      // proud of its tailgate. It has always done so, in the traffic and
      // in the road reflection, and it is a lamp lens over a panel, not
      // the body, so it is named here rather than hidden in the tolerance.
      const slack=full.id===5&&i===5?.14:.02
      assert.ok(Math.abs(A[i]-B[i])<slack,full.label+' extent '+i+' '+A[i]+' vs '+B[i])
    }
  }
})

// The car that goes compact is the same car. Its wheels, its brake discs,
// its wing, its tyres and its driver's hands stay exactly as they were,
// and the only thing that changes is which body the shell draws.
test('Going compact changes the body and nothing else about the car',()=>{
  for(const {full,low} of cars){
    const car=new Motor(full,{},'',0)
    const mat=car.material,body=car.shell.geometry,rims=car.rims.map(w=>w.geometry)
    const brake=car.getObjectByName('Verona · fixed calipers').geometry
    assert.equal(car.compact,false)
    assert.equal(car.compactBody(low.body),true,full.label+' refused to go compact')
    assert.equal(car.compact,true)
    assert.equal(car.material,mat,full.label+' lost its material')
    assert.equal(car.rims.length,4)
    assert.ok(car.rims.every((w,i)=>w.geometry===rims[i]),full.label+' changed its wheels')
    assert.equal(car.getObjectByName('Verona · fixed calipers').geometry,brake,full.label+' changed its brakes')
    assert.equal(typeof car.updateCabin,'function')
    assert.equal(typeof car.updateFlex,'function')
    assert.equal(typeof car.updateAero,full.id===0?'function':'undefined')
    // The compact body is the cheap one, by a long way.
    assert.equal(car.shell.geometry.index.count/3,low.body.index.count/3)
    assert.ok(car.shell.geometry.index.count/3<car.data.body.index.count/3/10)
    // And the car still poses, steers and brakes on it.
    const ride={wheels:[.11,.39,.33,.17].map(load=>({travel:.005,load}))}
    car.pose(3.21,.34,.06,.02,-.023,.8,1,0,9.87,ride)
    car.updateAero?.({time:1,vel:56,brake:1})
    assert.ok(Number.isFinite(car.rims[0].position.y))
    assert.equal(car.compactBody(null),true)
    assert.equal(car.compact,false)
    assert.equal(car.shell.geometry,body,full.label+' did not get its body back')
    car.material.dispose()
  }
})

test('A car that has never been made compact is untouched by the request',()=>{
  const {full,low}=cars[3]
  const car=new Motor(full,{},'',0)
  assert.equal(car.shells,null)
  assert.equal(car.compactBody(null),true)
  assert.equal(car.shells,null,'asking for the full body back should build nothing')
  assert.equal(car.shell.geometry,full.body)
  // A traffic car is never made compact, whatever it is handed.
  const traffic=new Motor(low,{},'',0)
  assert.equal(traffic.compactBody(low.body),false)
  assert.equal(traffic.compact,false)
  traffic.material.dispose();car.material.dispose()
})

// A weak handset can be in a crash while it is compact. The dent solver,
// the broken glass and the shed parts are all built from the car's own
// geometry, so the collision takes the full body back first and keeps it
// until the damage is repaired.
test('A collision takes the full body back and keeps it until the repair',()=>{
  const wear=makeWearMap()
  const hit={point:[.958,.549,-.48],normal:[1,0,0],side:1,speed:0,deltaV:13,slipSpeed:-4}
  for(const {full,low} of cars){
    const car=new Motor(full,{},'',0)
    const panel=new PanelDamage(car,wear,new Vector4())
    panel.strike(hit)
    assert.equal(panel.damaged,true)
    // Dented cars may not go compact, however often the renderer asks.
    assert.equal(car.compactBody(low.body),false,full.label+' went compact while dented')
    assert.equal(car.compact,false)
    assert.equal(car.shell.geometry,panel.geometry)
    // The strike itself never leaves the car compact.
    panel.repair()
    assert.equal(panel.damaged,false)
    assert.equal(car.compactBody(low.body),true,full.label+' stayed full after the repair')
    assert.equal(car.compact,true)
    // Striking a compact car brings the full body and the damaged paint
    // back together, in that order.
    panel.strike(hit)
    assert.equal(car.compact,false)
    assert.equal(car.shell.geometry,panel.geometry)
    assert.equal(car.shell.material,panel.material)
    // And letting the panel go always leaves the car on the body it was
    // built with, never on the compact one and never on a dead clone.
    panel.repair()
    car.compactBody(low.body)
    panel.detach()
    assert.equal(car.compact,false)
    assert.equal(car.shell.geometry,full.body)
    assert.equal(car.shell.material,car.material)
    panel.dispose()
    car.material.dispose()
  }
})

test('The renderer and the game ask for the body to follow the tier',()=>{
  const renderer=file('renderer.js'),main=file('main.js')
  for(const name of ['wantsLow','applyDetail','setRest','compactBody('])
    assert.ok(renderer.includes(name),'renderer.js has no '+name)
  // The switch is driven from the one place that knows whether the car is
  // at rest, and the answer to a switch is a redraw, not a silent change.
  assert.match(main,/if\(g\.setRest\?\.\(still\)\)this\.dirty=true/)
  assert.match(renderer,/carDetail\(this\.weak,this\.still\)/)
  assert.match(renderer,/car\.compactBody\(want\?body:null\)/)
  // The compact body is the one the traffic already fetched, so there is
  // nothing extra to download and nothing extra to wait for at boot.
  assert.match(renderer,/this\.trafficData\?\.\[id\]\?\.body/)
})
