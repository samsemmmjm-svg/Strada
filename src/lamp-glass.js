import * as T from 'three'
import {binary} from './asset.js'
import {common} from './light.js'

// Keep the cover separate from the opaque optical stack. The actual
// projectors stay visible through the hardcoat, including their parallax.
const vertexShader=/*glsl*/`
attribute vec4 lensFinish;
attribute float lensLook;
varying vec3 vSurface,vView,vLocal;
varying vec4 vGlass;
void main(){
  vec4 eye=modelViewMatrix*vec4(position,1.);
  vView=-eye.xyz*mat3(viewMatrix);
  vSurface=mat3(modelMatrix)*normal;
  vLocal=position;
  vGlass=lensFinish/vec4(255.,255.,1.,255.);
  vGlass.z=lensLook;
  gl_Position=projectionMatrix*eye;
}`

const fragmentShader=common+/*glsl*/`
uniform samplerCube probe;
uniform sampler2D beads;
uniform vec3 tunnelHue;
uniform float odometer,lensMoisture;
varying vec3 vSurface,vView,vLocal;
varying vec4 vGlass;
void main(){
  vec3 V=normalize(vView),N=normalize(vSurface);
  vec3 P=cameraPosition-vView;
  float seal=vGlass.x,edge=vGlass.y,kind=vGlass.z,shoulder=vGlass.w;
  float rear=step(2.5,kind),classic=step(3.5,kind)+1.-step(.4,abs(kind-2.));
  // The lens data is in metres. Map the sloped forward domes in a
  // diagonal plane instead of stretching the drops across the crowns.
  vec2 pane=vLocal.xy;
  if(kind<1.5)pane.y=dot(vLocal.yz,vec2(.694,.72));
  vec4 bead=texture2D(beads,pane*.899,-.096);
  float water=lensMoisture*smoothstep(.103,.69,bead.b)*(.527+.238*N.y);
  vec3 T=normalize(cross(N,abs(N.y)<.8?vec3(0,1,0):vec3(0,0,1)));
  vec3 B=cross(N,T);
  vec2 slope=(bead.rg-.5)*water*1.35;

  // Fine upright flutes on a sealed-beam cassette, concentric steps on
  // the round tail lenses. Fade them into the finish below pixel scale.
  float x=abs(vLocal.x);
  float c=x<.6?.486:.713;
  float u=c/.894;
  vec2 radial=vec2(x-c,vLocal.y-.663-.013*(.78*u*u+.22*pow(u,8.)));
  float phase=mix(x*149.,length(radial)*267.,rear);
  float ripple=classic*(1.-smoothstep(.162,.485,fwidth(phase)))*sin(phase*6.2831853);
  slope+=mix(vec2(1.,0.),radial/max(.005,length(radial)),rear)
         *ripple*(.003+.036*shoulder);
  N=normalize(N+slope.x*T+slope.y*B);
  vec3 R=reflect(-V,N);
  float nv=sat(dot(N,V)),f=sq(sq(1.-nv))*(1.-nv);
  // Match the projected reflection volume of the surrounding clearcoat.
  vec3 delta=P-playerPos-vec3(0.,1.224,0.);
  vec3 reach=(vec3(9.2,12.7,14.)-sign(R)*delta)/max(vec3(.003),abs(R));
  vec3 ref=R*max(3.,min(reach.x,min(reach.y,reach.z)))+.72*delta;
  vec3 reflection=textureCube(probe,ref,.113+seal*2.7).rgb;
  reflection=max(vec3(.0),(reflection-.192)*1.23+.188);
  if(under>.01){
    vec3 spot=P+R*((6.28+playerPos.y-P.y)/max(.035,R.y));
    float lateral=abs(dot(spot-playerPos,vec3(-playerDir.z,0.,playerDir.x)));
    float station=odometer+dot(spot-playerPos,playerDir);
    float gap=max(0.,abs(mod(station,8.)-4.)-1.);
    reflection+=tunnelHue*under*smoothstep(.11,.384,R.y)
      *exp(-abs(lateral-2.42)*2.454-gap*1.477)*1.53;
  }
  vec3 H=safeNorm(V+sun);
  float nh=sat(dot(N,H));
  vec3 span=fwidth(N);
  float focus=1./(1.+146.*dot(span,span));
  float glint=focus*pow(nh,1840.*focus)+.056*pow(nh,132.);
  if(glint>.0004)glint*=surfaceLight(P,N);
  vec3 spectral=mix(vec3(.939,.987,1.),vec3(.902,.926,1.),f);
  spectral=mix(spectral,vec3(1.,.959,.913),classic*.52);
  // Premultiplied intensity permits a bright pin highlight without
  // whitening the transmitted light pipes. The smoked rear cover has
  // slightly higher absorption, especially around the perimeter.
  float front=1.-rear;
  float coat=(.093+.023*front+.458*f+.067*shoulder+.201*edge+(.213-.071*front)*water)
             *(1.-.249*rear);
  float absorption=.018+.024*rear+.029*shoulder;
  float alpha=coat+(1.-coat)*absorption;
  vec3 color=spectral*(reflection*coat+keyLight*glint*(.842+.69*water));
  color+=vec3(.078,.106,.145)*(edge+.083*shoulder+.067*water);
  // The internal return catches a thin line of skylight along the
  // curved front cover. Keep the projector axes and rear blades clear.
  float rim=front*f*(.226+.774*f)*(1.-.56*under);
  color+=vec3(.235,.307,.376)*rim*(.352+.391*sat(N.y)+.465*reflection.g);
  vec3 bond=vec3(.016,.022,.028)+reflection*(.071+.176*f);
  gl_FragColor=vec4(mix(color,bond,seal),mix(alpha,.977,seal));
}`

