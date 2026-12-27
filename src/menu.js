import {groups,preferenceRows,touchLabels,adjustVolume,lockReason,adjust as adjustRow} from './settings.js'
import {qualityNames} from './fidelity.js'
import {difficultyNames} from './race.js'
import {raceTable,raceResult} from './classification.js'
import {icon,brand} from './icons.js'
import {apertures,focusLabels,cabinFocus} from './lens.js'
import {interiorFirst,limitView,photoCount,photoLabels,photoView} from './photo-views.js'
import {OrbitGesture} from './orbit.js'
import {lookouts} from './lookouts.js'
import {sections,LENGTH,STAGE,bridges,tunnels,altitude,clamp,timeStr,finishName,ROUTE_ID,routeNo,routeTitle,routePlace,routeVert,routeLead,routeFinishWord} from './route.js'
import {lineup,colours} from './motor.js'
import {designOptions,designFor,raceNumbers} from './livery.js'
import {weatherNames} from './climate.js'
import {tracks} from './audio.js'
const $=id=>document.getElementById(id)
const row=(id,label,pic,right='')=>'<button class="row" data-action="'+id+'">'+(pic?.startsWith('#')?'<span class="ordinal">'+pic.slice(1)+'</span>':pic?icon(pic):'')+'<span>'+label+'</span>'+(right?'<span class="end">'+right+'</span>':'')+'</button>'
const say=v=>String(v).replace(/'/g,'&#39;')
const adjust=(id,label,right,pic)=>row(id,label,pic,icon('left',14)+right+icon('arrow',14))
const hints=(...list)=>'<div class="hints">'+list.map(([id,label,key])=>'<button data-action="'+id+'"><kbd>'+key+'</kbd>'+label+'</button>').join('')+'</div>'
const stats=list=>'<div class="dataRows">'+list.map(([label,val])=>'<div><span>'+label+'</span><b>'+val+'</b></div>').join('')+'</div>'
const labels={
  ...touchLabels,
  layout:['Full','Minimal'],difficulty:difficultyNames,
  quality:qualityNames,frameLimit:['60 FPS','30 FPS','Display'],
  sky:['Journey','Afternoon','Sunset'],weather:weatherNames,
  camera:['Chase','Wide','Hood','Bumper','Cockpit'],
  track:tracks,assist:['Tour','Sport'],gearbox:['Automatic','Paddles'],rival:['Auto','Pace car','Off']
}
function drawRoute(s,imperial,bookmark){
  const c=$('routeMap').getContext('2d')
  const W=932,H=224
  c.clearRect(0,0,W,H)
  const points=[]
  for(let i=0;i<=480;i++){
    const d=i*50
    points.push([23+i/480*(W-46),156-.343*altitude(d)])
  }
  c.save()
  c.lineWidth=1.5
  c.strokeStyle='#ffffff21'
  for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(0,40*i+26);c.lineTo(W,40*i+26);c.stroke()
  }
  c.beginPath()
  c.moveTo(23,182)
  points.forEach(([x,y])=>c.lineTo(x,y))
  c.lineTo(W-23,182);c.closePath()
  const g=c.createLinearGradient(0,31,0,H)
  g.addColorStop(0,'#ffb51256');g.addColorStop(1,'#ffb51202');c.fillStyle=g;c.fill()
  // Bars beneath the longitudinal elevation profile share the portal
  // and abutment stations of the actual road meshes.
  for(const [list,tint] of [[bridges,'#84d5eaad'],[tunnels,'#dadfda7a']]){
    c.fillStyle=tint
    for(const [a,b] of list)c.fillRect(23+a*(W-46)/LENGTH,171,(b-a)*(W-46)/LENGTH,6)
  }
  c.lineJoin='round'
  c.lineWidth=5.1
  const p=Math.round(480*s.d/LENGTH)
  for(const [color,arr] of [['#fff9',points],['#ffb512',points.slice(0,p+1)]]){
    c.strokeStyle=color;c.beginPath();arr.forEach(([x,y])=>c.lineTo(x,y));c.stroke()
  }
  for(let j=0;j<=6;j++){
    const [x,y]=points[j*80]
    c.fillStyle=j*80<=p?'#ffb512':'#eee';c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill()
    c.font='21px Bahnschrift,Arial';c.textAlign='center';c.fillText(imperial?(4*j*.621371).toFixed(j===0?0:1):String(4*j),x,214)
  }
  if(bookmark){
    const [x,y]=points[Math.round(480*bookmark/LENGTH)]
    c.strokeStyle='#81f3e7';c.lineWidth=4
    c.beginPath();c.moveTo(x,y-12);c.lineTo(x+12,y);c.lineTo(x,y+12);c.lineTo(x-12,y);c.closePath();c.stroke()
  }
  const [x,y]=points[p]
  c.strokeStyle='#ffd854';c.lineWidth=4;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.stroke()
  c.fillStyle='#ffb512';c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill()
  c.restore()
}
export class Menu {
  constructor(app){
    this.app=app
    this.root=$('overlay')
    this.index=0;this.page='';this.history=[];this.group=0
    this.root.addEventListener('input',e=>adjustVolume(this,e.target,false))
    this.root.addEventListener('change',e=>adjustVolume(this,e.target,true))
    this.root.addEventListener('keydown',e=>{
      // The global bindings ignore inputs so arrow keys operate the slider.
      if(e.target.type==='range'&&e.key==='Escape'){
        e.preventDefault()
        e.stopPropagation()
        this.act('back')
      }
    })
    this.root.addEventListener('focusin',e=>{
      const row=e.target.closest('.row')
      if(row&&this.items?.includes(row))this.highlight(this.items.indexOf(row),false)
    })
    this.root.addEventListener('pointerover',e=>{
      const b=e.target.closest('.row')
      if(b&&e.pointerType!=='touch'&&this.items.includes(b))this.highlight(this.items.indexOf(b),false,false)
    })
    this.root.addEventListener('click',e=>{
      const button=e.target.closest('button[data-action]')
      if(button&&!button.disabled&&button.getAttribute('aria-disabled')!=='true'){
        const {action}=button.dataset
        const end=button.querySelector('.end')
        let less=end?.firstElementChild?.contains(e.target)
        if(action.startsWith('set-')&&end?.classList.contains('options')){const box=end.getBoundingClientRect();less=e.clientX<box.left+box.width*.5}
        if(this.items?.includes(button))this.index=this.items.indexOf(button)
        this.act(action,less?-1:1)
        button.blur()
      }
    })
    this.gesture=new OrbitGesture()
    const canDrag=()=>['photo','garage','workshop'].includes(this.page)&&!this.app.saving
    this.root.addEventListener('pointerdown',e=>{
      if(!canDrag()||e.target.closest('button,.panel,.hints'))return
      if(!this.gesture.start(e.pointerId,e.clientX,e.clientY))return
      this.root.setPointerCapture(e.pointerId)
      this.root.classList.add('dragging')
    })
    this.root.addEventListener('pointermove',e=>{
      if(canDrag()&&this.gesture.move(this.orbit,e.pointerId,e.clientX,e.clientY))this.app.invalidate()
    })
    const release=e=>{
      if(this.gesture.end(e.pointerId))this.root.classList.remove('dragging')
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.root.addEventListener(ev,release)
    this.root.addEventListener('wheel',e=>{
      if(!canDrag()||e.target.closest('.panel,.hints'))return
      e.preventDefault()
      this.zoom(e.deltaY*.034)
    },{passive:false})
  }
  zoom(step){
    if(this.app.saving)return
    this.orbit.fov=clamp(this.orbit.fov+step,18,72)
    this.app.invalidate()
  }
  // Pages that only exist in a certain state of the drive. Asking for one
  // anywhere else used to throw from build() and freeze the menu half drawn.
  allowed(page){
    const s=this.app.state
    if(page==='standings'||page==='endRace')return !!s.competing&&!!s.race
    if(page==='finish')return !!s.finished
    return true
  }
  show(page,select=0){
    this.app.clearInput()
    this.app.audio.paused(true)
    this.gesture.clear()
    if(!this.allowed(page)){this.close();return false}
    this.page=page
    this.index=select
    this.root.hidden=false
    $('hud').hidden=true
    const narrow=['pause','photo'].includes(page)
    this.root.className=page+(narrow?'':' wide')
    if(page==='photo'){
      this.photoIndex=this.app.prefs.camera===4?interiorFirst:0
      this.orbit=photoView(this.photoIndex,this.app.state.carId)
    }else if(page==='home'){
      const portrait=matchMedia('(max-width:640px)').matches
      this.orbit={azimuth:3.9,pitch:.205,radius:portrait?10:8.2,height:portrait?.9:.66,fov:portrait?40:37,shift:.06,garage:!portrait,home:true}
    }else if(page==='garage'||page==='workshop'){
      if(!this.orbit?.garage||this.orbit?.home)this.orbit={azimuth:.759,pitch:.205,radius:7.78,height:.66,fov:37,shift:.193,garage:true,indoor:true};else this.orbit.indoor=true
    }else if(page==='finish'){
      this.orbit={azimuth:-.412,pitch:.176,radius:5.72,height:1.04,fov:46,shift:.186,finish:true}
    }else this.orbit={azimuth:.137,pitch:.246,radius:5.89,height:.966,fov:43,shift:.194}
    this.build()
    this.app.invalidate()
  }
  go(page,select=0){
    this.history.push([this.page,this.index])
    this.show(page,select)
  }
  back(){
    if(!this.page)return
    if(this.page==='lobby')this.app.duo.closeWaiting()
    if(this.page==='duoFinish'){this.app.duo.disconnect();return}
    if(this.history.length){
      const [p,i]=this.history.pop()
      this.show(p,i)
    }else if(this.page==='finish')this.app.restart()
    else this.close()
  }
  close(){
    this.page=''
    this.history=[]
    this.root.hidden=true
    this.root.replaceChildren()
    this.app.clearInput()
    this.app.audio.paused(false)
    $('hud').hidden=this.app.hideHud&&!this.app.hud.isTouch.matches
    this.app.invalidate()
  }
  build(){
    const {state:s,prefs:p}=this.app
    const event=s.racing||s.competing
    const labelsMap={home:'Strada',lobby:'Private drive',duoFinish:'Punta Stella',exitPair:'End drive?',pause:'Pause',race:'Road race',standings:'Standings',endRace:'Leave race',settings:'Settings',garage:'Garage',workshop:'Design',controls:'Controls',route:'The route',lookouts:'Scenic starts',viewpoint:'Travel',trial:'Time trial',finish:'Finish',splits:'Sector times',restart:'Restart',endTrial:'Leave trial',travel:'Travel',bookmark:'Continue'}
    const km=km=>(km*(p.imperial?.621371:1)).toFixed(1)+(p.imperial?' mi':' km')
    const car=lineup[s.carId]
    const mark=this.app.journey.option(s)
    const bookmark=mark?row('bookmark','Saved drive','pin',km(mark/1000)):''
    const times=s.sectorTimes.length?row('splits','Sector times','flag'):''
    const normalHints=hints(['resume','Drive','W'],['select','Select','Enter'],['back','Back','Esc'])
    const backHint=hints(['select','Select','Enter'],['back','Back','Esc'])
    const coarse=matchMedia('(pointer:coarse)').matches
    // The footer line for an adjust row. Touch never sees keyboard hints,
    // so the row itself has to say what a tap does.
    this.hint=name=>name==='change'?(coarse?'Tap to change':''):''
    let body='',footer=normalHints
    if(this.page==='pause'){
      const touch=matchMedia('(pointer:coarse)').matches
      const challenge=s.competing?row('standings','Standings','chequers',s.race.place+' / '+s.race.total)+row('endRace','Leave race','road'):
        (s.racing?'':row('race','Road race','chequers'))+row('trial',s.racing?'Leave time trial':'Time trial','timer')
      body='<nav>'+row('resume','Resume','resume')+(event&&s.started?'':row('garage','Change car','car'))+
        (!event&&!s.pair&&this.app.duo.online?row('lobby','Private drive','duo'):'')+bookmark+(s.pair?'':row('route','Route map','pin')+challenge+times)+
        row('photo','Photo mode','photo')+row('settings','Settings','tune')+row('controls','Controls','controls')+row('restart','Restart','restart')+'</nav>'
      if(s.pair){
        const t=s.pair.peer
        body='<nav>'+row('resume','Resume','resume')+
          (t.active?row('duo-regroup','Regroup','duo'): '')+row('route','Route map','pin')+(s.sectorTimes.length?row('splits','Sector times','flag'):'')+
          row('photo','Photo mode','photo')+row('settings','Settings','tune')+row('controls','Controls','controls')+
          row('exitPair','End private drive','close')+'</nav>'
      }
      footer=hints(['select','Select','Enter'],['resume','Resume','Esc'])
      if(touch){
        // On a phone these are the last two rows of the list. As floating
        // buttons in the corner they used to sit on top of the list.
        const cost=s.racing&&s.started&&!s.wrecked?'Repair (+5 s)':'Repair'
        body=body.replace('</nav>',row('repairDrive',cost,'restart')+'</nav>')
        footer=hints(['resume','Resume','Esc'])
      }
    }
    if(this.page==='lobby'){
      body=this.app.duo.markup(adjust)
      footer=this.app.duo.waiting?(!this.app.duo.busy?'':hints(['back','Cancel','Esc'])):hints(['back','Back','Esc'])
    }
    if(this.page==='duoFinish'||this.page==='exitPair'){
      const done=this.page==='duoFinish'
      body='<div class="stack"><p class="driveNote">'+(done?'You reached the lighthouse. Stay connected while the other car finishes, or end the drive for both cars.':'Both drivers will return to solo mode.')+'</p>'+
        (done?'':row('resume','Keep driving','resume'))+row('duo-leave','End for both','close')+'</div>'
      footer=done?'':backHint
    }
    if(this.page==='controls'){
      const keys=[['Accelerate',['W','↑']],['Brake / Reverse',['S','↓']],['Steer',['A','D','←','→']],['Handbrake',['Space']],['Paddles down / up',['Z','X']],['Recover & repair',['R']],['Camera',['C']],['Look left / right',['Q','E']],['Look back',['B']],['Photo mode',['P']],['Toggle HUD',['H']],['Sound / Next song',['M','N']],['Fullscreen',['F']],['Pause',['Esc']]]
      body='<div class="stack">'+stats(keys.map(([name,keys])=>[name,keys.map(v=>'<kbd>'+v+'</kbd>').join('')]))+'<div class="detail">Controller · Left stick to steer. Triggers for throttle and brake. Right stick to look around or pull it down to look back. LB and RB shift in Paddles mode. A for the handbrake, Y for camera, X for recovery and Menu to pause. In Photo mode, press C to cycle through three exterior views and four cabin views. Use F and G or LB and RB for aperture and focus.</div></div>'
      if(matchMedia('(pointer:coarse)').matches){
        const sliding=p.steering===0
        body='<div class="stack touchGuide">'+
          [['steer','Steer',sliding?'Slide the wheel left or right. Release to centre it.':'Hold either direction. Slide between the two buttons to turn.'],
          ['brake','Pedals','Press the tall pedal for power or the wide one to brake. Hold the brake at a stop to reverse. Slide down to ease off.'],
          ['rear','Cameras','Tap the viewfinder to switch views. Hold the mirror to look behind you.'],
          ['tune','Customise','Open Settings and select Touch to move the pedals or change steering and control size.'],
          ['restart','Repair','Tap a damage warning to repair your car. You can also choose Repair from Pause.']].map(([pic,title,desc])=>
            '<div>'+icon(pic)+'<div><b>'+title+'</b><p>'+desc+'</p></div></div>').join('')+'</div>'
      }
      footer=hints(['back','Back','Esc'])
    }
    if(this.page==='settings'){
      body=preferenceRows(this.app,labels,this.group)
      footer=hints(['nextTab','Category','Q / E'],['decrease','Less','←'],['increase','More','→'],['back','Back','Esc'])
    }
    if(this.page==='garage'){
      const paint=colours[p.paints[s.carId]]?p.paints[s.carId]:lineup[s.carId].tint
      body='<div class="stack"><div class="kicker">Verona &nbsp; / &nbsp; '+car.year+'</div><div class="subhead">'+car.name+'</div><div class="detail">'+car.type+'</div>'+
       stats([['Power',car.power+' hp'],['Curb weight',car.weight.toLocaleString('en-US')+' kg'],['Top speed',Math.round(car.speed*(p.imperial?.621371:1))+(p.imperial?' mph':' km/h')]])+
       '<div class="kicker">'+colours[paint][0]+'</div><div class="swatches">'+colours.map(([label,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+label+'" title="'+label+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'">'+(i===paint?icon('check',14):'')+'</button>').join('')+'</div>'+
       lineup.map((v,i)=>row('car-'+i,v.name,'#0'+(i+1),s.carId===i?icon('check'):'')).join('')+
       row('workshop','Customise','tune',icon('arrow',15))+'<div class="listFoot"></div></div>'
      footer=hints(['decrease','Paint','←'],['increase','Paint','→'],['front','Rotate','C'],['back','Done','Esc'])
    }
    if(this.page==='workshop'){
      const paint=colours[p.paints[s.carId]]?p.paints[s.carId]:lineup[s.carId].tint
      const order=p.designs[s.carId]
      body='<div class="stack"><div class="kicker">Verona &nbsp; / &nbsp; '+car.name+'</div><div class="subhead">'+colours[paint][0]+(order[0]===2?' &nbsp; Nº '+raceNumbers[s.carId]:'')+'</div>'+
        '<div class="swatches">'+colours.map(([label,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+label+'" title="'+label+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'">'+(i===paint?icon('check',14):'')+'</button>').join('')+'</div>'+
        adjustRow('repaint','Colour',colours[paint][0],this.hint('change'))+
        designOptions.map((choices,i)=>adjustRow('order-'+i,['Livery','Finish','Wheels'][i],choices[order[i]],this.hint('change'))).join('')+
        row('factory','Restore original','restart')+row('back','Back','left')+'<div class="listFoot"></div></div>'
      footer=hints(['decrease','Prev','←'],['increase','Next','→'],['front','Rotate','C'],['back','Done','Esc'])
    }
    if(this.page==='route'){
      const routeSwitch='<div class="routeSwitch"><button type="button" class="routeCard'+(ROUTE_ID==='sera'?' on':'')+'" data-action="route-sera"><span class="rcNo">01</span><span class="rcBody"><b>Passo Sera</b><i>Italia \u00b7 lakeside and coast</i></span></button><button type="button" class="routeCard'+(ROUTE_ID==='neve'?' on':'')+'" data-action="route-neve"><span class="rcNo">02</span><span class="rcBody"><b>Passo Cristallo</b><i>Alpi \u00b7 snow pass</i></span></button></div>'
      body='<div class="stack"><div class="kicker">'+routeTitle+' &nbsp; / &nbsp; '+km(LENGTH/1000)+'</div>'+(event?'':routeSwitch)+'<canvas id="routeMap" width="932" height="224"></canvas>'+bookmark+
       (event?'':row('lookouts','Scenic starts','view',icon('arrow',15)))+
       sections.map((v,i)=>row('sector-'+i,v.name,'#0'+(i+1),km(i*4))).join('')+
       '<p class="detail">'+(event?'Finish or leave the event to start from a different section.':'Choose a section to start a new drive there.')+'</p></div>'
      footer=backHint
    }
    if(this.page==='lookouts'){
      body='<div class="stack"><div class="kicker">'+routeTitle+' &nbsp; / &nbsp; '+km(LENGTH/1000)+'</div>'+
        lookouts.map(({d,name},i)=>row('site-'+i,name,'#'+String(i+1).padStart(2,'0'),km(d/1000))).join('')+'</div>'
      footer=backHint
    }
    if(this.page==='viewpoint'){
      const site=lookouts[this.site]
      body='<div class="stack"><div class="kicker">'+site.section+' &nbsp; / &nbsp; '+km(site.d/1000)+'</div><div class="subhead">'+site.name+'</div>'+
        '<div class="detail">'+site.description+'</div><br>'+row('siteNow','Start drive','resume')+row('back','Back','left')+'</div>'
      footer=backHint
    }
    if(this.page==='race'){
      body='<div class="stack"><div class="kicker">'+routeTitle+' &nbsp; / &nbsp; '+km(LENGTH/1000)+'</div><div class="subhead">Six cars to '+finishName+'</div>'+
        '<div class="detail">Start on throttle. The first car across the line wins. Watch for wet braking zones and slower cars in the tunnels.</div>'+
        raceTable(s,p)+row('raceNow','Start race','chequers')+adjustRow('set-difficulty','Difficulty',difficultyNames[p.difficulty],this.hint('change'))+row('back','Back','left')+'</div>'
      footer=backHint
    }
    if(this.page==='standings'&&s.race){
      body='<div class="stack"><div class="kicker">'+(difficultyNames[s.race.difficulty]||'Road race')+' &nbsp; / &nbsp; '+km(24)+'</div><div class="subhead">'+(s.finished?raceResult(s):timeStr(s.timing||0))+'</div>'+
        raceTable(s,p)+row('back','Back','left')+'</div>'
      footer=backHint
    }
    if(['restart','trial','endTrial','endRace','travel','bookmark'].includes(this.page)){
      const message={
        restart:['Back to the start','This will restart the entire route.','Restart','restartNow'],
        trial:['One road. Six sectors.','Drive all '+km(24)+' to '+finishName+' against the clock. Traffic and cruise are off. Impacts add time, and a repair costs 5 s and leaves the bodywork damaged. The clock starts on throttle.','Start time trial','trialNow'],
        endRace:['Switch to free drive','End this race and continue from here in a repaired car.','Leave race','endRaceNow'],
        endTrial:['Switch to free drive','End this attempt and continue driving from here.','Leave time trial','endTrialNow'],
        bookmark:[sections[clamp(Math.floor(mark/STAGE),0,sections.length-1)].name,'Pick up at '+km(mark/1000)+' in the '+car.name+'. You’ll start parked with a repaired car.','Continue drive','bookmarkNow'],
        travel:[sections[this.choice||0].name,'Start a new drive here with your current car and paint.','Start drive','travelNow']
      }[this.page]
      const line=this.app.trial.target(p.rival)
      const rival=line===this.app.trial.best&&line?'Best ghost':line?(p.rival===0?'Auto':'Pace car'):'Off'
      body='<div class="stack"><div class="subhead">'+message[0]+'</div><div class="detail">'+message[1]+'</div>'+
        (this.page==='trial'?stats([['Personal best',p.best?timeStr(p.best):'—']]):'<br>')+
        row(message[3],message[2],'resume')+(this.page==='trial'?adjustRow('set-rival','Rival',rival+(line?' · '+timeStr(line.duration):''),this.hint('change')):'')+row('back','Back','left')+'</div>'
      footer=backHint
    }
    if(this.page==='splits'){
      body='<div class="stack"><div class="kicker">'+(s.competing?'Road race':s.racing?'Time trial':'Free drive')+' &nbsp; / &nbsp; '+car.name+'</div>'+
        this.app.sectors.table(s,this.app.trial,p)+row('back','Back','left')+'</div>'
      footer=backHint
    }
    if(this.page==='finish'&&s.competing&&s.race){
      const place=s.race.place,total=s.race.total
      const h=place===1?'Winner':place?place+(total?' of '+total:''):'Race complete'
      labelsMap.finish=h
      const gap=place>1&&Number.isFinite(s.race.leaderGapTime)?' &nbsp; <small>+'+s.race.leaderGapTime.toFixed(3)+' s</small>':''
      body='<div class="stack"><div class="kicker">'+(difficultyNames[s.race.difficulty]||'Road race')+' &nbsp; / &nbsp; '+finishName+' &nbsp; / &nbsp; '+km(24)+'</div>'+
        '<div class="subhead">'+timeStr(s.timing||0)+gap+'</div>'+
        raceTable(s,p)+row('restartNow','Race again','restart')+times+row('freeNow','Free drive','road')+row('photo','Photo mode','photo')+'</div>'
      footer=backHint
    }else if(this.page==='finish'){
      body='<div class="stack"><div class="kicker">'+(s.racing?(this.app.record?'New personal best':'Time trial'):'Drive complete')+'</div><div class="subhead">'+finishName+'</div>'+
        stats([['Distance',km((LENGTH-s.entry)/1000)],['Time',timeStr(s.timing)],['Peak speed',Math.round(s.peak*(p.imperial?.621371:1))+(p.imperial?' mph':' km/h')],s.racing?['Penalties','+'+s.penalty+' s']:['Overtakes',String(s.passes)]])+
        row('restartNow',s.racing?'Retry trial':'Drive again','restart')+times+(s.racing?row('freeNow','Free drive','road'):row('trialNow','Time trial','timer'))+row('photo','Photo mode','photo')+(s.racing?'':row('route','Route map','pin'))+'</div>'
      footer=coarse?'':hints(['select','Select','Enter'])
    }
    if(this.page==='photo'){
      const seated=!!this.orbit.seat
      const title=photoLabels[this.photoIndex]+(seated?' · Drag to look around':' · Drag to orbit')
      const focus=seated?cabinFocus:focusLabels
      this.root.innerHTML='<div class="tip">'+title+' &nbsp; · &nbsp; Scroll or pinch to zoom</div>'+
        '<div class="focusRing"><button data-action="aperture" aria-label="Aperture" title="Aperture (F)">'+icon('iris',18)+apertures[this.orbit.aperture]+'</button>'+
        (this.orbit.aperture?'<button data-action="focus" aria-label="Focus distance" title="Focus distance (G)">'+icon('view',17)+focus[this.orbit.focus]+'</button>':'')+'</div><div class="hints">'+
        ['front','set-sky','download','back'].map((a,i)=>'<button data-action="'+a+'">'+icon(['view','sun','save','close'][i])+' '+['Camera','Light','Save photo','Exit'][i]+'</button>').join('')+'</div>'
    }else if(this.page==='home'){
      const paintIndex=colours[p.paints[s.carId]]?p.paints[s.carId]:car.tint
      const conv=p.imperial?.621371:1
      const pct=v=>Math.max(0,Math.min(100,Math.round(v)))
      const specs={speed:pct(car.speed/Math.max(...lineup.map(v=>v.speed))*100),
        accel:pct((car.power/car.weight)/Math.max(...lineup.map(v=>v.power/v.weight))*100),
        grip:pct(car.grip/Math.max(...lineup.map(v=>v.grip))*100)}
      const bar=(label,val)=>'<div class="homeBar"><div class="homeBarLab"><span>'+label+'</span><b>'+val+'</b></div><div class="homeBarTrack"><div class="homeBarFill" style="width:'+val+'%"></div></div></div>'
      const cell=(action,pic,title,sub)=>'<button class="row homeNavBtn homeCell'+(action==='resume'?' on':'')+'" data-action="'+action+'">'+icon(pic,22)+'<span class="homeCellT">'+title+'</span><span class="homeCellS">'+sub+'</span></button>'
      const invite=this.app.duo.online?cell('lobby','duo','Invite','Private drive \u00b7 1v1'):cell('photo','photo','Photo','Photo mode')
      const dock='<nav class="homeDock">'+cell('resume','resume','Drive','Free Drive')+cell('garage','car','Garage',car.name)+cell('route','pin','Routes',lookouts.length+' scenic starts')+invite+cell('trial','timer','Time Trial','Beat your best')+cell('settings','tune','Settings','Audio \u00b7 Graphics')+'</nav>'
      const progPct=pct(s.d/LENGTH*100)
      this.root.innerHTML=
      '<header class="homeTop"><div class="homeLogo"><span class="homeWord">STRADA</span><span class="homeWordSep"></span><span class="homeWordSub">'+routeTitle.toUpperCase()+'</span></div>'+
      '<div class="homeTopR"><div class="homeCoins"><span class="homeCoinDot">\u25c9</span><b>'+(p.coins||0).toLocaleString('en-US')+'</b><span class="homeCoinLab">CR</span></div><span class="homeVDiv"></span><button class="homeIconBtn" data-action="settings" aria-label="Settings">'+icon('tune',20)+'</button></div></header>'+
      dock+
      '<div class="homeLeft"><div class="homeCrumb"><span class="homeTri"><i></i><i></i><i></i></span>ROUTE '+routeNo+' <b>/</b> '+routePlace+'</div><h1>Strada<br><em>'+routeTitle+'</em></h1>'+
      '<p class="homeDesc"><b>'+km(LENGTH/1000)+'</b> '+routeLead+' \u2014 '+sections.length+' sectors, one '+routeFinishWord+' at the finish.</p>'+
      '<div class="homeChips"><span class="homeChip"><b>'+km(LENGTH/1000)+'</b></span><span class="homeChip"><b>'+sections.length+'</b> SECTORS</span><span class="homeChip">'+(s.rain>.05?'RAIN':'CLEAR')+'</span></div>'+
      '<div class="homeBtns"><button class="row homeNavBtn homePlay" data-action="resume">'+icon('resume',17)+'<span>Drive</span><small>Free Drive</small></button>'+
      '<button class="row homeNavBtn homeRoutes" data-action="route"><span>'+lookouts.length+' Routes</span><span class="homeGo">\u203a</span></button></div>'+
      '<div class="homeProg"><div class="homeProgRow"><span>CONTINUE</span><span>'+km(s.d/1000)+' / '+km(LENGTH/1000)+'</span></div><div class="homeTrack"><div class="homeTrackFill" style="width:'+progPct+'%"></div></div></div></div>'+
      '<div class="homeVert">'+km(LENGTH/1000)+' \u00b7 '+routeVert+'</div>'+'<aside class="homeCar"><div class="homeCarLab"><span>CURRENT CAR</span><span><i>\u25cf</i> READY</span></div><h2>'+car.name+'</h2><div class="homeCarSub">'+car.type+'</div><div class="homeRule"></div>'+
      '<div class="homeSpec"><span>POWER</span><b>'+car.power+' HP</b></div>'+
      '<div class="homeSpec"><span>TOP SPEED</span><b>'+Math.round(car.speed*conv)+(p.imperial?' MPH':' KM/H')+'</b></div>'+
      '<div class="homeSpec"><span>WEIGHT</span><b>'+car.weight.toLocaleString('en-US')+' KG</b></div>'+
      bar('SPEED',specs.speed)+bar('ACCELERATION',specs.accel)+bar('GRIP',specs.grip)+
      '<div class="homeCarFoot"><span><span class="homePaintDot" style="background:'+colours[paintIndex][1]+'"></span>'+colours[paintIndex][0].toUpperCase()+'</span><button class="row homeNavBtn homeGarageLink" data-action="garage">GARAGE \u203a</button></div></aside>'+
      '<div class="homeKeys"><kbd>Enter</kbd> Select <kbd>Esc</kbd> Drive</div>'
    }else if(this.page==='garage'){
      const paintIndex=colours[p.paints[s.carId]]?p.paints[s.carId]:car.tint
      const conv=p.imperial?.621371:1
      const pct=v=>Math.max(0,Math.min(100,Math.round(v)))
      const specs={speed:pct(car.speed/Math.max(...lineup.map(v=>v.speed))*100),
        accel:pct((car.power/car.weight)/Math.max(...lineup.map(v=>v.power/v.weight))*100),
        grip:pct(car.grip/Math.max(...lineup.map(v=>v.grip))*100)}
      const bar=(label,val)=>'<div class="garMini"><div class="garMiniLab mono"><span>'+label+'</span><b>'+val+'</b></div><div class="garMiniTrack"><i style="width:'+val+'%"></i></div></div>'
      const stat=(label,value,unit,barPct,cls)=>'<div class="garStat'+(cls?' '+cls:'')+'"><div class="garStatK mono">'+label+'</div><div class="garStatV">'+value+(unit?'<small>'+unit+'</small>':'')+'</div>'+(barPct==null?'':'<div class="garStatBar"><i style="width:'+barPct+'%"></i></div>')+'</div>'
      const dots=colours.map(([label,hex],i)=>'<button class="garDot'+(i===paintIndex?' on':'')+'" data-action="paint-'+i+'" aria-label="'+label+'" title="'+label+'" style="background:'+hex+'"></button>').join('')
      const cells=lineup.map((v,i)=>'<button class="row garCell'+(i===s.carId?' on':'')+'" data-action="car-'+i+'"><img class="garThumb" src="cars/'+v.name.toLowerCase().replace(/\s+/g,'-')+'.png" alt="'+v.name+'"><span class="garCellN">'+v.name+'</span><span class="garCellY mono">'+v.year+'</span></button>').join('')
      const spinning=!this.app.reducedMotion?.matches
      this.root.innerHTML=
      '<div class="garTop"><div class="garTopL"><button class="garBack" data-action="back" aria-label="Back">\u2190<span>BACK</span></button><span class="garWord">STRADA</span><span class="garVdiv"></span><span class="garCrumb mono">GARAGE / COLLECTION</span></div>'+
      '<div class="garTopR"><div class="garCoins"><span class="garCoinDot">\u25c9</span><b>'+(p.coins||0).toLocaleString('en-US')+'</b><span>CR</span></div><button class="garGear" data-action="settings" aria-label="Settings">'+icon('tune',20)+'</button></div></div>'+
      '<div class="garRail"><div class="garRailLab mono">'+String(s.carId+1).padStart(2,'0')+' / '+String(lineup.length).padStart(2,'0')+' \u2014 '+car.name.toUpperCase()+'</div>'+
      stat('POWER',car.power,'HP',pct(car.power/Math.max(...lineup.map(v=>v.power))*100))+
      stat('TOP SPEED',Math.round(car.speed*conv),p.imperial?'MPH':'KM/H',specs.speed)+
      stat('WEIGHT',car.weight.toLocaleString('en-US'),'KG',null,'garHideLand')+
      '<div class="garMinis">'+bar('SPEED',specs.speed)+bar('ACCELERATION',specs.accel)+bar('GRIP',specs.grip)+'</div>'+
      '<div class="garPaintLab mono"><span>PAINT</span><span class="garPaintN">'+colours[paintIndex][0].toUpperCase()+'</span></div>'+
      '<div class="garDots">'+dots+'</div>'+
      '<button class="row garCustomise" data-action="workshop">Customise design <span>Livery \u00b7 Wheels \u203a</span></button></div>'+
      (spinning?'<div class="garSpin mono"><i></i>TURNTABLE ON \u00b7 DRAG TO ORBIT</div>':'')+
      '<div class="garKeys mono"><span><kbd>\u2190</kbd><kbd>\u2192</kbd>Paint</span><span><kbd>C</kbd>Rotate</span><span><kbd>Esc</kbd>Back</span></div>'+
      '<nav class="garStrip">'+cells+'</nav>'
    }else{
      const meta=car.name+'<i></i><span class="dim">'+km(s.d/1000)+'</span>'
      this.root.innerHTML='<div class="panel">'+brand+'<h1>'+labelsMap[this.page]+'</h1>'+body+'<div class="developerCredit">Developed by <strong>Katsuragi</strong></div></div><div class="breadcrumb">'+meta+'</div>'+footer
    }
    if(this.page==='lobby')this.app.duo.bind()
    if(this.page==='route')drawRoute(s,p.imperial,mark)
    this.items=Array.from(this.root.querySelectorAll('.row'))
    // Keep headings visible on short screens when opening a page. Otherwise
    // scrolling the first action into view skips the brief above a race grid.
    this.highlight(this.index,false,this.index!==0)
  }
  highlight(i,notify=true,scroll=true){
    if(!this.items?.length)return
    const len=this.items.length
    i=(i+len)%len
    if(i!==this.index&&notify)this.app.audio.cue('tap')
    this.index=i
    this.items.forEach((b,k)=>b.classList.toggle('selected',k===i))
    if(this.page==='settings'){
      const [, ,help]=groups[this.group][1][i]
      const text=this.root.querySelector('.optionHelp')
      if(text)text.textContent=help
    }
    if(scroll&&this.page!=='splits')this.items[i].scrollIntoView({block:'nearest'})
  }
  move(step){
    if(this.page==='photo'){
      if(this.app.saving)return
      this.orbit.pitch+=step*.055
      if(this.orbit.seat)limitView(this.orbit)
      else this.orbit.pitch=clamp(this.orbit.pitch,.034,1.36)
      this.app.invalidate()
    }else if(!this.items?.length||this.page==='splits'){
      const box=this.root.querySelector('.stack')
      if(box)box.scrollTop+=step*64
    }else this.highlight(this.index+step)
  }
  key(code){
    if(this.page==='settings'&&(code==='KeyQ'||code==='KeyE')){
      this.act('tab-'+((this.group+groups.length+(code==='KeyQ'?-1:1))%groups.length))
      return
    }
    if(code==='Escape'||code==='KeyP'&&this.page==='photo'){this.act('back');return}
    if(this.page==='photo'&&(code==='KeyF'||code==='KeyG')){
      this.act(code==='KeyF'?'aperture':'focus');return
    }
    if(code==='KeyC'&&['photo','garage','workshop'].includes(this.page)){this.act('front');return}
    if(code==='KeyW'&&(this.page==='pause'||this.page==='home')){this.act('resume');return}
    if(code==='ArrowDown'||code==='KeyS')this.move(1)
    if(code==='ArrowUp'||code==='KeyW')this.move(-1)
    if(code==='ArrowLeft'||code==='KeyA')this.act('decrease')
    if(code==='ArrowRight'||code==='KeyD')this.act('increase')
    if(code==='Enter'||code==='Space')this.act(this.page==='photo'?'download':'select')
    if(this.page==='photo'&&(code==='Equal'||code==='NumpadAdd'))this.zoom(-2)
    if(this.page==='photo'&&(code==='Minus'||code==='NumpadSubtract'))this.zoom(2)
  }
  async act(name,step=1){
    const app=this.app,p=app.prefs,s=app.state
    const event=s.racing||s.competing
    if(this.busy||this.page==='photo'&&app.saving&&name!=='back'&&name!=='resume')return
    if(this.page==='settings'&&name==='nextTab')name='tab-'+((this.group+1)%groups.length)
    if(this.page==='settings'&&name.startsWith('tab-')){
      const index=Number(name.slice(4))
      if(groups[index]){
        this.group=index;this.index=0;this.build();app.audio.cue('tap')
      }
      return
    }
    if(name.startsWith('duo-')){
      app.audio.cue('tap')
      await app.duo.act(name.slice(4),step)
      return
    }
    if(name==='lobby'&&(event||s.pair||!app.duo.online))return
    // A private drive has one shared road: changing the world, the car or
    // the event for one driver would split it from the other.
    if(s.pair&&(name.startsWith('sector-')||name.startsWith('site-')||
      ['trial','endTrial','endTrialNow','endRace','endRaceNow','set-traffic','set-sky','set-weather','set-cinematic','set-rival','garage','race','raceNow','restart','restartNow','trialNow','travelNow','siteNow','freeNow','bookmarkNow','lookouts'].includes(name)))return
    if(name==='select'){
      if(this.items[this.index])this.act(this.items[this.index].dataset.action,step)
      return
    }
    if(name==='increase'||name==='decrease'){
      const right=name==='increase'
      if(this.page==='garage'){
        this.act('paint-'+((p.paints[s.carId]+colours.length+(right?1:-1))%colours.length))
      }else if(this.page==='photo'){
        this.orbit.azimuth+=right?.139:-.139;limitView(this.orbit);app.invalidate()
      }else if(this.page==='lobby'&&['duo-car','duo-sector'].includes(this.items[this.index]?.dataset.action))this.act('select',right?1:-1)
      else if(this.page==='settings'||this.page==='workshop'&&this.items[this.index]?.dataset.action!=='factory')this.act('select',right?1:-1)
      else if(this.page==='trial')this.act('set-rival',right?1:-1)
      else if(this.page==='race')this.act('set-difficulty',right?1:-1)
      return
    }
    if(name==='repairDrive'&&this.page==='pause'){
      this.close()
      app.action('recover')
      return
    }
    if(name==='back'||name==='resume'){
      app.audio.cue('back')
      if(name==='back')this.back()
      else this.close()
      return
    }
    if(name==='aperture'||name==='focus'){
      if(this.page!=='photo'||app.saving||name==='focus'&&!this.orbit.aperture)return
      const n=name==='focus'?(this.orbit.seat?cabinFocus:focusLabels).length:apertures.length
      this.orbit[name]=(this.orbit[name]+step+n)%n
      this.build();app.invalidate();app.audio.cue('tap');return
    }
    if(name==='route-sera'||name==='route-neve'){
      const routeId=name==='route-neve'?'neve':'sera'
      try{localStorage.setItem('strada-route',routeId)}catch(e){}
      const u=new URL(location.href);u.searchParams.set('route',routeId);location.href=u.toString();return
    }
    if(name==='front'){
      if(this.page==='photo'){
        if(app.saving)return
        this.photoIndex=(this.photoIndex+1)%photoCount
        this.orbit=photoView(this.photoIndex,s.carId,this.orbit)
        this.build()
      }else this.orbit.azimuth=Math.cos(this.orbit.azimuth)>0?3.9:.759
      app.invalidate();return
    }
    if(name==='download'){
      app.photo();app.audio.cue('confirm');return
    }
    if(name.startsWith('set-')){
      const key=name.slice(4)
      if(lockReason(app,key))return
      if(event&&(key==='traffic'||key==='cinematic'||key==='difficulty')||s.competing&&key==='rival')return
      if(key==='fullscreen'){await app.fullscreen()}
      else if(key==='sfx'||key==='music'){
        p[key]=clamp(Math.round(100*p[key]+step*5),0,100)/100
        p.muted=false
      }else if(labels[key]){
        const n=labels[key].length
        p[key]=(p[key]+step+n)%n
        if(key==='track'){app.audio.switchTrack(p.track);p.muted=false;if(!p.music)p.music=.35}
      }else if(key==='cinematic'){
        if(!event&&!app.reducedMotion.matches)p.cinematic=!p.cinematic
      }else if(key!=='traffic'||!event)p[key]=!p[key]
      app.applyPrefs()
      this.build();app.audio.cue('tap');return
    }
    app.audio.cue('confirm')
    if(event&&s.started&&(name.startsWith('car-')||name.startsWith('paint-')||name.startsWith('order-')||['factory','repaint','garage','workshop'].includes(name)))return
    if(event&&(name.startsWith('site-')||name.startsWith('sector-')||['siteNow','travelNow','bookmarkNow','race','raceNow','lookouts','trialNow'].includes(name)))return
    if(s.competing&&['trial','endTrial','endTrialNow'].includes(name))return
    if(!s.competing&&['endRace','endRaceNow','standings'].includes(name))return
    if(name==='raceNow'){app.restart(0,'race');return}
    if(name==='endRaceNow'){app.restart(s.d,'drive');return}
    if(name.startsWith('car-')){
      const id=Number(name.slice(4))
      this.busy=true
      try{await app.select(id);this.index=id+1;this.build()}finally{this.busy=false}
      return
    }
    if(name==='factory'||name==='repaint'||name.startsWith('order-')){
      const id=s.carId
      if(name==='factory'){
        p.designs[id]=designFor()
        p.paints[id]=lineup[id].tint
      }else if(name==='repaint'){
        p.paints[id]=(((colours[p.paints[id]]?p.paints[id]:lineup[id].tint)+step+colours.length)%colours.length)
      }else{
        const slot=Number(name.slice(6)),n=designOptions[slot].length
        p.designs[id][slot]=(p.designs[id][slot]+step+n)%n
      }
      app.setPaint();this.build();return
    }
    if(name.startsWith('paint-')){
      p.paints[s.carId]=Number(name.slice(6))
      app.setPaint();this.build();return
    }
    if(name.startsWith('site-')){
      const i=Number(name.slice(5))
      if(Number.isInteger(i)&&lookouts[i]){this.site=i;this.go('viewpoint')}
      return
    }
    if(name==='siteNow'){
      const site=lookouts[this.site]
      if(site&&this.page==='viewpoint')app.restart(site.d,'drive')
      return
    }
    if(name.startsWith('sector-')){
      this.choice=Number(name.slice(7));this.go('travel');return
    }
    if(name==='trialNow'){app.restart(0,'trial');return}
    if(name==='freeNow'){app.restart(0,'drive');return}
    if(name==='endTrialNow'){s.mode='drive';app.trial.start(s);s.valid=false;s.penalty=0;app.applyPrefs();this.close();return}
    if(name==='restartNow'){app.restart();return}
    if(name==='bookmarkNow'){
      const d=app.journey.option(s)
      if(d)app.restart(d,'drive')
      else this.back()
      return
    }
    if(name==='travelNow'){app.restart(this.choice*STAGE,'drive');return}
    if(name==='garage')this.go(name,s.carId+1)
    else if(name==='trial'&&s.racing)this.go('endTrial')
    else this.go(name)
  }
}
