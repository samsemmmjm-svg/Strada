import * as T from 'three'
import {boscoData} from './bosco.js'
import {handheld,SurfaceImages} from './surface-images.js'
import {prepareCoachView,beginCoachView} from './coach-lod.js'
import {carDetail} from './car-detail.js'
import {collectLamps} from './lamp-field.js'
import {PhotoLens} from './lens.js'
import {orbitCamera} from './orbit.js'
import {impactView} from './incident.js'
import {BarrierMeshes} from './rail-repair.js'
import {LightRig,makeSky,common,surfaceFiles,fetchMaps,snapShadow} from './light.js'
import {loadCockpit} from './cockpit.js'
import {habitatData,Nature} from './nature.js'
import {loadCrinale} from './crinale.js'
import {loadLampGlass} from './lamp-glass.js'
import {ondaData} from './onda.js'
import {Riva} from './riva.js'
import {readRiva} from './riva-records.js'
import {profiles,renderPixelCap,screenScale,effectPlan,reflectionSchedule} from './fidelity.js'
import {reflectionBand} from './reflection-band.js'
import {signage} from './signage.js'
import {surfaceMaterials} from './surface.js'
import {Landscape} from './landscape.js'
import {corridor} from './road.js'
import {RoadBands} from './road-bands.js'
import {vehicleData,Motor,lineup} from './motor.js'
import {ContactTrails} from './contact-trails.js'
import {Leaves} from './leaves.js'
import {Rainfall} from './weather.js'
import {CrashFX} from './crash-fx.js'
import {loadVillages} from './villages.js'
import {SunCache} from './sun-cache.js'
import {Optics} from './optics.js'
import {outputExtent} from './reconstruct.js'
import {loadTunnels} from './tunnels.js'
import {Rival} from './rival.js'
import {loadForte} from './forte.js'
import {loadPorto} from './porto.js'
import {fleetKey,fetchFleet} from './fleet.js'
import {loadCascata} from './cascata.js'
import {loadObservatory} from './osservatorio.js'
import {loadTiming} from './cronometro.js'
import {loadSprigs} from './sprigs.js'
import {loadIvy} from './ivy.js'
import {falesiaData} from './falesia.js'
import {pietraData} from './pietra.js'
import {argineData} from './argine.js'
import {SoilView} from './soil-view.js'
import {loadSottobosco} from './sottobosco.js'
import {loadWings} from './wings.js'
import {setCoat} from './patina.js'
import {Glance} from './glance.js'
import {loadStella} from './stella.js'
import {loadFunivia} from './funivia.js'
import {loadBridges} from './bridges.js'
import {loadBasin} from './basin.js'
import {CHUNK,roadPoint,heading,curve,grade,bank,clamp,smooth,blend,forests,mix} from './route.js'

