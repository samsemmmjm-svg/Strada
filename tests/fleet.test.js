import {test} from 'node:test'
import assert from 'node:assert/strict'
import {localTint,variantAt,fetchFleet,fleetKey,trafficOffset} from '../src/fleet.js'
import {lineup} from '../src/motor.js'
import {resetTraffic} from '../src/traffic.js'

test('Touring cars, crossovers and light vans keep the collision footprint and appear in both streams',()=>{
  // The three local vehicles are drawn either as the sports chassis they
  // borrow their footprint from, or as their own Viaggio body one file later.
  const count={}
  const bump=v=>{count[v]=(count[v]??0)+1}
  for(let d=0;d<23100;d+=43){
    const a={},b={}
    resetTraffic(a,d);resetTraffic(b,d)
    assert.deepEqual(a.traffic,b.traffic)
    for(const t of a.traffic){
      assert.equal(t.variant>=trafficOffset?t.variant-trafficOffset:t.variant,t.id)
      assert.equal(fleetKey(t),variantAt(t.id,t.d,t.sign))
      assert(t.tint>=0&&t.tint<=7)
      bump(t.variant)
    }
  }
  for(let i=0;i<3;i++){
    const sports=count[i]??0,local=count[i+trafficOffset]??0
    assert(sports>90&&local>90,[i,sports,local].join(' '))
    const ratio=local/(sports+local)
    assert(ratio>.61&&ratio<.79)
    assert.equal(fleetKey({id:i}),i)
    for(let n=0;n<8;n++)assert.equal(localTint(i,i,n),n)
  }
})
test('Traffic caching is indexed by the body shell and independent of the physics class',async()=>{
  const models=await fetchFleet((id,lite)=>({id,lite}),lineup.length)
  const ids=[]
  for(let i=0;i<lineup.length;i++)ids.push(i)
  for(let i=0;i<3;i++)ids.push(trafficOffset+i)
  assert.equal(models.length,trafficOffset+3)
  assert.deepEqual(models.map((v,i)=>v?i:null).filter(v=>v!==null),ids)
  assert(ids.every(id=>models[id].id===id&&models[id].lite))
  const a={id:0,variant:trafficOffset},b={id:0,variant:0}
  assert.notEqual(models[fleetKey(a)],models[fleetKey(b)])
})
