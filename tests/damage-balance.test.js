import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive,TICK} from '../src/drive.js'
import {roadWidth,barrierContact,vehicleContact} from '../src/contact.js'

const {abs,max}=Math
function fixture({car=0,start=98,traffic=false,assist='sport',wetness=0,mode='drive'}={}){
  const events=[]
  const s=new Drive((kind,data)=>events.push({kind,data}))
  s.trafficEnabled=traffic
  s.assist=assist
  s.wetness=wetness
  s.select(car)
  s.reset(start,mode)
  return {s,events,get:kind=>events.filter(e=>e.kind===kind).map(e=>e.data),
    count:kind=>events.filter(e=>e.kind===kind).length}
}
function advance(s,seconds,inputs){
  for(let i=0;i<Math.round(seconds/TICK);i++)s.tick(inputs)
}
function setSpeed(s,u){
  s.vel=u
  s.rpm=max(955,s.setRatio(true))
}
// A driver who brushes the barrier and steers back into the lane.
function glance(s,lateral){
  setSpeed(s,25)
  s.l=roadWidth(s.d,1)-s.car.edge+.04
  s.sideVel=lateral
  s.yaw=.02
  barrierContact(s)
}

test('A glance along the barrier is cosmetic: no burst, no lost pressure and no damage later',()=>{
  for(const lateral of [1.2,2.2,3.4])for(const car of [0,1,2]){
    const {s,count}=fixture({car})
    glance(s,lateral)
    for(let i=0;i<120*10;i++)s.tick({throttle:.4,turn:s.l>1.6?-.12:s.l<1.2?.06:0})
    assert.equal(s.ride.burstMask,0,'a glance burst a tyre')
    assert.ok(s.tyreDamage.every(d=>d<.12),'abrasion '+s.tyreDamage.join(' '))
    assert.ok(s.ride.wheels.every(w=>w.pressure>.99),'pressure '+s.ride.wheels.map(w=>w.pressure).join(' '))
    assert.equal(s.engineDamage,0)
    assert.equal(s.bodyWear,0)
    assert.ok(count('impact')<=3,'the same rub reported '+count('impact')+' crashes')
  }
})

test('The guardrail releases the car instead of pinning it against the steel',()=>{
  for(const turn of [-.06,-.15,-.3]){
    const {s}=fixture()
    glance(s,2.2)
    let free=-1
    for(let i=0;i<120*4;i++){
      s.tick({throttle:.4,turn:s.l>1.9?turn:0})
      if(s.scrape<.1&&free<0&&i>4)free=(i+1)/120
    }
    assert.ok(free>=0&&free<1.2,'still held on the rail after '+free+' s')
    assert.ok(s.l<3.4,'the car never left the barrier')
    assert.ok(s.ride.wheels.every(w=>!w.burst))
  }
})

test('Holding the car against the barrier still destroys that side, so wall riding is not free',()=>{
  const {s}=fixture()
  setSpeed(s,30)
  let burstAt=-1
  for(let i=0;i<120*14;i++){
    s.tick({throttle:.5,turn:.42})
    if(s.ride.burstMask&&burstAt<0)burstAt=(i+1)/120
  }
  assert.ok(s.ride.burstMask&10,'the grounded side never failed')
  assert.ok(burstAt>3&&burstAt<14,'burst after '+burstAt+' s')
  assert.ok(s.tyreDamage[1]>.9)
  assert.ok(s.ride.wheels[1].pressure===0)
})

test('Light mechanical damage clears itself when the car is driven calmly, body damage does not',()=>{
  const {s}=fixture()
  setSpeed(s,22)
  s.impact(7,1)
  assert.ok(s.engineDamage>0&&s.bodyWear>0)
  const wear=s.bodyWear
  advance(s,26,{throttle:.35})
  assert.equal(s.engineDamage,0)
  assert.ok(s.tyreDamage.every(d=>d===0))
  assert.ok(s.ride.wheels.every(w=>w.pressure===1))
  assert.ok(abs(s.bodyWear-wear)<1e-9,'dents must stay until they are repaired')
})

test('Everyday contact is cosmetic, a real collision is not',()=>{
  // A gentle bump into slower traffic.
  {
    const {s}=fixture({traffic:true})
    const t=s.traffic[0]
    Object.assign(s,{vel:18,l:.67,started:true})
    Object.assign(t,{speed:12,l:.67,sign:1,d:s.d+4.3,id:0,rot:0})
    vehicleContact(s,t)
    assert.equal(s.engineDamage,0)
    assert.deepEqual(s.tyreDamage,[0,0,0,0])
    assert.ok(s.bodyWear<.05)
  }
  // A heavy rear-end collision.
  {
    const {s}=fixture({traffic:true})
    const t=s.traffic[0]
    Object.assign(s,{vel:31,l:.67,started:true})
    Object.assign(t,{speed:12,l:.67,sign:1,d:s.d+4.3,id:0,rot:0})
    vehicleContact(s,t)
    assert.ok(s.engineDamage>.05&&s.bodyWear>.2)
  }
  // A direct wheel-arch hit and a critical impact keep their consequences.
  {
    const {s}=fixture()
    setSpeed(s,26)
    s.impact(15,1)
    assert.ok(s.wrecked&&s.bodyWear>.4)
    const b=fixture().s
    setSpeed(b,26)
    barrierContact(Object.assign(b,{l:roadWidth(98,1)-b.car.edge+.04,sideVel:13,yaw:.13}))
    assert.ok(b.tyreDamage[1]>.2,'a hard side strike must injure that tyre')
  }
})

test('Repair is complete in a free drive, mechanical and visible damage stays in an event',()=>{
  for(const [mode,penalty] of [['drive',0],['trial',5],['race',0]]){
    const {s,get}=fixture({mode:mode==='drive'?'drive':mode==='trial'?'trial':'race'})
    s.started=true
    setSpeed(s,24)
    s.impact(8,1)
    const wear=s.bodyWear
    assert.ok(wear>.15&&s.engineDamage>0)
    s.recover()
    const [event]=get('recover')
    assert.equal(event.penalty,penalty,mode+' penalty')
    assert.equal(event.full,mode==='drive',mode+' repair scope')
    assert.equal(s.engineDamage,0,mode+' engine')
    assert.deepEqual(s.tyreDamage,[0,0,0,0],mode+' tyres')
    assert.equal(s.wrecked,false)
    if(mode==='drive')assert.equal(s.bodyWear,0)
    else assert.ok(s.bodyWear>0,'body damage was repaired in an event')
  }
})

test('A wreck in an event is recovered for free but the bodywork stays damaged',()=>{
  for(const mode of ['trial','race']){
    const {s,get}=fixture({mode})
    s.started=true
    setSpeed(s,26)
    s.impact(16,1)
    assert.ok(s.wrecked)
    s.recover()
    const [event]=get('recover')
    // The wreck itself is already charged by the critical hit, so being put
    // back on the road adds nothing.
    assert.equal(event.penalty,0,mode+' wreck recovery')
    assert.equal(s.penalty,mode==='trial'?8:0)
    assert.ok(s.bodyWear>0&&s.bodyWear<=.42)
    assert.ok(!s.wrecked&&s.engineDamage===0)
    assert.equal(event.full,false)
  }
})