// Which of the two front cover looks each car built after the original
// three should wear: a plain modern hardcoat, or the fluted classic one
// that suits sealed beams and round tail lamps.
function vintageFront(){return {3:1,4:1,5:2,6:2}}

// The Veloce 94 and the Folgore 91 are laid into a steeply raked wing, and
// the generator in art/lampglass.py cannot yet hold their covers inside the
// clearance the contract allows: tests/lamp-glass.test.js measures the cap
// standing 184 and 211 millimetres off the lamp where 180 is the limit.
// On the car that reads as a black rectangle standing proud of each
// headlamp, which is far worse than no cover at all, and the headlamp
// underneath is properly modelled without it. So those two go without until
// the moulding is solved. This is a stop, not a fix.
const MISSHAPEN=new Set([3,4])


function covers(buffer){
  if(buffer.byteLength<4||new DataView(buffer).getUint32(0,true)!==0x31474c56)
    throw Error('Invalid lamp cover packet')
  // One block per model file, in the same order as the lineup.
  const out=[]
  let at=4
  while(at<buffer.byteLength){
    const [n,count,split]=new Uint32Array(buffer,at,3)
    at+=12
    if(n<3||!split||split>=count||count%3||split%3||at+n*16+count*2>buffer.byteLength)
      throw Error('Invalid lamp geometry')
    const shorts=new Int16Array(buffer,at,8*n),bytes=new Uint8Array(buffer,at,16*n)
    const position=new Float32Array(3*n),normal=new Int16Array(3*n),finish=new Uint8Array(4*n)
    for(let i=0;i<n;i++){
      for(let j=0;j<3;j++){
        position[i*3+j]=shorts[i*8+j]/12000
        normal[i*3+j]=shorts[i*8+3+j]
      }
      for(let j=0;j<4;j++)finish[i*4+j]=bytes[i*16+12+j]
    }
    at+=n*16
    const index=new Uint16Array(buffer,at,count)
    // The finish byte carries the car id on a front cover and three or
    // four on a rear one. The shader reads the same byte to decide whether
    // it is drawing a clear front cover or a smoked rear lens, and it calls
    // anything from 2.5 up rear. That held while the fleet was three cars;
    // once the lineup grew, the Veloce's front covers were read as smoked
    // rear lenses and came out as black plates across the nose. Translate
    // the stored id into the look the cover should have, and leave the
    // three original cars untouched.
    const front=vintageFront()
    const look=new Float32Array(n)
    const rearVertex=new Uint8Array(n)
    for(let t=0;t<count;t+=3)if(t>=split){
      rearVertex[index[t]]=1;rearVertex[index[t+1]]=1;rearVertex[index[t+2]]=1
    }
    for(let i=0;i<n;i++){
      const stored=finish[i*4+2]
      look[i]=(!rearVertex[i]&&stored>2)?(front[stored]??1):stored
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(position,3))
    geometry.setAttribute('normal',new T.BufferAttribute(normal,3,true))
    geometry.setAttribute('lensFinish',new T.BufferAttribute(finish,4))
    geometry.setAttribute('lensLook',new T.BufferAttribute(look,1))
    geometry.setIndex(new T.BufferAttribute(index,1))
    geometry.computeBoundingSphere()
    geometry.userData.front=split
    out.push(geometry)
    at+=count*2
    if(out.length>32)throw Error('Unexpected lamp cover data')
  }
  return out
}

export async function loadLampGlass(u){
  const res=await binary('./models/lampglass.bin')
  if(!res.ok)throw Error('Lamp covers unavailable')
  const glass=covers(await res.arrayBuffer())
  // Preserve the destination alpha. It carries the original body/LED
  // mask for temporal reconstruction, bloom and the shutter pass.
  const moisture={value:0}
  const material=new T.ShaderMaterial({
    name:'Verona · lens hardcoat',uniforms:{...u,lensMoisture:moisture},
    vertexShader,fragmentShader,transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  })
  const root=new T.Group(),mesh=new T.Mesh(glass[0],material)
  root.name='Verona · lamp covers'
  root.layers.set(2)
  root.matrixAutoUpdate=false
  root.visible=false
  root.renderOrder=-39
  mesh.layers.set(2)
  root.add(mesh)
  const eye=new T.Vector3(),inverse=new T.Matrix4()
  function update(car,s,visible=true){
    const geometry=MISSHAPEN.has(car.data.id)?null:glass[car.data.id]
    root.visible=!!(visible&&geometry&&!car.data.lite&&car.visible&&car.shell.visible&&
      !s.wrecked&&!car.panelDamage?.damaged&&!(s.damage>0||s.bodyWear>0))
    if(!root.visible)return
    mesh.geometry=geometry
    root.matrix.copy(car.shell.matrixWorld)
    root.matrixWorldNeedsUpdate=true
    moisture.value=car.params.coatState?.value.x??s.wetness??0
    const split=geometry.userData.front,count=geometry.index.count
    // In a conventional chase view the cabin hides the front lamps.
    // Keep the entire set for a wide, elevated or oblique camera.
    if(u.eyePos)eye.copy(u.eyePos.value).applyMatrix4(inverse.copy(root.matrix).invert())
    const chase=eye.z>3&&Math.abs(eye.x)<.22*eye.z&&eye.y<.51*eye.z
    geometry.setDrawRange(chase?split:0,chase?count-split:count)
  }
  return {root,update,dispose(){
    root.removeFromParent()
    for(const g of glass)g.dispose()
    material.dispose()
  }}
}
