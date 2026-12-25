// Pure geometry analysis shared by the vehicle damage worker and the
// synchronous fallback. Keep the payload free of renderer dependencies.
const {abs,min,max}=Math

// The mirror casings, chrome and indicators are joined as a sequence
// between the window sill and the stem. Bounds deliberately exclude the
// stem. Coordinates are Y-up, +Z aft.
//
// The mirror is found by a bounding box in space, which only works while
// each chassis keeps its mirror inside the box drawn for it. Three of the
// seven did. The four added afterwards carry the same 672-vertex sequence
// on each side at their own height and reach, and their boxes were copied
// from a neighbouring car, so the Veloce, the Folgore and the Serpe never
// folded or shed a mirror at all, and the Leone lost its number plate with
// it. Each row below is the box measured on that car's own STR1 body: the
// casing outboard of the swept arm, four millimetres of clearance on every
// face so a re-export that drifts by a millimetre or two still fits, and the
// inboard face is placed where the swept arm leaves the casing rather than
// wherever the arm happens to narrowest, because on the Veloce, the Folgore
// and the Leone the arm narrows inside the casing itself and a box drawn
// there takes only the outer third of the mirror. The
// arms and the number plate are found by their own rules and are unchanged.
const housings=[
  [.860,.894,1.036,-.538,-.323],[.875,.873,1.006,-.623,-.410],
  [.827,.876,1.024,-.459,-.247],[.872,.888,1.018,-.562,-.353],
  [.902,.810,.934,-.596,-.387],[.813,.868,1.081,-.512,-.303],
  [.850,.760,.975,-.482,-.273]
]

// Identify self-contained components against pristine vertex data. Never
// assume a particular triangle number or touch a shared body index. If a
// new mesh welds a component to its parent, leave the component attached.
export function measureParts({rest,idx,ids,variant}){
  const box=housings[variant]
  if(!box)return []
  const [x0,y0,y1,z0,z1]=box
  const ranges=[null,null,null]
  let cy=0,cz=0,n=0
  for(let i=0,j=0;i<ids.length;i+=2,j+=3){
    if(ids[i]!==12||rest[j+2]<1.8||abs(rest[j])>.31||rest[j+1]>.58)continue
    cy+=rest[j+1];cz+=rest[j+2];n++
  }
  cy/=n||1;cz/=n||1
  const height=variant>=3?.092:.073
  let last=-1,first=0,country=false
  for(let i=0,j=0;i<=rest.length/3;i++,j+=3){
    const x=rest[j],y=rest[j+1],z=rest[j+2]
    let slot=-1
    if(abs(x)>x0&&y>=y0&&y<=y1&&z>=z0&&z<=z1)slot=x<0?0:1
    else if(abs(x)<=.281&&abs(y-cy)<height&&z>=cz-.049&&z<cz+.014)slot=2
    if(last!==slot){
      if(last>=0&&(last!==2||country)&&i-first>(ranges[last]?.length??36)){
        ranges[last]={start:first,end:i,length:i-first,triangles:[]}
      }
      first=i;last=slot;country=false
    }
    if(ids[2*i]===12)country=true
  }
  // Determine ownership for all three pieces together. Most triangles
  // are shell geometry and need only one byte lookup on the first pass.
  const owner=new Uint8Array(rest.length/3)
  for(let i=0;i<3;i++){
    const range=ranges[i]
    if(!range)continue
    owner.fill(i+1,range.start,range.end)
    range.low=Infinity;range.high=-Infinity
  }
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],k=owner[a]
    if(!k)continue
    const b=idx[i+1],c=idx[i+2]
    if(owner[b]!==k||owner[c]!==k)continue
    const range=ranges[k-1]
    range.low=min(range.low,a,b,c);range.high=max(range.high,a,b,c)
    range.triangles.push(i)
  }
  // An adjacent mount may share the same bounding box. Ignore peripheral
  // vertices which did not form a complete triangle, then veto any piece
  // still welded to the shell or to another independently moving piece.
  for(let i=0;i<3;i++){
    const range=ranges[i]
    if(!range)continue
    if(range.triangles.length<=40){
      owner.fill(0,range.start,range.end)
      ranges[i]=null
    }else{
      owner.fill(0,range.start,range.low)
      owner.fill(0,range.high+1,range.end)
    }
  }
  for(let i=0;i<idx.length;i+=3){
    const a=owner[idx[i]],b=owner[idx[i+1]],c=owner[idx[i+2]]
    if(a===b&&b===c)continue
    if(a)ranges[a-1]=null
    if(b)ranges[b-1]=null
    if(c)ranges[c-1]=null
  }
  for(const [slot,range] of ranges.entries()){
    if(!range)continue
    const {low,high}=range
    let left=Infinity,top=-Infinity,right=-Infinity,bottom=Infinity,front=Infinity,back=-Infinity
    for(let i=low;i<=high;i++){
      const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2]
      left=min(left,x);right=max(right,x)
      bottom=min(bottom,y);top=max(top,y)
      front=min(front,z);back=max(back,z)
    }
    const plate=slot===2
    if(right-left<(plate?.48:.151)||top-bottom<.083||back-front<.014){
      ranges[slot]=null
      continue
    }
    ranges[slot]={
      slot,start:low,end:high+1,side:plate?0:slot===0?-1:1,
      center:[(left+right)*.5,(bottom+top)*.5,(front+back)*.5],
      half:[(right-left)*.5,(top-bottom)*.5,(back-front)*.5],
      triangles:new Uint32Array(range.triangles)
    }
  }
  return ranges
}
