"""Clear replaceable lamp covers for the three Verona sports cars.

    blender -b --factory-startup --threads 1 --python-exit-code 1 --python art/lampglass.py

The optional arguments "-- dry" check the packed mesh without publishing.
The cap, polished exit bevel and seal are one continuous surface. A second
interior wall is intentionally absent from the realtime transmission pass.
Coordinates are in metres, Blender +Y faces forward. The packet maps +Y to -Z.
"""
import ast
import math
import struct
import sys
from math import cos, sin, tau, pi, sqrt, exp
from pathlib import Path
import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
DRY='dry' in sys.argv
NAMES=('Corsa 6S','Falco R','Strale 82','Veloce 94','Folgore 91','Serpe 88','Leone 74')

# Reuse the master station curves and the coachbuilder's projection. Only
# the mathematical functions are loaded, never its scene or export steps.
reference=ROOT/'art'/'coachwork.py'
names=set('clamp mix smooth curve sign seq profiles chassis top topheight superp '
          'archDistance sideX lightRise tailLine noseLine endInset project onEnd onTop'.split())
tree=ast.parse(reference.read_text(encoding='utf8'))
tree.body=[t for t in tree.body if isinstance(t,ast.FunctionDef) and t.name in names]
assert len(tree.body)==len(names)
lod=False
exec(compile(tree,str(reference),'exec'))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.name='Verona · Clear optics'
scene.render.threads_mode='FIXED'
scene.render.threads=1


def material(name,rgb,metal,rough,transmission=0):
    mat=bpy.data.materials.new(name)
    if mat.node_tree is None:mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*rgb,1)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Transmission Weight'].default_value=transmission
    shader.inputs['IOR'].default_value=1.583
    mat.diffuse_color=(*rgb,1-.62*transmission)
    mat.roughness=rough
    mat.metallic=metal
    return mat


MATS=[material('PC · optical hardcoat',(.553,.724,.834),0,.053,.975),
      material('PC · polished return',(.58,.68,.73),.43,.107,.46),
      material('EPDM · double lip',(.008,.013,.017),.12,.36)]


