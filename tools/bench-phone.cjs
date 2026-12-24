/* Drive the game as a weak handset and report what it actually does.
 * node tools/bench-phone.cjs [memoryGB] [cores] [cpuThrottle] [seconds]
 *
 * Emulates a coarse-pointer phone, lies about its memory and core count
 * before any game code runs, throttles the CPU, then engages the autopilot
 * and samples the frame rate, the render scale and the chosen profile.
 */
const puppeteer=require('puppeteer-core')
const chromium=require('@sparticuz/chromium').default
const ORIGIN=process.env.STRADA_ORIGIN||'http://127.0.0.1:5183'
const MEMORY=Number(process.argv[2]??1)
const CORES=Number(process.argv[3]??2)
const THROTTLE=Number(process.argv[4]??6)
const SECONDS=Number(process.argv[5]??24)

async function main(){
  const args=chromium.args.filter(a=>a!=='--in-process-gpu')
  args.push('--disable-dev-shm-usage')
  const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args,headless:'shell',
    protocolTimeout:600000,defaultViewport:{width:390,height:844,deviceScaleFactor:2.75,isMobile:true,hasTouch:true}})
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e).slice(0,200)))
  await page.evaluateOnNewDocument((memory,cores)=>{
    Object.defineProperty(navigator,'deviceMemory',{get:()=>memory,configurable:true})
    Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>cores,configurable:true})
    const real=window.matchMedia
    window.matchMedia=q=>q==='(pointer:coarse)'?{matches:true,media:q,addEventListener(){},removeEventListener(){}}:real.call(window,q)
  },MEMORY,CORES)
  const cdp=await page.target().createCDPSession()
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:THROTTLE})
  const began=Date.now()
  await page.goto(ORIGIN+'/?diagnostics',{waitUntil:'domcontentloaded',timeout:300000})
  await page.waitForFunction('window.ready===true',{timeout:600000})
  const bootMs=Date.now()-began
  const setup=await page.evaluate(()=>{
    const a=window.app
    return {tier:a.tier,handheld:a.game.handheld,weak:!!a.game.weak,
      quality:a.prefs.quality,frameLimit:a.prefs.frameLimit,motion:a.prefs.motion,
      dynamic:a.prefs.dynamic,autoScale:+a.autoScale.toFixed(3),floor:+a.plan.floor.toFixed(3),
      pixels:window.game.r.domElement.width*window.game.r.domElement.height}
  })
  console.log('boot ms',bootMs)
  console.log('device',JSON.stringify(setup))
  await page.evaluate(()=>{
    const s=window.state
    s.reset(120)
    if(!s.autopilot)s.toggleCruise()
    window.app.invalidate()
  })
  const rows=[]
  for(let i=0;i<SECONDS;i++){
    await new Promise(r=>setTimeout(r,1000))
    const row=await page.evaluate(()=>{
      const a=window.app,g=window.game
      return {fps:Math.round(a.fps),scale:+a.autoScale.toFixed(3),
        profile:a.fallback?a.fallback.resolve(a.prefs.quality):a.prefs.quality,dropped:!!a.fallback?.dropped,
        px:g.mainTarget.width*g.mainTarget.height,
        mirror:+g.mirrorScale.toFixed(3),speed:Math.round(window.state.vel*3.6)}
    })
    rows.push(row)
    if(i%4===3)console.log(i+1+'s',JSON.stringify(row))
  }
  const fps=rows.map(r=>r.fps).filter(f=>f>0)
  fps.sort((a,b)=>a-b)
  const mean=fps.length?fps.reduce((a,b)=>a+b,0)/fps.length:0
  console.log('---')
  console.log('mean fps',mean.toFixed(1),'median',fps.length?fps[fps.length>>1]:0,
    'min',fps.length?fps[0]:0,'max',fps.length?fps[fps.length-1]:0)
  console.log('profile after',rows.at(-1).profile,'dropped',rows.at(-1).dropped,
    'scale',rows.at(-1).scale,'pixels',rows.at(-1).px)
  console.log('errors',errors.length?errors.slice(0,3).join(' | '):'none')
  await browser.close()
}
main().catch(e=>{console.error('FAIL',e.message);process.exit(1)})
