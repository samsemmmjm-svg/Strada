// Audit every per-chassis table and every code path that is keyed by the
// car id. Three separate faults reached the owner from tables that stopped
// at the first three or four cars, and every one of them was reported as a
// known test failure rather than measured. This walks all seven.
import {readFileSync,readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const ROOT=new URL('..',import.meta.url)
const src=name=>readFileSync(new URL('src/'+name,ROOT),'utf8')

// Count the top level rows of `const NAME=[ ... ]`, ignoring strings and comments.
function rows(text,name){
  const m=new RegExp('(?:export\\s+)?const\\s+'+name+'\\s*=\\s*\\[').exec(text)
  if(!m)return null
  let i=m.index+m[0].length-1,depth=0,end=-1
  for(let j=i;j<text.length;j++){
    const c=text[j]
    if(c==='['||c==='{')depth++
    else if(c===']'||c==='}'){depth--;if(!depth){end=j;break}}
  }
  if(end<0)return null
  const body=text.slice(i+1,end)
  let d=0,count=body.trim()?1:0,quote=null
  for(let j=0;j<body.length;j++){
    const c=body[j]
    if(quote){if(c==='\\'){j++;continue}if(c===quote)quote=null;continue}
    if(c==='"'||c==="'"||c==='`'){quote=c;continue}
    if(c==='/'&&body[j+1]==='/'){j=body.indexOf('\n',j);if(j<0)break;continue}
    if(c==='/'&&body[j+1]==='*'){j=body.indexOf('*/',j)+1;continue}
    if(c==='['||c==='{')d++
    else if(c===']'||c==='}')d--
    else if(c===','&&d===0)count++
  }
  if(/,\s*$/.test(body.replace(/\/\/[^\n]*$/,'').trim()))count--
  return count
}

// Tables known to be keyed by the car id. A name here is a promise that the
// lineup indexes it; the audit is what keeps that promise honest.
const CAR_TABLES=[
  ['motor.js','lineup'],['chassis.js','setup'],['ride.js','patches'],['ride.js','skimStart'],
  ['thermals.js','brakeSets'],['glazing.js','cabins'],['glazing.js','interiors'],
  ['glazing.js','cabins'],['flex.js','casings'],['rolling.js','profile'],
  ['livery.js','raceNumbers'],['damage-components.js','housings'],
  ['coach-lod.js','ranges'],['sonic-state.js','cylinders']
]

const files=readdirSync(new URL('src',ROOT)).filter(f=>f.endsWith('.js'))
const sources=Object.fromEntries(files.map(f=>[f,src(f)]))
let worst=0
const problems=[]
console.log('=== per-chassis tables ===')
const seen=new Set()
for(const [file,name] of CAR_TABLES){
  const key=file+':'+name
  if(seen.has(key)||!sources[file])continue
  seen.add(key)
  const n=rows(sources[file],name)
  if(n===null){
    // Not a finding. A table named here that does not exist under that name
    // is a fault in this list, and reporting it as a gap in the game would
    // be the same false alarm the audit exists to prevent.
    console.log('  --  '+file.padEnd(23)+name.padEnd(14)+'no literal of this name; check the list below')
    continue}
  const bad=n<7
  if(bad){problems.push(file+':'+name+' holds '+n+' of 7');worst++}
  console.log('  '+(bad?'BAD ':'ok  ')+file.padEnd(23)+name.padEnd(14)+String(n).padStart(2)+' of 7')
}
// Deliberately absent from the list, because none of them is keyed by the
// player's car id and counting them against seven would be a false alarm:
//   crash-bodies.js cabins  - the three traffic bodies: estate, crossover, van
//   crash-bodies.js hulls   - ten, built by Array.from, seven player plus three traffic
//   contact.js hulls        - built by mapping setup, so it cannot fall behind it
//   scatter.js crown        - woodland, not cars
//   sonic-power.js models   - engine recordings, not cars
// drives.test.js runs all seven chassis through the real simulation and
// catches any of these that does throw.
console.log('\n=== every literal indexed by carId anywhere in src ===')
const indexed=new Set()
for(const [file,text] of Object.entries(sources)){
  for(const m of text.matchAll(/([A-Za-z_$][\w$]*)\s*\[\s*(?:s\.)?(?:carId|car\.id|variant)\s*\]/g))indexed.add(m[1])
}
for(const name of [...indexed].sort()){
  const home=files.find(f=>new RegExp('(?:export\\s+)?const\\s+'+name+'\\s*=\\s*\\[').test(sources[f]))
  if(!home)continue
  const n=rows(sources[home],name)
  if(n===null)continue
  const bad=n<7
  if(bad&&!problems.some(p=>p.includes(':'+name+' '))){problems.push(home+':'+name+' holds '+n+' of 7');worst++}
  console.log('  '+(bad?'BAD ':'ok  ')+home.padEnd(23)+name.padEnd(14)+String(n).padStart(2)+' of 7')
}
console.log('\nVERDICT: '+(worst?worst+' table(s) short of the seven chassis':'every per-chassis table covers all seven'))
for(const p of problems)console.log('  - '+p)
process.exit(worst?1:0)