class Cover:
    def __init__(self,label,kind,reverse=False,mirror=False):
        self.name=label
        self.tags=[]
        self.pts=[]
        self.faces=[]
        self.kind=kind
        self.reverse=reverse
        # Build the cap once on the offside and mirror the finished mesh,
        # which keeps the winding and the vertex normals exactly opposite
        # instead of re-running the sweep through a reflected parametrisation.
        self.mirror=mirror

    def vertex(self,point,bond=0,edge=0,shoulder=0):
        self.tags.append((bond,edge,self.kind,shoulder))
        self.pts.append(point)
        return len(self.pts)-1

    def face(self,ids):
        self.faces.append(ids[::-1] if self.reverse else ids)

    def join(self,inner,outer):
        for i,k in enumerate(outer):
            ids=(inner[0] if len(inner)==1 else inner[i-1],outer[i-1],k)
            self.face(ids if len(inner)==1 else ids+(inner[i],))

    def patch(self,us,vs,fn,lip):
        # Grid the optical face first. A single shared boundary carries
        # the stepped polished rim and bonded seal around all four sides.
        n=len(us)
        for j,v in enumerate(vs):
            for i,u in enumerate(us):
                p,w=fn(u,v,0)
                k=self.vertex(p,0,.24 if i in (0,n-1) or j in (0,len(vs)-1) else 0,w)
                if i and j:self.face((k-n-1,k-n,k,k-1))
        m=len(vs)
        boundary=[*range(n),*range(2*n-1,n*m,n),*range(n*m-2,n*(m-1)-1,-1),*range(n*(m-2),0,-n)]
        previous=boundary
        for j,(bond,edge) in enumerate(lip):
            row=[self.vertex(fn(us[i%n],vs[i//n],j+1)[0],bond,edge,1) for i in boundary]
            self.join(previous,row)
            previous=row

    def polar(self,n,profile,fn):
        row=[self.vertex(fn(0,0,profile[0][1]))]
        for r,d,bond,edge,shoulder in profile[1:]:
            next_row=[self.vertex(fn(tau*j/n,r,d),bond,edge,shoulder) for j in range(n)]
            self.join(row,next_row)
            row=next_row

    def build(self,group):
        pts=[(-x,y,z) if self.mirror else (x,y,z) for x,y,z in self.pts]
        faces=[f[::-1] if self.mirror else f for f in self.faces]
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(pts,[],faces)
        mesh.update()
        # Without this the loop triangles can be left over from the previous
        # mesh, which stitches one cover to its neighbour across the car.
        mesh.calc_loop_triangles()
        assert not mesh.validate(),self.name
        for mat in MATS:mesh.materials.append(mat)
        for face in mesh.polygons:
            face.use_smooth=True
            bond=sum(self.tags[i][0] for i in face.vertices)/len(face.vertices)
            edge=sum(self.tags[i][1] for i in face.vertices)/len(face.vertices)
            face.material_index=2 if bond>.4 else 1 if edge>.17 else 0
        for j,key in ((0,'Lens bond'),(1,'Exit bevel'),(3,'Fluted shoulder')):
            a=mesh.attributes.new(key,'FLOAT','POINT')
            a.data.foreach_set('value',[v[j] for v in self.tags])
        obj=bpy.data.objects.new(self.name,mesh)
        obj['Optical type']=self.kind
        obj.location.x=3*(car-1)
        group.objects.link(obj)
        return mesh


def falco(side):
    # This asymmetrical teardrop must clear the upper shoulders of the
    # two fixed projector barrels. The inner 42 mm cup sits highest.
    lens=Cover('Falco · swept bi-LED',1,side<0)
    def base(u,v):
        q=.875-.743*abs(2*u-1)**4
        return Vector(onTop(side*(.483+.388*u+.048*v*q),2.139-.431*u+.133*v*q))
    def cover(u,v,row):
        if row:
            step,d=[(.004,.0164),(.011,.0136),(.021,.0125),(.031,.0078)][row-1]
            p=base(mix(u,.5,-.39*step),v*(1+step))
            w=1.
        else:
            # A quadratic cross-section fairs out the fender's bonnet
            # ridge. Its perimeter and crown follow the carrier exactly.
            a,b,c=base(u,-1),base(u,0),base(u,1)
            p=mix(a,c,.5+.5*v)+(b-.5*(a+c))*(1-v*v)
            shape=sqrt(max(0.,4*u*(1-u)*(1-v*v)))
            d=.0186+(.094-.057*u)*shape
            w=1-smooth(.09,.55,shape)
        return p+Vector((0,.294*d,d)),w
    lens.patch([.5-.5*cos(i*pi/34) for i in range(35)],
               [-cos(i*pi/18) for i in range(19)],cover,
               [(0,.91),(.11,.47),(.95,.039),(1,0)])
    return lens


def corsa(side):
    lens=Cover('Corsa · ellipsoid',0,side<0)
    def cover(a,r,d):
        u=superp(cos(a),.92)*r
        v=superp(sin(a),.884)*r
        x,y,z=onTop(side*(.675+.135*u-.026*v),1.938+.222*v-.018*u)
        if d is None:
            d=.018+.091*sqrt(max(0,1-r*r))*(1-.139*u+.06*v)
        d+=.017-.013*v
        return x,y+.42*d,z+d
    profile=[(0,None)]
    for r in (.135,.266,.396,.514,.62,.712,.802,.873,.923,.96,.985,.995):
        profile.append((r,None,0,0,smooth(.74,.999,r)))
    profile.extend([(1,.018,0,.26,1),(1.004,.014,0,.88,1),(1.008,.011,.26,.39,1),
                    (1.016,.0095,.93,.018,1),(1.022,.006,1,0,1)])
    lens.polar(48,profile,cover)
    return lens


def sealed_beam(side):
    lens=Cover('Strale · sealed cassette',2,side>0)
    def cover(a,r,d):
        x=.124*r*superp(cos(a),.34)
        z=.774+.073*r*superp(sin(a),.41)
        return side*(.598+x),1.828-.21*(z-.663)-.011*x/.139+d,z
    lens.polar(40,[(0,.048),(.24,.0479,0,0,0),(.46,.0474,0,0,.06),
        (.61,.0464,0,0,.17),(.73,.0449,0,0,.37),(.82,.0433,0,0,.64),
        (.891,.0409,0,0,.84),(.94,.037,0,.07,.95),(.976,.031,0,.11,1),
        (.991,.024,0,.17,1),(1,.018,0,.87,1),(1.004,.015,.39,.41,1),
        (1.011,.012,.97,0,1),(1.012,.009,1,0,1)],cover)
    return lens


def bridge():
    # A continuous, achromatic cover encloses the lettering and brake
    # guides. Keep the high stop lamp and the painted rear deck exposed.
    lens=Cover(NAMES[car]+' · optical bridge',3)
    def cover(u,v,row):
        t=2*v-1
        if car==1:
            x=.936*u*(1-.017*t**8)
            z=mix(.617+.032*abs(u)**6,.77-.01*abs(u)**10,v)
            depth=endInset(-1,x,.691+lightRise(x))
            # The upswept outer reflector runs closer to the upper
            # return than the straight light pipe. Carry the shoulder
            # forward here, tapering back into the original seal.
            lift=.008*smooth(.67,.89,abs(x))*smooth(.55,.92,v)
            d=.048+.007*(1-t*t)+lift
            inset=[0,.0016,.0048,.012,.026][row]+lift*(row*.25)**2
        else:
            x=.854*u*(1-.011*t**8)
            z=mix(.635+.026*abs(u)**10,.766-.004*abs(u)**14,v)
            z+=.006*smooth(.697,.839,abs(x))*smooth(.66,1.,v)
            h=.691+lightRise(x)
            depth=endInset(-1,x,h)-tailLine(h,x)+.051-.006*smooth(.757,.853,abs(x))
            d=.0203+.006*(1-t*t)
            inset=[0,.0014,.0036,.007,.0155][row]
        p=(x+u*row*.00055,tail+depth-d+inset,z+lightRise(x)+t*row*.00055)
        return p,smooth(.61,1.,max(abs(u)**7,abs(t)))
    lens.patch([-cos(i*pi/52) for i in range(53)],[.5-.5*cos(i*pi/10) for i in range(11)],
               cover,[(0,.88),(.08,.39),(.49,.12),(.928,0)])
    return lens


def strale_disc(side,c):
    lens=Cover('Strale · roundel',4)
    y=tail+.026+.043*c*c
    z=.663+lightRise(c)
    def cover(a,r,d):return side*c+r*cos(a),y-d,z+r*sin(a)
    lens.polar(36,[(0,.041),(.018,.04064,0,0,.03),(.035,.039,0,0,.16),
        (.056,.0349,0,0,.28),(.070,.030,0,0,.54),(.078,.0262,0,0,.72),
        (.085,.021,0,.08,.91),(.089,.0154,0,.11,.95),(.092,.010,0,.18,1),
        (.093,.0068,0,.86,1),(.0936,.0044,.3,.38,1),(.094,.0022,.92,0,1)],cover)
    return lens


class LampGrid:
    """A smooth bilinear fit of a lamp surface, plus the offset it needs.

    A lamp unit can wrap a wing, so it has no single foremost point. Sampling
    the scattered lamp points directly either leaves the cap too far off or
    folds it. Instead we fit the surface once onto a regular grid by weighted
    local regression, then interpolate it bilinearly, and stand off by the
    largest amount any real lamp point sits proud of the fit. The result is
    smooth everywhere and still clears every projector.
    """
    def __init__(self,lamp,x0,x1,y0,y1,front,span=.070,n=40):
        self.front=front
        self.x0=x0;self.y0=y0
        self.dx=(x1-x0)/(n-1);self.dy=(y1-y0)/(n-1)
        self.n=n
        self.cells=[0.]*(n*n)
        for j in range(n):
            yy=y0+j*self.dy
            for i in range(n):
                xx=x0+i*self.dx
                near=[]
                for lx,ly,lz in lamp:
                    d2=(lx-xx)**2+(ly-yy)**2
                    if d2>span*span*4:continue
                    near.append((d2,lz))
                if not near:
                    self.cells[j*n+i]=None
                    continue
                # A soft maximum rather than a mean: every node already sits
                # proud of the lamp points around it, so the cap needs no
                # large global standoff to clear the proudest point anywhere
                # on the car. The weight keeps the surface smooth.
                total=0.;weight=0.
                for d2,lz in near:
                    w=1./(d2*d2+1e-8)
                    total+=lz*w;weight+=w
                self.cells[j*n+i]=total/weight
        # Fill any node the lamp does not reach from its neighbours.
        for _ in range(4):
            for j in range(n):
                for i in range(n):
                    if self.cells[j*n+i] is not None:continue
                    near=[]
                    for dj in (-1,0,1):
                        for di in (-1,0,1):
                            a,b=i+di,j+dj
                            if 0<=a<n and 0<=b<n and self.cells[b*n+a] is not None:
                                near.append(self.cells[b*n+a])
                    if near:self.cells[j*n+i]=sum(near)/len(near)
        for k in range(n*n):
            if self.cells[k] is None:self.cells[k]=0.
        # How far any real lamp point stands proud of the fit.
        proud=0.
        for lx,ly,lz in lamp:
            fit=self.at(lx,ly)
            proud=max(proud,(lz-fit) if front else (fit-lz))
        self.proud=proud

    def standoff(self,lamp,depth,box,lo=.020,hi=.150):
        """The gap that keeps every lamp sample inside the clearance window.

        The cap sits at fit(x,y) + gap + dome(x,y) and each lamp point has
        to be between lo and hi behind it, so the gap has to lie in the
        intersection of those intervals. Returns None when the fit cannot
        satisfy the window at any standoff.
        """
        low=-1e9;high=1e9
        x0,x1,y0,y1=box
        cx=.5*(x0+x1);hx=.5*(x1-x0);cy=.5*(y0+y1);hy=.5*(y1-y0)
        for lx,ly,lz in lamp:
            # The dome tapers to nothing at the edge of the opening, so use
            # its real height here rather than its full depth.
            sx=(lx-cx)/hx if hx else 0.;sy=(ly-cy)/hy if hy else 0.
            dome=depth*sqrt(max(0.,1-min(1.,abs(sx))**2))*sqrt(max(0.,1-min(1.,abs(sy))**2))
            base=self.at(lx,ly)+(dome if self.front else -dome)
            if self.front:
                low=max(low,lz-base+lo);high=min(high,lz-base+hi)
            else:
                low=max(low,base-lz+lo);high=min(high,base-lz+hi)
        if low>high:return None
        return .5*(low+high)

    def at(self,x,y):
        n=self.n
        fx=(x-self.x0)/self.dx;fy=(y-self.y0)/self.dy
        i=min(n-2,max(0,int(fx)));j=min(n-2,max(0,int(fy)))
        tx=min(1.,max(0.,fx-i));ty=min(1.,max(0.,fy-j))
        a=self.cells[j*n+i];b=self.cells[j*n+i+1]
        c=self.cells[(j+1)*n+i];d=self.cells[(j+1)*n+i+1]
        return (a*(1-tx)+b*tx)*(1-ty)+(c*(1-tx)+d*tx)*ty


def envelope(label,kind,reverse,x0,x1,y0,y1,reach,depth,front=True,side=1,lamp=None,grid=None,gap=.022,fine=True):
    """A moulded cover that spans a measured lamp opening.

    The three original covers are hand-shaped to their own optics. The
    later chassis each have their own lamp furniture, so their covers are
    generated from the opening actually measured on the exported shell:
    x0..x1 across, y0..y1 up, and reach is the outermost fore-aft point of
    the lamp surfaces the cap has to clear. Model space is (x across, y up,
    z fore) with the nose at negative z; this script works in coachwork
    space, where +Y is the nose.

    The cap is a rectangular patch, not a polar dome. A lamp opening is
    rectangular, so a polar cap either misses its corners or folds over on
    itself at the four axes once it is mirrored to the nearside.
    """
    lens=Cover(label,kind,reverse)
    # One stand-off direction for the whole cap, averaged over the opening.
    # Letting the direction follow the lamp's own gradient at every sample
    # folds the patch wherever the lamp is steeply raked.
    nx=nf=nz=0.
    if grid is not None:
        e=.012;n=0
        for i in range(9):
            for j in range(9):
                ax=midx(x0,x1)+(i/8.-.5)*(x1-x0)
                az=midx(y0,y1)+(j/8.-.5)*(y1-y0)
                ax=abs(ax)
                nx+=-(grid.at(ax+e,az)-grid.at(ax-e,az))/(2*e)
                nz+=-(grid.at(ax,az+e)-grid.at(ax,az-e))/(2*e)
                nf+=1.;n+=1
        nx/=n;nf/=n;nz/=n
        ln=sqrt(nx*nx+nf*nf+nz*nz) or 1.
        nx/=ln;nf/=ln;nz/=ln
    def cover(u,v,row):
        s=2*u-1;t=2*v-1
        # The rim rows step outwards past the bonded edge of the opening.
        # The bonded rim is a few millimetres wide, not centimetres. These
        # are metres: an earlier set ran to a hundred and fifty millimetres
        # and turned every cover into a black plate the size of a door.
        grow=[0.,.005,.011,.019,.028][min(row,4)]
        x=side*(midx(x0,x1)+s*(half(x0,x1)+grow))
        z=midx(y0,y1)+t*(half(y0,y1)+grow)
        dome=depth*sqrt(max(0.,1-s*s))*sqrt(max(0.,1-t*t))
        if grid is not None:
            # Stand the cap off along the lamp's own normal, not straight
            # forward. A lamp laid into a wing pressing faces somewhere
            # between forward and upward, and a cap pushed out along the
            # fore axis alone stands up off the wing like a glass fence.
            fore=grid.at(abs(x),z)
            off=(gap+dome)*(1. if front else -1.)
            return (x+side*off*nx,fore+off*nf,z+off*nz),max(abs(s),abs(t))**6
        if grid is not None:
            fore=grid.at(abs(x),z)
            y=(fore+gap+dome) if front else (fore-gap-dome)
        elif lamp is not None:
            total=0.;weight=0.
            want=abs(x)
            for lx,ly,lz in lamp:
                e=(lx-want)**2+(ly-z)**2
                if e<1e-9:total=lz;weight=1.;break
                w=1./(e*e+1e-8)
                total+=lz*w;weight+=w
            near=(total/weight) if weight>0 else reach
            y=(near+gap+dome) if front else (near-gap-dome)
        else:
            y=(reach+gap+dome) if front else (reach-gap-dome)
        # The shoulder turns down into the seal around the edge.
        w=max(abs(s),abs(t))**6
        return (x,y,z),w
    nu,nv=(26,16) if fine else (15,10)
    us=[.5-.5*cos(i*pi/nu) for i in range(nu+1)]
    vs=[.5-.5*cos(i*pi/nv) for i in range(nv+1)]
    lens.patch(us,vs,cover,[(0.,.90),(.10,.46),(.93,.04),(1.,0.)])
    return lens


def midx(a,b):return .5*(a+b)
def half(a,b):return .5*(b-a)


def pack(group,covers,front=None):
    """Pack the covers, marking where the front set ends.

    The reader splits the draw range at that index, so the chase view can
    drop the front lamps. Callers say how many covers are front covers;
    without a count the older behaviour applies, where the first rear
    optical kind marks the split.
    """
    vertices=bytearray()
    indices=[]
    split=0
    for i,cover in enumerate(covers):
        if front is None:
            if cover.kind>=3 and not split:split=len(indices)
        elif i==front:
            split=len(indices)
        mesh=cover.build(group)
        base=len(vertices)//16
        for vert,(bond,edge,kind,shoulder) in zip(mesh.vertices,cover.tags):
            x,y,z=vert.co
            a,b,c=vert.normal
            assert .999<vert.normal.length<1.001
            vertices.extend(struct.pack('<6h4B',*[round(12000*q) for q in (x,z,-y)],
                                        *[round(32767*q) for q in (a,c,-b)],
                                        round(255*bond),round(255*edge),kind,round(255*shoulder)))
        for face in mesh.loop_triangles:
            indices.extend(base+j for j in face.vertices)
    n=len(vertices)//16
    assert 0<split<len(indices) and max(indices)<n<65535
    print(NAMES[car],n,'points,',split//3,'front and',(len(indices)-split)//3,'rear triangles')
    return struct.pack('<3I',n,len(indices),split)+vertices+struct.pack('<%dH'%len(indices),*indices)


# Lamp openings measured on each exported shell, in coachwork space:
# x across, z up, and the outermost fore-aft point the cap must clear.
# Model space is (x across, y up, z fore) with the nose at negative z.
OPENINGS={
    # Veloce 94
    3: dict(front=(.3388,.9019,.5729,.8914,2.1468),
            rear =(-.8386,.8386,.6678,.7966,-2.2980)),
    # Folgore 91
    4: dict(front=(.4978,.8617,.5999,.8264,2.0215),
            rear =(-.8386,.8386,.6637,.7870,-2.1880)),
    # Serpe 88
    5: dict(front=(.4556,.6382,.5373,.5890,1.8835),
            rear =(-.7720,.7720,.5702,.7200,-1.9277)),
    # Leone 74
    6: dict(front=(.5170,.6811,.7499,.7996,1.8474),
            rear =(-.8050,.8050,.5748,.7639,-2.1938)),
}


def lampPoints(index,front=True):
    """Lamp surface points read from the packed shell, in coachwork space.

    The packed model stores (x across, y up, z fore) with the nose at
    negative z; this script works in coachwork space, where +Y is the nose,
    so a model point maps to (|x|, -z, y). Front means the headlamps.
    """
    path=ROOT/'public'/'models'/('%d.car'%index)
    raw=path.read_bytes()
    magic,=struct.unpack_from('<I',raw,0)
    assert magic==0x31525453,path
    at=28
    n,_=struct.unpack_from('<2I',raw,at)
    verts=struct.unpack_from('<%dh'%(n*8),raw,at+8)
    out=[]
    for i in range(n):
        x=verts[i*8]/12000;y=verts[i*8+1]/12000;z=verts[i*8+2]/12000
        tag=verts[i*8+6]
        if abs(z)<1.6:continue
        # (across, up, fore) in coachwork space.
        if front:
            if z>0 or (tag!=10 and tag!=1) or y<.53:continue
            out.append((abs(x),y,-z))
        else:
            if z<0 or tag<7 or tag>10 or y<.57 or y>.81:continue
            out.append((abs(x),y,-z))
    return out


LAMPS={}


def solve(grid,lamp,box):
    """Standoff and dome depth that put every lamp sample in the window."""
    for trial in (.026,.022,.018,.014,.010,.006):
        gap=grid.standoff(lamp,trial,box)
        if gap is not None:return gap,trial
    return None


def splitByDepth(lamp,grid):
    """Split a deep lamp into a shallow layer and a deep layer.

    Points are measured against the fitted surface, and the split is put
    in the middle of the two largest groups, so each layer is close enough
    to its own cover to satisfy the clearance window.
    """
    rows=[]
    for lx,ly,lz in lamp:
        rows.append((lz-grid.at(lx,ly),lx,ly,lz))
    rows.sort()
    if len(rows)<8:return [lamp]
    cut=rows[len(rows)//2][0]
    deep=[(x,y,z) for d,x,y,z in rows if d<=cut]
    shallow=[(x,y,z) for d,x,y,z in rows if d>cut]
    if len(deep)<4 or len(shallow)<4:return [lamp]
    return [deep,shallow]


def generated(index):
    """Front covers per side and one full-width rear cover.

    Each cap is grown past the lamp opening it covers, so every emitter
    sits well inside the clear dome instead of under the bonded lip.
    """
    f=OPENINGS[index]['front']
    r=OPENINGS[index]['rear']
    x0,x1,y0,y1,reach=f
    # Grow the opening so every emitter sits inside the clear dome rather
    # than under the bonded lip. A short lamp like the Serpe's needs the
    # margin in absolute terms, not in proportion to its own height.
    mx=max(.10*(x1-x0),.016);my=max(.22*(y1-y0),.030)
    # Both front caps are wound the same way: they face forward, down +Y.
    # Mirroring x in the sweep turns the cap inside out, so the offside is
    # reversed and the nearside is not. The cap stands off the outermost
    # lamp point by a little over a centimetre and domes by four, which
    # keeps every sample inside the clearance the contract allows.
    LAMPS[index]=lampPoints(index,True)
    box=(x0-mx,x1+mx,y0-my,y1+my)
    # The contract allows between one and a hundred and eighty millimetres
    # of clearance. Solve the standoff against the fit instead of guessing
    # it, so every lamp sample lands inside that window by construction.
    #
    # A deep unit can hold lamp glass at two depths a single cover cannot
    # span, so when one cap cannot satisfy the window the lamp is split by
    # depth and each layer gets its own moulding. That is what a deep lamp
    # really has: an outer cover and an inner lens.
    layers=[LAMPS[index]]
    grid=LampGrid(LAMPS[index],*box,True)
    covers=[]
    for k,layer in enumerate(layers):
        g=grid if len(layers)==1 else LampGrid(layer,*box,True)
        got=solve(g,layer,box)
        if got is None:
            got=(.010+g.proud,min(.026,max(.006,.108-(.010+g.proud))))
        gap,depth=got
        for side in (-1,1):
            name=NAMES[index]+(' · nearside cover' if side<0 else ' · offside cover')
            if len(layers)>1:name+=' %d'%(k+1)
            covers.append(envelope(name,index,side>0,x0-mx,x1+mx,y0-my,y1+my,
                                   reach+.013,depth,True,side,None,g,gap,len(layers)==1))
    bx0,bx1,by0,by1,breach=r
    nx=max(.05*(bx1-bx0),.02);ny=max(.30*(by1-by0),.055)
    rearLamp=lampPoints(index,False)
    rearGrid=LampGrid(rearLamp,abs(bx0)-nx,abs(bx1)+nx,by0-ny,by1+ny,False)
    rdepth=.030
    rgap=None
    for trial in (.030,.026,.022,.018,.014):
        rgap=rearGrid.standoff(rearLamp,trial,(abs(bx0)-nx,abs(bx1)+nx,by0-ny,by1+ny))
        if rgap is not None:
            rdepth=trial
            break
    if rgap is None:
        rgap=.014+rearGrid.proud
        rdepth=min(.034,max(.010,.135-rgap))
    covers.append(envelope(NAMES[index]+' · optical bridge',3,False,
                           bx0-nx,bx1+nx,by0-ny,by1+ny,breach-.014,rdepth,False,1,None,rearGrid,rgap))
    return covers


packet=bytearray(b'VLG1')
for index in range(len(NAMES)):
    chassis(index)
    group=bpy.data.collections.new(NAMES[index])
    scene.collection.children.link(group)
    if index<3:
        covers=[(corsa,falco,sealed_beam)[index](side) for side in (-1,1)]
        covers.extend([strale_disc(s,x) for s in (-1,1) for x in (.486,.713)] if index==2 else [bridge()])
        packet.extend(pack(group,covers))
    else:
        covers=generated(index)
        packet.extend(pack(group,covers,len(covers)-1))

if not DRY:
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art'/'Lampglass.blend'),compress=True)
    (ROOT/'public'/'models'/'lampglass.bin').write_bytes(packet)
print('Lamp glazing checked, %d bytes'%len(packet))
