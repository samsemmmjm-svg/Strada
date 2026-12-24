import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive,TICK} from '../src/drive.js'
import {lineup} from '../src/motor.js'
import {setup} from '../src/chassis.js'
import {brakeSets} from '../src/thermals.js'
import {raceNumbers} from '../src/livery.js'
import {cabins} from '../src/glazing.js'
import {vehicleData} from '../src/motor.js'

const idle={turn:0,throttle:0,brake:0,hand:0,look:0,back:0}
const SECONDS=30

// Run the real simulation with the cruise pilot driving. No renderer, no
// browser, so this costs milliseconds and can be asked on every commit.
function run(car,{wetness=0,distance=120,seconds=SECONDS}={}){
  const s=new Drive()
  s.wetness=wetness
  s.select(car)
  s.reset(distance)
  s.autopilot=true
  for(let i=0;i<Math.round(seconds/TICK);i++)s.tick(idle,TICK)
  return s
}

test('Every chassis in the lineup is complete in every per-car table',()=>{
  const count=lineup.length
  assert.equal(count,7)
  for(const [name,table] of Object.entries({setup,brakeSets,raceNumbers,cabins})){
    assert.ok(table.length>=count,name+' holds '+table.length+' of '+count)
    for(let i=0;i<count;i++)assert.ok(table[i]!==undefined&&table[i]!==null,name+' is missing chassis '+i)
  }
  // The wheel profile and the mirror casings are private to their modules.
  // They are checked where they are used, in rolling.test.js and flex.test.js.
  assert.equal(typeof vehicleData,'function')
})

test('Every chassis starts from rest and drives under its own power',()=>{
  // The three later cars could not move at all: a table they needed had
  // never been extended past the first four, and the first frame of the
  // powertrain threw. A car that cannot leave the start is the whole game.
  for(let car=0;car<lineup.length;car++){
    const s=run(car)
    assert.ok(s.started,lineup[car].name+' never started')
    assert.ok(s.kmh>60,lineup[car].name+' only reached '+s.kmh.toFixed(1)+' km/h in '+SECONDS+' s')
    assert.ok(s.d>300,lineup[car].name+' only covered '+s.d.toFixed(0)+' m')
    assert.equal(s.finished,false,lineup[car].name+' should still be running')
  }
})

test('No chassis produces a single broken number on a dry or a wet road',()=>{
  for(const wetness of [0,.35,.8]){
    for(let car=0;car<lineup.length;car++){
      const s=run(car,{wetness})
      const where=lineup[car].name+' at wetness '+wetness
      for(const key of ['vel','sideVel','rot','rpm','d','l','yaw','ax','ay','normalG','throttle','brake']){
        assert.ok(Number.isFinite(s[key]),where+': '+key+' is '+s[key])
      }
      assert.ok(s.ride,where+': no ride state')
      for(const w of s.ride.wheels){
        for(const key of ['grip','load','skim','drag','fx','fy']){
          assert.ok(Number.isFinite(w[key]),where+': wheel '+key+' is '+w[key])
        }
        assert.ok(w.grip>0&&w.grip<=1.4,where+': grip out of range at '+w.grip)
      }
    }
  }
})

test('Standing water costs grip on every chassis, and never breaks it',()=>{
  // skimStart was four entries long, so on a wet road the three later cars
  // solved their grip from undefined and produced NaN instead of a number.
  for(let car=0;car<lineup.length;car++){
    const dry=run(car,{wetness:0})
    const wet=run(car,{wetness:1})
    const name=lineup[car].name
    assert.ok(wet.ride.wheels[0].skim>=0,name+': skim must not go negative')
    assert.ok(wet.ride.wheels[0].grip<=dry.ride.wheels[0].grip+1e-9,
      name+': a soaked road must not give more grip than a dry one')
    assert.ok(wet.kmh>40,name+': a soaked road stopped '+name+' entirely')
  }
})

test('Each chassis has its own brake pack, sized by its own disc',()=>{
  for(let car=0;car<lineup.length;car++){
    const pack=brakeSets[car],cfg=setup[car]
    assert.ok(pack,lineup[car].name+' has no brake pack')
    assert.ok(pack.front>pack.rear&&pack.rear>0,lineup[car].name+': front disc should hold more than the rear')
    assert.ok(pack.duct>.5&&pack.duct<1.6,lineup[car].name+': duct out of range')
    assert.ok(pack.soft>300&&pack.hot>pack.soft,lineup[car].name+': pad curve out of range')
    assert.ok(pack.loss>.2&&pack.loss<.8,lineup[car].name+': fade limit out of range')
    // Heat capacity and radiating area both follow the disc, so both follow
    // the square of its radius and their ratio must hold across the lineup.
    // Every chassis sits within four parts in a hundred of the same figure.
    const ratio=pack.front/pack.area
    assert.ok(ratio>51000&&ratio<59000,
      lineup[car].name+': capacity per unit area is '+Math.round(ratio)+', which no disc explains')
    assert.ok(cfg.radius>.25&&cfg.radius<.4,lineup[car].name+': wheel radius out of range')
  }
})

test('The brake discs of the whole lineup absorb and shed heat without failing',()=>{
  for(let car=0;car<lineup.length;car++){
    const s=new Drive()
    s.select(car)
    s.reset(400)
    s.autopilot=true
    for(let i=0;i<Math.round(12/TICK);i++){
      s.tick(idle,TICK)
      s.brake=.8
    }
    const name=lineup[car].name
    for(const w of s.ride.wheels){
      assert.ok(Number.isFinite(w.rotorC)&&w.rotorC>-40&&w.rotorC> -20,name+': rotor is '+w.rotorC)
      assert.ok(Number.isFinite(w.fade)&&w.fade>=0&&w.fade<=brakeSets[car].loss+1e-6,
        name+': fade is '+w.fade)
    }
  }
})

test('No per-chassis table anywhere in src is short of the seven cars',async()=>{
  // The audit walks every literal that is indexed by the car id and counts
  // its rows. It is kept as a tool so it can be run on its own, and run
  // here so a table that stops at three cars can never be committed again.
  const {execFile}=await import('node:child_process')
  const {promisify}=await import('node:util')
  const run=promisify(execFile)
  const {stdout}=await run('node',['tools/audit-lineup.mjs'],{cwd:new URL('..',import.meta.url).pathname})
  assert.match(stdout,/every per-chassis table covers all seven/)
})