const V=T.Vector3, M=T.Matrix4
const defaultViews=[
  {z:5.39,y:2.067,tilt:.147,fov:49.4},
  {z:7.8,y:3.34,tilt:.204,fov:54},
  {z:-.68,y:1.137,tilt:.039,fov:64},
  {z:-2.34,y:.76,tilt:.038,fov:65},
  {z:.18,y:1.105,tilt:.054,fov:64}
]
function target(width,height,depth=false,mips=false,samples=0){
  return new T.WebGLRenderTarget(width,height,{
    generateMipmaps:mips,
    minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,
    depthBuffer:true,
    depthTexture:depth?new T.DepthTexture(width,height,T.UnsignedIntType):null,
    samples
  })
}
function release(g){
  g.removeFromParent()
  g.traverse(o=>{if(o.userData.own)o.geometry.dispose()})
}
export class Renderer {
  constructor(canvas,report){
    this.canvas=canvas
    this.report=report
    this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})
    this.r.info.autoReset=false
    this.r.setClearColor(0x89949e)
    this.scene=new T.Scene()
    // Transform dynamic objects once, then reuse the results for every
    // shadow, paint, glass and asphalt pass in the same frame.
    this.scene.matrixWorldAutoUpdate=false
    this.camera=new T.PerspectiveCamera(51,1.77,.222,6600)
    this.camera.layers.enable(1)
    this.camera.layers.enable(2)
    this.camera.layers.enable(3)
    this.camera.layers.enable(4)
    this.camera.layers.enable(5)
    this.camera.layers.enable(6)
    this.camera.layers.enable(7)
    this.camera.layers.enable(9) // Opaque foreground depth, main camera only
    this.stage=new T.Group()
    this.scene.add(this.stage)
    this.chunks=new Map()
    this.bands=new RoadBands(this.stage)
    this.barriers=new BarrierMeshes()
    this.scale=1
    this.adaptive=false
    this.mirrorScale=.712
    this.frame=0
    this.roadFrame=this.paintFrame=-5
    this.probeMark=-Infinity
    this.nextFace=0
    this.lightMark=-Infinity
    this.camIndex=0
    this.look=new Glance()
    this.view=profiles[0]
    this.data={}
    this.low=false
    this.still=true
    this.garage=new Map()
    this.partners=new Map()
    this.models=new Map()
    this.position=0
    this.lens=new PhotoLens()
  }
  async prepare(index=0,redraw){
    this.handheld=handheld(globalThis.matchMedia?.('(pointer:coarse)').matches,this.canvas.clientWidth,this.canvas.clientHeight)
    const images=this.images=new SurfaceImages(this.handheld,index,this.r.capabilities.maxTextureSize,redraw)
    this.landscape=new Landscape()
    this.landscape.warm(0)
    let count=0
    const notify=()=>this.report?.(++count/(surfaceFiles.length+26))
    const [maps,data,habitat,lite,loam,windTable]=await Promise.all([
      fetchMaps([...surfaceFiles,'botany.webp'],notify,images),
      vehicleData(0).then(v=>{notify();return v}),habitatData(),
      fetchFleet(vehicleData,lineup.length),boscoData().then(t=>{notify();return t}),ondaData().then(t=>{notify();return t})
    ])
    maps.bosco={value:loam}
    maps.onda={value:windTable}
    this.trafficData=lite
    this.rival=new Rival(this.scene,lite)
    this.trafficPool=new Map()
    this.localCars=[]
    this.standby=lite.map(()=>[])
    this.trafficLookup=t=>this.trafficPool.get(t)
    maps.signs={value:signage()}
    this.preloadMaps=Object.keys(maps)
    this.rig=new LightRig(maps)
    this.u=this.rig.u
    this.soil=new SoilView(this.u)
    this.sky=makeSky(this.u)
    this.scene.add(this.sky)
    this.trails=new ContactTrails(this.scene,this.u)
    this.leaves=new Leaves(this.scene,this.u)
    this.precipitation=new Rainfall(this.scene,this.u)
    this.crashes=new CrashFX(this.scene,this.u)
    this.u.crashLight={value:this.crashes.heat}
    const [villages,bridges,basin,cockpit,tunnels,funivia,stella,forte,wings,porto,ivy,sprigs,cascade,observatory,timing,understory,relief,strata,bankBeds,crinale,lampGlass,coast]=await Promise.all([
      loadVillages(this.u,this.r,images),loadBridges(this.u,images),loadBasin(this.u),loadCockpit(this.u),
      loadTunnels(this.u,images),loadFunivia(this.u),loadStella(this.u,images),loadForte(this.u,images),loadWings(this.u),loadPorto(this.u),loadIvy(this.u),loadSprigs(this.u,habitat),loadCascata(this.u),loadObservatory(this.u),loadTiming(this.u),loadSottobosco(this.u),falesiaData(),pietraData(),argineData(),loadCrinale(this.u),loadLampGlass(this.u),readRiva()
    ].map(pending=>Promise.resolve(pending).then(result=>{notify();return result})))
    this.crinale=crinale
    this.lampGlass=lampGlass
    this.scene.add(crinale.root,lampGlass.root)
    this.forte=forte
    this.wings=wings
    this.porto=porto
    this.understory=understory
    this.ivy=ivy
    this.sprigs=sprigs
    this.cascade=cascade
    this.observatory=observatory
    this.timing=timing
    this.scene.add(observatory.root,timing.root)
    basin.root.add(forte.root,wings.root,porto.root)
    this.stella=stella
    this.funivia=funivia
    this.villages=villages
    this.bridges=bridges
    this.tunnels=tunnels
    this.basin=basin
    basin.crossings=bridges.root
    this.cockpit=cockpit
    this.scene.add(villages.root,bridges.root,basin.root,cockpit.root,tunnels.root,funivia.root,stella.root)
    this.materials=surfaceMaterials(this.u)
    this.nature=new Nature(habitat,this.u,this.landscape,relief,strata,bankBeds)
    this.nature.view=this.view
    this.nature.density=this.view.density
    this.u.sight.value=this.view.sight
    this.landscape.configure(this.view)
    this.riva=new Riva(habitat,this.u,coast)
    this.scene.add(this.riva.root,this.nature.root,ivy.root,sprigs.root,cascade.root,understory.root)
    this.shadowCamera=new T.OrthographicCamera(-55,55,33,-33,1,238)
    this.sunCache=new SunCache()
    this.shadowDepth=new T.MeshDepthMaterial({side:T.DoubleSide})
    this.shadowDepth.colorWrite=false
    this.mirrorTex=target(720,405,false,true)
    this.mirrorCamera=new T.PerspectiveCamera()
    this.mirrorCamera.layers.enable(3)
    this.mirrorCamera.layers.enable(4)
    this.mirrorCamera.layers.enable(5)
    this.mirrorCamera.layers.enable(8)
    // The hill silhouettes baked into the sky are sufficient in shallow puddles.
    this.u.mirrorMap.value=this.mirrorTex.texture
    this.cubeTarget=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    this.cubeCam=new T.CubeCamera(.11,1300,this.cubeTarget)
    this.u.probe.value=this.cubeTarget.texture
    this.cubeCam.layers.enable(1)
    this.cubeCam.layers.enable(3)
    this.data[0]=data
    await this.changeCar(0)
    this.setupPost()
    this.resize()
    this.stream(0,true)
    this.buildGarage()
    this.buildHomePlace()
    notify()
  }
  buildHomePlace(){
    // Casa Strada: the dedicated home place at the lakeside staging.
    // Built like the indoor hall (canvas textures + basic materials);
    // visible only while the home orbit is active.
    const cv=(w,h,fn,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rx>1||ry>1){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return t};
    const R=Math.random;
    const stoneTex=cv(1024,512,(g,w,h)=>{
      g.fillStyle='#4c453b';g.fillRect(0,0,w,h);
      const tones=['#8a7f70','#978a78','#7d7264','#857768','#6f6558','#94836d'];
      for(let y=8;y<h;y+=52){
        let x=(Math.round(y/52)%2)*-40;
        while(x<w){
          const sw=76+R()*66;
          g.fillStyle=tones[(R()*tones.length)|0];
          g.beginPath();g.roundRect(x+4,y+4,sw-8,44,14);g.fill();
          g.fillStyle='rgba(255,255,255,.10)';g.fillRect(x+10,y+6,sw-20,7);
          g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+10,y+38,sw-20,6);
          x+=sw;
        }
      }
      for(let i=0;i<2600;i++){g.fillStyle=R()>.5?'rgba(255,255,255,.06)':'rgba(0,0,0,.08)';g.fillRect(R()*w,R()*h,2,2)}
    },2,1);
    const woodTex=cv(512,512,(g,w,h)=>{
      g.fillStyle='#7d5f40';g.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=64){
        g.fillStyle='#6d5236';g.fillRect(0,y,w,60);
        g.fillStyle='rgba(255,225,180,.10)';g.fillRect(0,y,w,5);
        g.fillStyle='#46331f';g.fillRect(0,y+60,w,4);
        for(let i=0;i<26;i++){g.fillStyle='rgba(60,40,20,'+(0.05+R()*0.1)+')';g.fillRect(R()*w,y+R()*58,20+R()*70,2)}
      }
    },1,1);
    const deckTex=cv(512,512,(g,w,h)=>{
      g.fillStyle='#8a6a48';g.fillRect(0,0,w,h);
      for(let x=0;x<w;x+=72){
        g.fillStyle='#7c5e3e';g.fillRect(x,0,66,h);
        g.fillStyle='rgba(255,230,190,.10)';g.fillRect(x,0,5,h);
        g.fillStyle='#54402a';g.fillRect(x+66,0,6,h);
        for(let i=0;i<16;i++){g.fillStyle='rgba(70,48,26,'+(0.05+R()*0.09)+')';g.fillRect(x+R()*62,R()*h,2,14+R()*40)}
      }
    },3,1);
    const roofTex=cv(512,512,(g,w,h)=>{
      g.fillStyle='#39404a';g.fillRect(0,0,w,h);
      for(let y=0;y<h+40;y+=42){
        const off=(Math.round(y/42)%2)*32;
        for(let x=-32;x<w+32;x+=64){
          g.strokeStyle='#262b32';g.lineWidth=4;
          g.beginPath();g.arc(x+off+32,y,30,0,Math.PI);g.stroke();
          g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x+off+6,y-38,52,5);
        }
      }
    },4,2);
    const gravelTex=cv(512,512,(g,w,h)=>{
      g.fillStyle='#96866c';g.fillRect(0,0,w,h);
      for(let i=0;i<9000;i++){const v=120+R()*90;g.fillStyle='rgba('+v+','+(v-18)+','+(v-48)+',.5)';g.fillRect(R()*w,R()*h,3,3)}
    },1,3);
    const doorTex=cv(512,384,(g,w,h)=>{
      g.fillStyle='#454a52';g.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=24){
        g.fillStyle='#4f555f';g.fillRect(0,y,w,19);
        g.fillStyle='rgba(255,255,255,.14)';g.fillRect(0,y,w,3);
        g.fillStyle='#26292f';g.fillRect(0,y+20,w,4);
      }
      g.fillStyle='#141518';g.fillRect(0,h-34,w,34);
      g.fillStyle='#2b2e33';g.fillRect(w/2-34,h-72,68,20);
    });
    const signTex=cv(1024,300,(g,w,h)=>{
      g.fillStyle='#6e5136';g.fillRect(0,0,w,h);
      for(let x=0;x<w;x+=128){g.fillStyle='rgba(0,0,0,.16)';g.fillRect(x,0,3,h)}
      g.strokeStyle='#3f2d1b';g.lineWidth=10;g.strokeRect(14,14,w-28,h-28);
      g.textAlign='center';g.fillStyle='#f2e7cf';
      try{g.letterSpacing='16px'}catch(e){}
      g.font='700 96px Georgia,serif';g.fillText('CASA STRADA',w/2+8,146);
      g.fillStyle='#d8a419';g.fillRect(w/2-90,168,180,5);
      try{g.letterSpacing='9px'}catch(e){}
      g.fillStyle='#e4d7ba';g.font='600 34px sans-serif';g.fillText('LAGO DI SERA',w/2+4,226);
    });
    const blobTex=cv(256,256,(g,w,h)=>{
      const gr=g.createRadialGradient(128,128,10,128,128,128);
      gr.addColorStop(0,'rgba(0,0,0,.8)');gr.addColorStop(.6,'rgba(0,0,0,.4)');gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
    });
    const M=(o)=>{const{gain,...rest}=o||{};const m=new T.MeshBasicMaterial(rest);m.color.multiplyScalar(gain||6);return m};
    const grp=new T.Group();grp.visible=false;
    const add=(parent,mesh,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);parent.add(mesh);return mesh};
    const stoneMat=M({map:stoneTex}),woodMat=M({map:woodTex}),deckMat=M({map:deckTex}),roofMat=M({map:roofTex});
    const darkWood=M({color:0x5f4630}),beamWood=M({color:0x6e5136});
    const blob=(parent,x,z,w,d,op)=>{
      const m=add(parent,new T.Mesh(new T.PlaneGeometry(w,d),M({map:blobTex,transparent:true,depthWrite:false,opacity:op,gain:1})),x,.03,z,-Math.PI/2);
      m.renderOrder=-6;return m;
    };
    // ---- cottage ----
    const house=new T.Group();house.position.set(-8.5,0,8);house.rotation.y=2.26;grp.add(house);
    blob(house,0,0,11,8,.5);
    add(house,new T.Mesh(new T.BoxGeometry(8.3,.5,5.8),M({color:0x6f6a61})),0,.25,0);
    add(house,new T.Mesh(new T.BoxGeometry(8,3.6,5.5),stoneMat),0,2.1,0);
    const roofShape=new T.Shape();
    roofShape.moveTo(-4.9,0);roofShape.lineTo(4.9,0);roofShape.lineTo(0,2.5);roofShape.closePath();
    const roofGeo=new T.ExtrudeGeometry(roofShape,{depth:6.6,bevelEnabled:false});
    add(house,new T.Mesh(roofGeo,roofMat),0,3.9,-3.3);
    add(house,new T.Mesh(new T.BoxGeometry(.9,.16,.9),M({color:0x8a7f70})),2.3,6.15,-1.2);
    add(house,new T.Mesh(new T.BoxGeometry(.7,1.7,.7),stoneMat),2.3,5.3,-1.2);
    add(house,new T.Mesh(new T.BoxGeometry(.9,.14,.9),M({color:0x4a4d52})),2.3,6.2,-1.2);
    // door + windows on the terrace front (+z local)
    add(house,new T.Mesh(new T.BoxGeometry(1.15,2.25,.1),woodMat),-1.6,1.62,2.78);
    add(house,new T.Mesh(new T.BoxGeometry(.16,.05,.06),M({color:0xd8a419,gain:9})),-1.2,1.6,2.86);
    const win=(x,y,z,ry)=>{
      const g2=new T.Group();g2.position.set(x,y,z);g2.rotation.y=ry;house.add(g2);
      add(g2,new T.Mesh(new T.BoxGeometry(1.3,1.2,.09),M({color:0x2c2f34,gain:5})),0,0,0);
      add(g2,new T.Mesh(new T.BoxGeometry(1.12,1.02,.1),M({color:0xc3d4e2,gain:9})),0,0,.01);
      add(g2,new T.Mesh(new T.BoxGeometry(1.12,.07,.11),M({color:0x2c2f34,gain:5})),0,0,.02);
      add(g2,new T.Mesh(new T.BoxGeometry(.07,1.02,.11),M({color:0x2c2f34,gain:5})),0,0,.02);
      return g2;
    };
    win(1.9,2.05,2.78,0);win(-3.3,2.05,2.78,0);win(4.03,2.05,.4,Math.PI/2);
    const flowerCols=[0xc23b3b,0xe8a0b4,0xe8c13b,0xf0ead8,0xd96a2b];
    const flower=(x,y,z)=>{
      add(house,new T.Mesh(new T.BoxGeometry(1.3,.22,.26),woodMat),x,y,z);
      for(let i=0;i<6;i++)add(house,new T.Mesh(new T.IcosahedronGeometry(.09,0),M({color:flowerCols[(R()*flowerCols.length)|0],gain:7})),x-.5+i*.2,y+.2,z+(R()-.5)*.1);
      for(let i=0;i<4;i++)add(house,new T.Mesh(new T.IcosahedronGeometry(.11,0),M({color:0x49663a,gain:6})),x-.45+i*.3,y+.13,z);
    };
    flower(1.9,1.32,2.9);flower(-3.3,1.32,2.9);
    // garage annex on the far side
    add(house,new T.Mesh(new T.BoxGeometry(4.4,3.0,5.2),stoneMat),-6.3,1.75,.2);
    add(house,new T.Mesh(new T.BoxGeometry(4.9,.16,5.7),M({color:0x3d434b})),-6.3,3.32,.2);
    add(house,new T.Mesh(new T.PlaneGeometry(3.3,2.5),M({map:doorTex})),-6.3,1.45,2.82);
    win(-4.35,2.0,2.78,0);
    // terrace deck + step
    add(house,new T.Mesh(new T.BoxGeometry(7.6,.16,3.4),deckMat),0.4,.42,4.5);
    add(house,new T.Mesh(new T.BoxGeometry(2.4,.14,.7),deckMat),-1.6,.18,6.45);
    // pergola
    for(const [x,z] of [[-2.8,5.7],[2.4,5.7],[-2.8,3.5],[2.4,3.5]])
      add(house,new T.Mesh(new T.BoxGeometry(.15,2.5,.15),beamWood),x,1.75,z);
    add(house,new T.Mesh(new T.BoxGeometry(5.9,.13,.15),beamWood),-0.2,3.02,5.7);
    add(house,new T.Mesh(new T.BoxGeometry(5.9,.13,.15),beamWood),-0.2,3.02,3.5);
    for(let i=0;i<6;i++)add(house,new T.Mesh(new T.BoxGeometry(.1,.09,2.5),beamWood),-2.6+i*1.05,3.12,4.6);
    // string lights between the front posts and to the annex corner
    const bulbGeo=new T.SphereGeometry(.055,8,6);
    const bulbMat=M({color:0xffdf9e,gain:14});
    const string=(a,b,sag,n)=>{
      for(let i=1;i<n;i++){
        const t=i/n;
        const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),z=a[2]+(b[2]-a[2])*t;
        add(house,new T.Mesh(bulbGeo,bulbMat),x,y,z);
      }
    };
    string([-2.8,2.85,5.7],[2.4,2.85,5.7],.5,10);
    string([2.4,2.85,5.7],[2.4,2.85,3.5],.35,7);
    string([-2.8,2.85,5.7],[-4.6,2.7,3.2],.45,8);
    // furniture: table, chairs, bench, crates, barrel
    add(house,new T.Mesh(new T.CylinderGeometry(.58,.58,.06,20),woodMat),-0.7,.8,4.6);
    add(house,new T.Mesh(new T.CylinderGeometry(.07,.09,.75,10),darkWood),-0.7,.42,4.6);
    const chair=(x,z,ry)=>{
      const c2=new T.Group();c2.position.set(x,0,z);c2.rotation.y=ry;house.add(c2);
      add(c2,new T.Mesh(new T.BoxGeometry(.46,.06,.44),woodMat),0,.5,0);
      add(c2,new T.Mesh(new T.BoxGeometry(.46,.55,.06),woodMat),0,.82,-.21);
      for(const [lx,lz] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])
        add(c2,new T.Mesh(new T.BoxGeometry(.06,.5,.06),darkWood),lx,.25,lz);
    };
    chair(-1.55,4.6,Math.PI/2);chair(0.15,4.6,-Math.PI/2);
    add(house,new T.Mesh(new T.BoxGeometry(1.7,.08,.42),woodMat),-3.1,.52,5.2);
    add(house,new T.Mesh(new T.BoxGeometry(.08,.5,.36),darkWood),-3.7,.27,5.2);
    add(house,new T.Mesh(new T.BoxGeometry(.08,.5,.36),darkWood),-2.5,.27,5.2);
    add(house,new T.Mesh(new T.BoxGeometry(.52,.52,.52),woodMat),1.9,.76,3.3,0,.4);
    add(house,new T.Mesh(new T.BoxGeometry(.44,.44,.44),woodMat),1.85,1.24,3.35,0,.9);
    add(house,new T.Mesh(new T.CylinderGeometry(.3,.26,.66,14),M({color:0x6e5136})),2.7,.83,3.2);
    // wood pile against the +x wall
    const logGeo=new T.CylinderGeometry(.09,.09,.95,8);
    const logMat=M({color:0x7a5c3e});
    [[4.35,.14,1.9],[4.35,.14,2.12],[4.35,.14,2.34],[4.35,.32,2.0],[4.35,.32,2.24],[4.35,.5,2.12]].forEach(([x,y,z])=>{
      add(house,new T.Mesh(logGeo,logMat),x,y,z,Math.PI/2);
    });
    // bushes flanking the front
    const bush=(x,z,s)=>{
      const m=add(house,new T.Mesh(new T.IcosahedronGeometry(.62,1),M({color:0x3d5a34,gain:5})),x,.5,z);
      m.scale.set(s,s*.72,s);blob(house,x,z,1.8*s,1.8*s,.35);
    };
    bush(-4.4,3.4,1.15);bush(4.3,3.3,1);bush(3.6,-2.6,.9);bush(-4.5,-2.4,1.05);
    // ---- entrance sign, path, lanterns (group space) ----
    const sign=new T.Group();sign.position.set(-6.4,0,5.4);sign.rotation.y=2.25;grp.add(sign);
    add(sign,new T.Mesh(new T.BoxGeometry(.13,2.3,.13),darkWood),-1.15,1.15,0);
    add(sign,new T.Mesh(new T.BoxGeometry(.13,2.3,.13),darkWood),1.15,1.15,0);
    add(sign,new T.Mesh(new T.BoxGeometry(2.9,.85,.07),woodMat),0,1.95,0);
    add(sign,new T.Mesh(new T.PlaneGeometry(2.8,.78),M({map:signTex})),0,1.95,.045);
    blob(sign,0,0,3.6,1.6,.4);
    const pathG=new T.Group();pathG.position.set(-5.6,.02,5.0);pathG.rotation.y=Math.atan2(1.5,-2.5);grp.add(pathG);
    add(pathG,new T.Mesh(new T.PlaneGeometry(1.9,5.6),M({map:gravelTex})),0,0,0,-Math.PI/2);
    const lantern=(x,z,ry)=>{
      const l2=new T.Group();l2.position.set(x,0,z);l2.rotation.y=ry;grp.add(l2);
      add(l2,new T.Mesh(new T.CylinderGeometry(.05,.07,1.55,8),M({color:0x2c2f34,gain:5})),0,.78,0);
      add(l2,new T.Mesh(new T.BoxGeometry(.24,.32,.24),M({color:0xffd9a0,gain:12})),0,1.68,0);
      add(l2,new T.Mesh(new T.ConeGeometry(.24,.18,4),M({color:0x23262b,gain:5})),0,1.93,0,0,Math.PI/4);
      blob(l2,0,0,.9,.9,.35);
    };
    lantern(-7.2,4.8,0);lantern(-4.4,7.0,0);
    // ---- trees ----
    const pine=(x,z,h)=>{
      const t2=new T.Group();t2.position.set(x,0,z);grp.add(t2);
      add(t2,new T.Mesh(new T.CylinderGeometry(.1,.16,h*.32,8),M({color:0x5a4632,gain:6})),0,h*.16,0);
      const greens=[0x2e4a33,0x35543a,0x3d5f40];
      for(let i=0;i<3;i++)
        add(t2,new T.Mesh(new T.ConeGeometry(h*.3*(1-i*.22),h*.42,10),M({color:greens[i],gain:5})),0,h*(.38+i*.22),0);
      blob(t2,0,0,h*.55,h*.55,.4);
    };
    const roundTree=(x,z)=>{
      const t2=new T.Group();t2.position.set(x,0,z);grp.add(t2);
      add(t2,new T.Mesh(new T.CylinderGeometry(.12,.2,2.4,8),M({color:0x5a4632,gain:6})),0,1.2,0);
      add(t2,new T.Mesh(new T.IcosahedronGeometry(1.5,1),M({color:0x4a6636,gain:5})),0,3.4,0);
      add(t2,new T.Mesh(new T.IcosahedronGeometry(1.05,1),M({color:0x55763f,gain:5})),.95,2.9,.4);
      add(t2,new T.Mesh(new T.IcosahedronGeometry(.9,1),M({color:0x425e30,gain:5})),-.9,3.0,-.3);
      blob(t2,0,0,3.6,3.6,.4);
    };
    pine(-12.5,-0.5,7);pine(-11,11.5,6);pine(-6,12.5,8);roundTree(-13,4.5);
    grp.traverse(o=>{if(o.isMesh)o.layers.enable(2)});
    this.homeGroup=grp;
    this.scene.add(grp);
  }
  buildGarage(){
    const cv=(w,h,fn,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rx>1||ry>1){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return t};
    const R=Math.random;
    const floorTex=cv(1024,1024,(g,w,h)=>{
      g.fillStyle='#24272c';g.fillRect(0,0,w,h);
      for(let i=0;i<7000;i++){g.fillStyle=R()>.5?'rgba(255,255,255,.045)':'rgba(0,0,0,.09)';g.fillRect(R()*w,R()*h,2,2)}
      for(let i=0;i<12;i++){const x=R()*w,y=R()*h,r=60+R()*160,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(10,11,13,.16)');gr.addColorStop(1,'rgba(10,11,13,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
      g.strokeStyle='#191b1f';g.lineWidth=4;
      for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*256,0);g.lineTo(i*256,h);g.stroke();g.beginPath();g.moveTo(0,i*256);g.lineTo(w,i*256);g.stroke()}
    },4,3);
    const windowTex=cv(2048,640,(g,w,h)=>{
      g.fillStyle='#33373e';g.fillRect(0,0,w,h);
      g.fillStyle='#26292f';g.fillRect(0,0,w,44);
      g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;
      for(let x=0;x<=w;x+=170){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
      g.beginPath();g.moveTo(0,392);g.lineTo(w,392);g.stroke();
      for(let i=0;i<5;i++){
        const x=95+i*392,y=84,bw=332,bh=290;
        g.fillStyle='#1e2126';g.fillRect(x-10,y-10,bw+20,bh+20);
        const gr=g.createLinearGradient(0,y,0,y+bh);gr.addColorStop(0,'#d7e1ec');gr.addColorStop(.55,'#aebccb');gr.addColorStop(1,'#8fa2b4');
        g.fillStyle=gr;g.fillRect(x,y,bw,bh);
        for(let k=0;k<26;k++){g.fillStyle='rgba(255,255,255,'+(R()*.14)+')';g.fillRect(x+R()*bw,y+R()*bh,20+R()*60,8+R()*20)}
        g.fillStyle='#22252b';
        for(let cx=1;cx<4;cx++)g.fillRect(x+cx*bw/4-4,y,8,bh);
        for(let cy=1;cy<3;cy++)g.fillRect(x,y+cy*bh/3-4,bw,8);
        g.fillRect(x,y,bw,10);g.fillRect(x,y+bh-10,bw,10);
        g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x-10,y+bh+10,bw+20,4);
      }
      const gr=g.createLinearGradient(0,h-150,0,h);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.3)');
      g.fillStyle=gr;g.fillRect(0,h-150,w,150);
    });
    const doorTex=cv(2048,640,(g,w,h)=>{
      g.fillStyle='#30343b';g.fillRect(0,0,w,h);
      g.fillStyle='#26292f';g.fillRect(0,0,w,44);
      g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;
      for(let x=0;x<=w;x+=170){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
      const door=(x,y,dw,dh)=>{
        g.fillStyle='#1e2126';g.fillRect(x-12,y-12,dw+24,dh+24);
        g.fillStyle='#454a52';g.fillRect(x,y,dw,dh);
        for(let yy=y;yy<y+dh;yy+=22){
          g.fillStyle='#4d535c';g.fillRect(x,yy,dw,17);
          g.fillStyle='rgba(255,255,255,.13)';g.fillRect(x,yy,dw,3);
          g.fillStyle='#24272c';g.fillRect(x,yy+18,dw,4);
        }
        g.fillStyle='#141518';
        for(let i=0;i<3;i++)g.fillRect(x+40+i*(dw/3-20),y+34,dw/3-60,44);
        g.fillStyle='#17181b';g.fillRect(x,y+dh-30,dw,30);
        g.fillStyle='#2b2e33';g.fillRect(x+dw/2-26,y+dh-64,52,18);
      };
      door(170,150,540,440);door(1338,150,540,440);
      g.fillStyle='#3d434b';g.fillRect(962,258,150,332);
      g.fillStyle='#141518';g.fillRect(992,288,90,64);
      g.fillStyle='#c8a028';g.fillRect(948,206,178,40);
      g.fillStyle='#17181b';g.font='700 22px sans-serif';g.textAlign='center';g.fillText('GARAGE 01',1037,234);
      const gr=g.createLinearGradient(0,h-120,0,h);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.32)');
      g.fillStyle=gr;g.fillRect(0,h-120,w,120);
    });
    const ceilTex=cv(512,512,(g,w,h)=>{
      g.fillStyle='#16181c';g.fillRect(0,0,w,h);
      g.strokeStyle='#0f1114';g.lineWidth=3;
      for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,h);g.stroke();g.beginPath();g.moveTo(0,i*128);g.lineTo(w,i*128);g.stroke()}
    },8,6);
    const bannerTex=cv(1024,224,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      g.fillStyle='#101216';g.fillRect(24,24,w-48,h-48);
      g.strokeStyle='#c8a028';g.lineWidth=3;g.strokeRect(24,24,w-48,h-48);
      g.fillStyle='#c8a028';
      [[44,44],[w-44,44],[44,h-44],[w-44,h-44]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,6,0,7);g.fill()});
      g.textAlign='center';g.fillStyle='#f5b921';
      try{g.letterSpacing='26px'}catch(e){}
      g.font='800 78px sans-serif';g.fillText('STRADA',w/2+12,118);
      try{g.letterSpacing='10px'}catch(e){}
      g.fillStyle='#c9ced6';g.font='600 25px sans-serif';g.fillText('PASSO SERA — GARAGE Nº 1',w/2+5,168);
    });
    const posterTex=cv(512,704,(g,w,h)=>{
      g.fillStyle='#14161a';g.fillRect(0,0,w,h);
      g.strokeStyle='#c8a028';g.lineWidth=4;g.beginPath();g.arc(w/2,300,150,0,7);g.stroke();
      g.strokeStyle='rgba(200,160,40,.35)';g.lineWidth=2;g.beginPath();g.arc(w/2,300,176,0,7);g.stroke();
      g.fillStyle='#22252b';
      g.beginPath();g.moveTo(110,330);g.quadraticCurveTo(180,268,256,264);g.quadraticCurveTo(360,258,410,318);g.lineTo(430,338);g.lineTo(90,338);g.closePath();g.fill();
      g.fillStyle='#c8a028';g.fillRect(90,330,340,5);
      g.textAlign='center';g.fillStyle='#e8e6dd';
      try{g.letterSpacing='14px'}catch(e){}
      g.font='800 52px sans-serif';g.fillText('STRADA',w/2+7,470);
      try{g.letterSpacing='7px'}catch(e){}
      g.fillStyle='#8f959e';g.font='600 21px sans-serif';g.fillText('PASSO SERA',w/2+3,512);
      g.fillStyle='#c8a028';g.fillRect(w/2-40,540,80,3);
    });
    const blobTex=cv(256,256,(g,w,h)=>{
      const gr=g.createRadialGradient(128,128,10,128,128,128);
      gr.addColorStop(0,'rgba(0,0,0,.85)');gr.addColorStop(.6,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
    });
    const vigTex=cv(512,512,(g,w,h)=>{
      const gr=g.createRadialGradient(256,256,60,256,256,360);
      gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.62,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.8)');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
    });
    const glowTex=cv(128,32,(g,w,h)=>{
      const gr=g.createLinearGradient(0,0,w,0);
      gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
    });
    const M=(o)=>{const{gain,...rest}=o||{};const m=new T.MeshBasicMaterial(Object.assign({fog:false},rest));m.color.multiplyScalar(gain||12);return m};
    const grp=new T.Group();grp.visible=false;
    const add=(mesh,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);grp.add(mesh);return mesh};
    // floor + vignette + grounding blob + painted ring
    add(new T.Mesh(new T.PlaneGeometry(38,30),M({map:floorTex})),0,0,0,-Math.PI/2);
    const vig=add(new T.Mesh(new T.PlaneGeometry(38,30),M({map:vigTex,transparent:true,depthWrite:false})),0,.012,0,-Math.PI/2);vig.renderOrder=-20;
    const blob=add(new T.Mesh(new T.PlaneGeometry(11,7.5),M({map:blobTex,transparent:true,depthWrite:false,opacity:.55})),0,.015,0,-Math.PI/2);blob.renderOrder=-18;
    const ring=add(new T.Mesh(new T.RingGeometry(5.0,5.14,72),M({color:0xd8a419,transparent:true,opacity:.5,depthWrite:false})),0,.02,0,-Math.PI/2);ring.renderOrder=-15;
    // walls + ceiling
    const winMat=M({map:windowTex}),doorMat=M({map:doorTex});
    add(new T.Mesh(new T.PlaneGeometry(38,10),winMat),0,5,15,0,Math.PI);
    add(new T.Mesh(new T.PlaneGeometry(38,10),winMat),0,5,-15);
    add(new T.Mesh(new T.PlaneGeometry(30,10),doorMat),19,5,0,0,-Math.PI/2);
    add(new T.Mesh(new T.PlaneGeometry(30,10),doorMat),-19,5,0,0,Math.PI/2);
    add(new T.Mesh(new T.PlaneGeometry(38,30),M({map:ceilTex})),0,10,0,Math.PI/2);
    // banner + posters
    add(new T.Mesh(new T.PlaneGeometry(11,2.4),M({map:bannerTex,transparent:true})),0,6.3,-14.9);
    const postMat=M({map:posterTex});
    add(new T.Mesh(new T.PlaneGeometry(1.7,2.34),postMat),18.9,2.7,-5,0,-Math.PI/2);
    add(new T.Mesh(new T.PlaneGeometry(1.7,2.34),postMat),18.9,2.7,5,0,-Math.PI/2);
    add(new T.Mesh(new T.PlaneGeometry(1.7,2.34),postMat),-18.9,2.7,-5,0,Math.PI/2);
    // beams, purlins, columns
    const beamMat=M({color:0x22252a,gain:8}),colMat=M({color:0x2b2f35,gain:8});
    for(const z of [-11.3,-5.65,0,5.65,11.3])add(new T.Mesh(new T.BoxGeometry(38,.5,.45),beamMat),0,9.55,z);
    for(const x of [-12.7,0,12.7])add(new T.Mesh(new T.BoxGeometry(.35,.35,30),M({color:0x1d2025})),x,9.85,0);
    for(const x of [-18.4,18.4])for(const z of [-7.5,0,7.5])add(new T.Mesh(new T.BoxGeometry(.75,10,.75),colMat),x,5,z);
    // ceiling light strips + glow pools
    const houseMat=M({color:0x43464d,gain:8}),diffMat=M({color:0xfff3d6,gain:14}),rodMat=M({color:0x2c2f34,gain:8});
    const glowMat=M({map:glowTex,color:0xffdf9e,transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
    for(const x of [-9.5,0,9.5]){
      const gl=add(new T.Mesh(new T.PlaneGeometry(3.6,27),glowMat),x,9.05,0,-Math.PI/2);gl.renderOrder=-10;
      for(const z of [-10.5,-3.5,3.5,10.5]){
        add(new T.Mesh(new T.BoxGeometry(.55,.12,3.4),houseMat),x,9.35,z);
        add(new T.Mesh(new T.BoxGeometry(.45,.05,3.2),diffMat),x,9.27,z);
        add(new T.Mesh(new T.BoxGeometry(.05,.7,.05),rodMat),x,9.72,z-1.4);
        add(new T.Mesh(new T.BoxGeometry(.05,.7,.05),rodMat),x,9.72,z+1.4);
      }
    }
    // tool cabinets against the window wall
    const cabCols=[0x7d2121,0x243f5f,0x3a3e44];
    cabCols.forEach((c,i)=>{
      const x=-13.5+i*2.6;
      add(new T.Mesh(new T.BoxGeometry(2.4,1.15,.7),M({color:c,gain:7})),x,.575,14.2);
      add(new T.Mesh(new T.BoxGeometry(2.5,.07,.78),M({color:0x555a61,gain:7})),x,1.19,14.2);
      add(new T.Mesh(new T.BoxGeometry(2.4,.05,.02),M({color:0x141518})),x,.86,13.84);
    });
    // workbench along the door wall
    add(new T.Mesh(new T.BoxGeometry(1.0,.14,4.2),M({color:0x6e5136,gain:7})),18.2,1.0,-6);
    for(const dz of [-1.9,1.9])for(const dx of [-.4,.4])add(new T.Mesh(new T.BoxGeometry(.09,1.0,.09),M({color:0x2c2f34,gain:7})),18.2+dx,.5,-6+dz);
    add(new T.Mesh(new T.BoxGeometry(.55,.35,.95),M({color:0x9c2424,gain:7})),18.2,1.25,-6.8);
    add(new T.Mesh(new T.BoxGeometry(.4,.3,.5),M({color:0x3a3e44,gain:7})),18.2,1.22,-5.2);
    // tyre stacks + leaning tyre
    const tyre=(x,z,n,lean=false)=>{
      for(let i=0;i<n;i++)add(new T.Mesh(new T.TorusGeometry(.34,.17,10,22),M({color:i%2?0x191a1c:0x141518,gain:8})),x,.18+i*.33,z,lean?0:Math.PI/2);
      if(!lean)add(new T.Mesh(new T.CylinderGeometry(.19,.19,.08,20),M({color:0x555a60,gain:7})),x,.18+n*.33,z);
    };
    tyre(-17.6,9.5,4);tyre(17.6,10.5,3);tyre(-17.6,-11,4);
    add(new T.Mesh(new T.TorusGeometry(.36,.18,10,22),M({color:0x151619,gain:8})),-18.3,1.05,3,0,.35,.18);
    // oil drums
    [[17.8,-12.5,0x2e4a68],[17.1,-13.3,0x4a4d52],[18.3,-13.4,0x5d2323]].forEach(([x,z,c])=>{
      add(new T.Mesh(new T.CylinderGeometry(.34,.34,.92,18),M({color:c,gain:7})),x,.46,z);
      add(new T.Mesh(new T.CylinderGeometry(.345,.345,.06,18),M({color:0x22242a,gain:7})),x,.78,z);
    });
    grp.traverse(o=>{if(o.isMesh)o.layers.enable(2)});
    this.garageGroup=grp;
    this.scene.add(grp);
  }
  model(id){
    if(this.data[id])return Promise.resolve(this.data[id])
    if(!this.models.has(id))this.models.set(id,vehicleData(id).then(model=>this.data[id]=model)
      .finally(()=>this.models.delete(id)))
    return this.models.get(id)
  }
  // The compact body of a player chassis is already in the archive and is
  // already fetched for the traffic, so there is nothing to download. It
  // is kept here by chassis number. See car-detail.js for when it is used.
  // The compact body of a player chassis is fetched for the traffic
  // before the first frame, so it is already here. See car-detail.js.
  compactBody(id){return this.trafficData?.[id]?.body??null}
  wantsLow(){return carDetail(this.weak,this.still)}
  async changeCar(id,tint=lineup[id].tint){
    if(!this.data[id])await this.model(id)
    prepareCoachView(this.data[id])
    this.crashes?.reset()
    this.cockpit?.repair?.()
    if(this.car){
      this.crashes?.prepareBodies?.([this.data[id]])
      this.car.removeFromParent()
      this.reflector.removeFromParent()
    }
    // Keep at most one pair per model. Disposing the last owner of the
    // full paint program used to make the driver relink the whole glass
    // and wheel shader during the first frame of every garage change.
    // CrashFX still owns and detaches the per-run deformed shell.
    let pair=this.garage.get(id)
    if(!pair){
      const car=new Motor(this.data[id],this.u,common,tint,this.data[0])
      car.traverse(o=>o.layers.set(2))
      const disc=new T.Mesh(new T.CircleGeometry(4.35,64),new T.MeshBasicMaterial({color:0x05070a,transparent:true,opacity:.5,depthWrite:false}))
      disc.rotation.x=-Math.PI/2;disc.position.y=.03;disc.layers.set(2);disc.renderOrder=-30;disc.visible=false
      const ring=new T.Mesh(new T.RingGeometry(4.26,4.38,64),new T.MeshBasicMaterial({color:0xf5b921,transparent:true,opacity:.65,depthWrite:false}))
      ring.rotation.x=-Math.PI/2;ring.position.y=.04;ring.layers.set(2);ring.renderOrder=-29;ring.visible=false
      car.add(disc,ring);car.turntable=[disc,ring]
      car.renderOrder=-40
      // Match the exact shell projection, but run no paint, light or
      // cabin shader behind the outer skin. The bias accommodates independent
      // depth rounding in the colour program. Dented cars bypass this pass.
      const z=new T.Mesh(car.shell.geometry,new T.ShaderMaterial({
        side:T.DoubleSide,colorWrite:false,uniforms:car.params,
        polygonOffset:true,polygonOffsetFactor:.23,polygonOffsetUnits:8,
        vertexShader:car.material.vertexShader,
        fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
      }))
      z.layers.set(9);z.visible=false;z.renderOrder=-35
      z.name='Shell depth'
      car.shell.add(z)
      car.cover=z
      // The puddle pass only needs a lighter silhouette.
      const reflector=new Motor(this.trafficData[id],this.u,common,tint)
      reflector.traverse(o=>o.layers.set(8))
      reflector.renderOrder=-38
      pair={car,reflector}
      this.garage.set(id,pair)
    }
    this.car=pair.car
    this.reflector=pair.reflector
    this.car.setPaint(tint)
    this.reflector.setPaint(tint)
    this.scene.add(this.car,this.reflector)
    this.trails.reset()
    this.force=true
    this.low=!this.wantsLow()||this.car.compactBody(this.compactBody(id))
  }
  // A weak handset draws its own car with the compact body while it is
  // moving and with the full body the moment it stops. The car itself is
  // never replaced, so the paint, the damage, the wheels and everything
  // the rest of the game holds keep working. Answering true means the
  // picture has changed and the caller must draw again.
  setDevice(weak){
    if(this.weak===!!weak)return false
    this.weak=!!weak
    this.resize()
    return this.applyDetail()
  }
  setRest(still){
    this.still=!!still
    return this.applyDetail()
  }
  applyDetail(){
    const car=this.car
    if(!car)return false
    const body=this.compactBody(car.data.id)
    // The car itself decides. A dented car stays on the full body and
    // says so, and then there is nothing to redraw.
    const want=this.wantsLow()&&!!body
    if(!car.compactBody(want?body:null))return this.low===want?false:!this.wantsLow()
    if(this.low===want)return false
    this.low=want
    return true
  }
  setFidelity(view,scale,mirrorScale,adaptive=false){
    if(view!==this.view){
      this.view=view
      this.nature.view=view
      this.nature.density=view.density
      this.u.sight.value=view.sight
      this.landscape.configure(view)
      this.index=undefined
      this.force=true
    }
    if(!adaptive&&this.adaptive&&this.sunCache.resolution!==view.shadow)this.force=true
    this.adaptive=adaptive
    const {paint:size,atlas}=effectPlan(view,scale,adaptive)
    this.sunCache.resolution=atlas
    if(this.cubeTarget.width!==size){
      this.cubeTarget.setSize(size,size)
      this.probeMark=-Infinity
    }
    this.scale=scale
    this.mirrorScale=mirrorScale
    this.resize()
  }
  resize(exportPixels=0){
    this.width=Math.max(2,this.canvas.clientWidth);this.height=Math.max(2,this.canvas.clientHeight)
    const ratio=this.width/this.height
    this.pixelCap=renderPixelCap(this.view,this.handheld,this.weak)
    const factor=exportPixels?Math.min(4096/Math.max(this.width,this.height),Math.sqrt(exportPixels/(this.width*this.height))):
      screenScale(this.width,this.height,devicePixelRatio,this.scale,this.pixelCap)
    const w=Math.max(2,Math.round(this.width*factor)),h=Math.max(2,Math.round(this.height*factor))
    this.camera.aspect=ratio
    this.camera.updateProjectionMatrix()
    const reconstruct=this.reconstruct!==false&&this.adaptive&&this.view!==profiles[1]&&!exportPixels
    const [outW,outH]=outputExtent(w,h,this.width,this.height,devicePixelRatio,reconstruct)
    if(this.canvas.width!==outW||this.canvas.height!==outH)this.r.setSize(outW,outH,false)
    this.mainTarget.setSize(w,h)
    const {detail:density}=effectPlan(this.view,this.scale,this.adaptive,exportPixels)
    this.optics.resize(w,h,density,outW,outH)
    // Resolve subpixel rails and wires while stopped. During a drive the
    // temporal resolve and the dynamic resolution budget share this work.
    const ms=exportPixels?Math.max(.748,this.mirrorScale):this.mirrorScale
    this.mirrorTex.setSize(Math.max(144,Math.round(ms*w)),Math.max(108,Math.round(ms*h)))
    // A resolution change needs a fresh road mirror. It leaves the actual
    // positions of the sun, probe and vehicle unchanged. Preserve those
    // maps rather than rebuilding the entire cube on the first throttle.
    this.mirrorMark=-Infinity
    this.optics.valid=false
  }
  stream(d,jump=false){
    const c=Math.floor(d/CHUNK)
    if(this.index===c&&!jump)return
    this.index=c
    this.landscape.warm(c)
    const {road,rear}=this.view
    for(const [k,g] of this.chunks)if(k<c-rear||k>c+road){
      this.chunks.delete(k);release(g)
    }
    for(let i=c-rear;i<=c+road;i++)if(!this.chunks.has(i)){
      const g=corridor(i*CHUNK,this.materials,this.landscape.get('road',i))
      this.chunks.set(i,g)
      this.stage.add(g)
      g.updateMatrixWorld(true)
      g.traverse(node=>{node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false})
    }
    this.bands.sync(this.chunks,c,road)
  }
  visible(d,back,ahead){
    for(const [i,g] of this.chunks){
      const offset=i*CHUNK-d
      g.visible=offset<ahead&&offset+CHUNK> -back
      const {panel,farCount,works,worksCount,bankDepth}=g.userData
      if(bankDepth)bankDepth.visible=g.visible&&offset>=-223&&offset<203
      const far=offset>71*this.view.verge||offset< -153*this.view.verge
      if(g.visible&&panel)panel.drawRange.count=far?farCount:Infinity
      if(g.visible&&works){
        const {contour,worksFull}=g.userData
        const distant=contour&&this.adaptive&&this.longRails!==false&&Math.abs(offset)>230&&
          works.boundingSphere.distanceToPoint(this.camera.position)>Math.max(156,this.mainTarget.height*.225)
        works.drawRange.start=distant?worksFull:0
        works.drawRange.count=distant?contour:far?worksCount:worksFull
      }
    }
  }
  setupPost(){
    this.mainTarget=target(1,1,true)
    this.optics=new Optics(this.mainTarget,this.u)
    this.motion=true
  }
  updateCar(s,shutter=false){
    const {d,l,vel}=s
    const a=heading(d)+(s.yaw||0)
    this.car.position.copy(roadPoint(d,l,-.00117*l*l+.009))
    this.car.rotation.set(Math.atan(grade(d)),-a,Math.atan(bank(d)),'YXZ')
    const brake=s.brakeLight??s.brake??0,light=Math.max(this.u.under.value,s.lamps||0,this.u.dusk.value*.62,this.u.rainCloud.value*.895)
    this.car.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    setCoat(this.car.params,s)
    this.car.updateAero?.(s)
    this.car.updateMatrixWorld()
    const buddy=this.reflector
    buddy.position.copy(this.car.position)
    buddy.quaternion.copy(this.car.quaternion)
    buddy.params.paintRGB.value.copy(this.car.params.paintRGB.value)
    buddy.params.coachFinish.value.copy(this.car.params.coachFinish.value)
    buddy.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    buddy.updateMatrixWorld()
    const u=this.u
    u.playerPos.value.copy(this.car.position);u.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
    u.brakePower.value=brake;u.lampsOn.value=light
    u.forest.value=blend(d,forests,76)
  }
  // A second driver has the same bodywork and deformation mesh as the
  // local car. Both can select the same model: their paint, wheel frames,
  // glass and damage must still be independent. Reuse prepared geometry.
  partner(t){
    const id=t.id
    if(!this.data[id]){
      if(!t.requested){
        t.requested=true
        this.model(id).catch(()=>{}) // retain the small model on a failed transfer
      }
      return null
    }
    if(!this.partners.has(id)){
      const own={...this.u,playerPos:{value:new V()},playerDir:{value:new V(0,0,-1)},odometer:{value:t.d}}
      const car=new Motor(this.data[id],own,common,t.tint,this.data[0])
      car.params.surfaceTag.value=.78
      this.partners.set(id,car)
    }
    return this.partners.get(id)
  }
  updateTraffic(s,orbit,shutter=false){
    const cars=this.trafficPool,lights=this.u.cars.value,axes=this.u.axes.value
    const list=s.nearby??[]
    const back=this.look.enabled||this.incident?278:this.camIndex===4?146:26
    const visible=t=>t.active&&Math.abs(t.d-s.d)<278&&(t.d>s.d-back||orbit)
    for(const [t,car] of cars)if(!visible(t)||!list.includes(t)){
      if(car.data.lite)this.standby[car.data.variant??t.id].push(car)
      car.removeFromParent()
      cars.delete(t)
    }
    let count=0
    for(const t of list){
      if(!visible(t))continue
      let car=cars.get(t)
      const partner=t.remote?this.partner(t):null
      if(partner&&car?.data.lite&&!car.panelDamage){
        car.removeFromParent()
        this.standby[t.id].push(car)
        car=null
      }
      if(!car){
        const index=fleetKey(t)
        car=partner||this.standby[index].pop()||new Motor(this.trafficData[index],this.u,common,t.tint)
        car.setPaint(t.tint)
        car.traverse(o=>o.layers.set(5))
        this.scene.add(car)
        cars.set(t,car)
      }
      const a=heading(t.d)+(t.sign<0?Math.PI:0)+t.yaw
      roadPoint(t.d,t.l,-.00117*t.l*t.l+.009,car.position)
      car.rotation.set(Math.atan(grade(t.d))*t.sign,-a,Math.atan(bank(t.d))*t.sign,'YXZ')
      if(!car.data.lite){
        car.params.playerPos.value.copy(car.position)
        car.params.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
        car.params.odometer.value=t.d
        setCoat(car.params,s)
        car.updateAero?.({time:t.time,vel:t.speed,brake:t.brake,ride:t.visualRide})
      }
      car.poseTraffic(t,this.u.lampsOn.value,shutter)
      car.updateMatrixWorld()
      if(count<lights.length){
        this.localCars[count]=car
        lights[count].set(car.position.x,car.position.y,car.position.z,car.params.brake.value)
        axes[count].set(Math.sin(a),0,-Math.cos(a))
        count++
      }
    }
    this.localCars.length=count
    while(count<lights.length)lights[count++].set(1e4,0,1e4,0)
  }
  positionCamera(s,orbit){
    const {d,l,vel}=s
    const cam=this.camera,aspect=cam.aspect
    const v=defaultViews[this.camIndex]
    const glance=this.look.enabled&&!orbit
    const cutaway=!orbit&&!glance&&impactView(s)
    this.incident=!!cutaway
    if(cutaway)orbit=cutaway
    const seated=orbit?.seat?orbit:null
    if(this.garageGroup){
      this._indoor=!!orbit?.indoor
      if(orbit?.indoor){
        if(!this._outSaved){this._outSaved=new Map();for(const c of this.scene.children)if(c!==this.car&&c!==this.garageGroup)this._outSaved.set(c,c.visible)}
        for(const c of this.scene.children)if(c!==this.car&&c!==this.garageGroup)c.visible=false
        this.garageGroup.visible=true
        this.garageGroup.position.set(this.car.position.x,this.car.position.y-.02,this.car.position.z)
        this.garageGroup.rotation.y=this.car.rotation.y
      }else if(this._outSaved){
        for(const [c,v] of this._outSaved)c.visible=v
        this._outSaved=null;this.garageGroup.visible=false
      }
    }
    if(this.homeGroup){
      this.homeGroup.visible=!!orbit?.home
      if(orbit?.home){
        this.homeGroup.position.set(this.car.position.x,this.car.position.y-.35,this.car.position.z)
        this.homeGroup.rotation.y=this.car.rotation.y
      }
    }
    const driving=!!seated||this.camIndex===4&&!orbit&&!this.look.rear
    cam.near=driving?.077:.222
    const g=grade(d)
    const a=heading(d)
    const speed=smooth(2,70,Math.abs(vel))
    const relAspect=clamp(1.57/aspect,1,2.4)
    if(cam.view?.enabled)cam.clearViewOffset()
    if(orbit&&!seated){
      orbitCamera(cam,s,this.car.position,orbit)
    }else if(glance&&!driving){
      this.look.position(cam,s,this.car.position,this.camIndex)
    }else{
      const look=this.camIndex>=2
      const lead=heading(d+12+speed*8)-a
      const rot=a+(s.camYaw??s.yaw??0)*(look?.87:.42)
      const z=v.z+(look?0:(relAspect-1)*1.13+speed*.28)
      const y=v.y+(!look?(relAspect-1)*.52:0)
      const da=rot+(look?.04:.196)*lead
      cam.position.copy(this.car.position)
      cam.position.x-=Math.sin(rot)*z
      cam.position.z+=Math.cos(rot)*z
      cam.position.y+=y-g*z+(s.shake||0)
      cam.fov=v.fov+(relAspect-1)*(look?8:14)+speed*6
      cam.rotation.set(Math.atan(g)-v.tilt+(s.pitch||0)*.32,-da,(s.camRoll||0)+bank(d)*.48,'YXZ')
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    this.u.eyePos.value.copy(cam.position)
    this.car.visible=!driving&&(!!orbit||glance||this.camIndex<3)
    this.cockpit.root.visible=driving
    if(this.car.turntable)for(const m of this.car.turntable)m.visible=!!orbit?.garage
    if(driving)this.cockpit.update(s,cam,this.car,seated,glance?this.look.angle:0)
  }
  shadow(plan){
    const u=this.u,c=this.shadowCamera
    this.shadowTex=plan.target
    if(plan.first){
      const center=roadPoint(plan.anchor+28,0,3.8)
      const dir=u.sun.value.clone()
      dir.y=mix(.537,.354,u.dusk.value)
      c.position.copy(center).addScaledVector(dir,116)
      c.lookAt(center);c.updateMatrixWorld()
      snapShadow(c,this.shadowTex.width,this.shadowTex.height)
      plan.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    }
    const old=this.scene.overrideMaterial,now=u.clock.value
    this.scene.overrideMaterial=this.shadowDepth
    this.sky.visible=false
    u.clock.value=plan.phase
    this.r.setRenderTarget(this.shadowTex)
    this.visible(plan.anchor,77,162)
    c.layers.set(0)
    this.r.render(this.scene,c)
    c.layers.set(3)
    this.nature.selectPass(3)
    this.scene.overrideMaterial=this.nature.depth
    this.r.autoClear=false
    this.r.render(this.scene,c)
    this.r.autoClear=true
    u.clock.value=now
    this.scene.overrideMaterial=old
    this.sky.visible=true
    if(plan.complete(u))this.lightMark=plan.anchor
  }
  reflections(d){
    this.u.passId.value=2
    this.visible(d,106,144)
    const cube=this.cubeCam
    cube.position.copy(this.car.position);cube.position.y+=1.224
    this.nature.selectPass(2)
    if(this.force||Math.abs(this.probeMark-d)>10){
      cube.update(this.r,this.scene)
      this.nextFace=0
    }else{
      const k=[2,4,0,5,2,1,4,3][this.nextFace]
      cube.updateMatrixWorld()
      this.r.setRenderTarget(this.cubeTarget,k)
      this.r.render(this.scene,cube.children[k])
      this.nextFace=(this.nextFace+1)%8
    }
    this.probeMark=d
    this.u.passId.value=0
  }
  mirror(d){
    const u=this.u,cam=this.camera,c=this.mirrorCamera
    const dir=new V(Math.sin(heading(d)),0,-Math.cos(heading(d)))
    const lateral=new V(-dir.z,0,dir.x)
    const normal=new V(0,1,0).addScaledVector(dir,-grade(d)).addScaledVector(lateral,-bank(d)).normalize()
    const plane=roadPoint(d)
    const h=cam.position.clone().sub(plane).dot(normal)
    c.position.copy(cam.position).addScaledVector(normal,-2*h)
    c.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(normal)
    c.lookAt(cam.getWorldDirection(new V()).reflect(normal).add(c.position))
    c.fov=cam.fov+4;c.aspect=cam.aspect;c.near=cam.near;c.far=cam.far
    c.view=cam.view
    c.updateProjectionMatrix();c.updateMatrixWorld()
    u.mirrorVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    u.passId.value=1
    this.visible(d,this.look.enabled||this.incident?267:this.cockpit.root.visible?155:79,267)
    this.nature.selectPass(1)
    const target=this.mirrorTex
    const rows=this.adaptive&&this.reflectionCrop!==false&&!this.look.enabled&&!this.incident?
      reflectionBand(this.chunks,u.mirrorVP.value,target.height):target.height
    target.scissor.set(0,0,target.width,rows)
    target.scissorTest=rows!==target.height
    this.r.setRenderTarget(target)
    this.r.render(this.scene,c)
    u.passId.value=0
  }
  // Reuse the same simulation instant, shadow map, mirrors and world
  // transforms for subsequent samples at rest or in Photo.
  refine(s,sample){
    this.r.info.reset()
    this.lens.sample(this.camera,sample)
    if(this.cockpit.root.visible&&this.lens.radius)this.cockpit.moveEye(this.camera)
    this.u.eyePos.value.copy(this.camera.position)
    this.optics.expose(this.camera,this.car,s.time,false,true,false,sample,this.lens)
    this.r.setRenderTarget(this.mainTarget)
    this.r.render(this.scene,this.camera)
    this.optics.finish(this.r)
  }
  draw(s,time,orbit,still=false){
    this.r.info.reset()
    const d=s.d
    this.stream(d)
    this.barriers.apply(s.rails,this.chunks,this.index)
    this.rig.update(d,time)
    this.u.timedRun.value=Number(!!(s.racing||s.competing))
    this.forte.update(d,time)
    this.cascade.update(d,this.nature.density)
    this.observatory.update(d,time)
    this.timing.update(s)
    this.porto.update(d,time)
    this.wings.update(d,time)
    this.villages.update(d)
    this.funivia.update(d,time)
    this.stella.update(d,time)
    const shutter=this.motion&&!still&&!orbit
    this.updateCar(s,shutter)
    this.cockpit.depthEnabled=this.cabinDepth!==false&&this.adaptive&&!still&&!orbit
    this.positionCamera(s,orbit)
    this.lens.set(this.camera,this.car,orbit,this.cockpit)
    this.updateTraffic(s,orbit,shutter)
    this.rival.update(s,orbit,this.look.rear)
    this.precipitation.update(s,this.camera,this.mainTarget.height)
    this.leaves.update(s,this.camera.position)
    this.trails.update(s,this.car,this.trafficPool)
    this.crashes.update(s,this.car,this.trafficLookup)
    this.lampGlass.update(this.car,s,!this.cockpit.root.visible&&!this.crashes.player?.damaged)
    collectLamps(this.u.lampOutput.value,this.car,this.localCars,this.reflector)
    this.scene.updateMatrixWorld()
    const around=!!orbit||this.look.enabled||this.incident
    this.crinale.update(d,this.view,around)
    this.bridges.update(d,this.view,around)
    this.tunnels.update(d,this.view,around)
    this.nature.populate(d,this.force,around,this.cockpit.root.visible,this.camera)
    this.soil.update(this.landscape,d)
    this.ivy.update(this.nature,d,around)
    this.sprigs.update(this.nature,around,this.force)
    this.understory.update(this.nature,around,this.force,this.camera)
    this.riva.update(this.nature,around,this.force,this.camera)
    const request=this.sunCache.begin(d,this.lightMark,this.scale,this.u.clock.value,this.force,still||!!orbit)
    this.sunCache.advance(this.u,d,this.u.clock.value,!!request)
    if(request)this.shadow(request)
    this.basin.update(this.r,this.camera,this.force||this.prevView!==this.camIndex,!!orbit,this.view)
    // Puddles keep their world-space projection between refreshes.
    // Always refresh on cuts and every time the viewpoint changes abruptly.
    const reframe=this.force||this.prevView!==this.camIndex||!!orbit!==this.hadOrbit||
      this.look.cut||this.incident!==this.wasIncident||this.camIndex>=2&&this.look.enabled!==this.wasLooking
    const skip=this.scale<.932&&!reframe&&!orbit&&time>0
    const moving=this.adaptive&&skip&&this.scale<.842&&this.interleave!==false
    const schedule=reflectionSchedule(this.frame,skip,moving,!!request,
      Math.abs(this.mirrorMark-d),Math.abs(s.yaw-this.mirrorYaw),Math.abs(this.probeMark-d),
      this.frame-this.roadFrame,this.frame-this.paintFrame,this.weak)
    // A weak handset gives up both extra renders. mirrorScale is zero
    // exactly when that has been decided, in pixelBudget, so the two
    // cannot disagree about what is being drawn.
    const extra=this.mirrorScale>0
    if(extra&&(this.force||schedule&2)){
      this.reflections(d)
      this.paintFrame=this.frame
    }
    if(extra&&(reframe||(schedule&1)&&this.u.damp.value>.001)){
      this.roadFrame=this.frame
      this.mirror(d)
      this.mirrorMark=d
      this.mirrorYaw=s.yaw
    }
    this.hadOrbit=!!orbit
    this.wasLooking=this.look.enabled
    this.wasIncident=this.incident
    if(this.cockpit.root.visible){
      this.visible(d,165,102)
      this.nature.selectPass(1)
      this.cockpit.reflect(this.r,this.scene,s,this.car,reframe)
      // Auto's zero is a request for the adaptive atlas, not unlit trim.
      const sunWidth=this.view.shadow||this.shadowTex?.width||0
      this.cockpit.sunMap.update(this.r,moving?Math.min(2048,sunWidth):sunWidth,!!orbit,reframe,moving)
    }
    this.nature.selectPass(0)
    this.optics.expose(this.camera,this.car,time,reframe,still||!!orbit||time===0,this.motion,0,this.lens)
    this.prevView=this.camIndex
    this.force=false
    this.visible(d,around?this.view.back:74,this.view.ahead)
    if(this._indoor)for(const c of this.scene.children)if(c!==this.car&&c!==this.garageGroup)c.visible=false
    this.r.setRenderTarget(this.mainTarget)
    const restore=beginCoachView(this.car,this.camera,!around&&this.camIndex<2&&!still,this.crashes.player)
    const cover=this.car.cover
    if(cover){
      cover.geometry=this.car.shell.geometry
      cover.visible=!!(this.bodyDepth!==false&&restore)&&!this.car.compact
    }
    const combined=this.mergeStrips!==false&&this.adaptive&&!around&&!still
    if(combined)this.bands.begin(this.camera)
    try{
      this.r.render(this.scene,this.camera)
    }finally{
      if(combined)this.bands.end()
      restore?.()
      if(cover)cover.visible=false
    }
    this.optics.finish(this.r)
    this.frame++
  }
}
