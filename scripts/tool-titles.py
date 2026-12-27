"""Verlab tool wordmarks. blender -b -P make.py -- <name,name|all> <width> <samples> <outdir>"""
import bpy, sys, math, random
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
WANT,PX,SPP,OUT=args[0],int(args[1]),int(args[2]),args[3]

# ---------- letters: outlines, first the outside and then the holes ----------
def glyph(ch,W,H,x,y,c):
    m=H*.5; q=c*.6
    if ch=='M': W*=1.22
    if ch in 'EFLT': W*=.9
    if ch=='I': return x,[[(0,0),(0,H),(x,H),(x,0)]]
    if ch=='A':
        b=H*.25
        return W,[[(0,0),(0,H-c),(c,H),(W-c,H),(W,H-c),(W,0),(W-x,0),(W-x,b),(x,b),(x,0)],[(x,b+y),(x,H-y-q),(x+q,H-y),(W-x-q,H-y),(W-x,H-y-q),(W-x,b+y)]]
    if ch=='B':
        n=c*.55
        return W,[[(0,0),(0,H),(W-c,H),(W,H-c),(W,m+n),(W-n,m),(W,m-n),(W,c),(W-c,0)],[(x,y),(x,m-y/2),(W-x,m-y/2),(W-x,y)],[(x,m+y/2),(x,H-y),(W-x,H-y),(W-x,m+y/2)]]
    if ch=='C': return W,[[(c,0),(0,c),(0,H-c),(c,H),(W,H),(W,H-y),(x+q,H-y),(x,H-y-q),(x,y+q),(x+q,y),(W,y),(W,0)]]
    if ch=='D':
        k=c*1.5; j=k*.75
        return W,[[(0,0),(0,H),(W-k,H),(W,H-k),(W,k),(W-k,0)],[(x,y),(x,H-y),(W-x-j,H-y),(W-x,H-y-j),(W-x,y+j),(W-x-j,y)]]
    if ch=='E': return W,[[(0,0),(0,H),(W,H),(W,H-y),(x,H-y),(x,m+y/2),(W*.86,m+y/2),(W*.86,m-y/2),(x,m-y/2),(x,y),(W,y),(W,0)]]
    if ch=='F': return W,[[(0,0),(0,H),(W,H),(W,H-y),(x,H-y),(x,m+y*.35),(W*.86,m+y*.35),(W*.86,m-y*.65),(x,m-y*.65),(x,0)]]
    if ch=='G': return W,[[(c,0),(0,c),(0,H-c),(c,H),(W,H),(W,H-y),(x+q,H-y),(x,H-y-q),(x,y+q),(x+q,y),(W-x,y),(W-x,m+y*.1-y),(W*.52,m+y*.1-y),(W*.52,m+y*.1),(W,m+y*.1),(W,0)]]
    if ch=='H': return W,[[(0,0),(0,H),(x,H),(x,m+y/2),(W-x,m+y/2),(W-x,H),(W,H),(W,0),(W-x,0),(W-x,m-y/2),(x,m-y/2),(x,0)]]
    if ch=='L': return W,[[(0,0),(0,H),(x,H),(x,y),(W,y),(W,0)]]
    if ch=='M':
        a=x*1.08; y1=H*.46; y3=y1-x*1.5; s=(y1-H)/(W/2-a); y2=y3-s*(W/2-x)
        return W,[[(0,0),(0,H),(a,H),(W/2,y1),(W-a,H),(W,H),(W,0),(W-x,0),(W-x,y2),(W/2,y3),(x,y2),(x,0)]]
    if ch=='N':
        a=x*1.1; k=H*.3
        for _ in range(8): k=x*1.02*math.sqrt(1+((H-k)/(W-x-a))**2)
        return W,[[(0,0),(0,H),(a,H),(W-x,k),(W-x,H),(W,H),(W,0),(W-a,0),(x,H-k),(x,0)]]
    if ch=='O': return W,[[(c,0),(0,c),(0,H-c),(c,H),(W-c,H),(W,H-c),(W,c),(W-c,0)],[(x+q,y),(x,y+q),(x,H-y-q),(x+q,H-y),(W-x-q,H-y),(W-x,H-y-q),(W-x,y+q),(W-x-q,y)]]
    if ch in 'PR':
        b=H*.33
        hole=[(x,b+y),(x,H-y),(W-x-q*.5,H-y),(W-x,H-y-q*.5),(W-x,b+y+q*.5),(W-x-q*.5,b+y)]
        if ch=='P': return W,[[(0,0),(0,H),(W-c,H),(W,H-c),(W,b+c),(W-c,b),(x,b),(x,0)],hole]
        return W,[[(0,0),(0,H),(W-c,H),(W,H-c),(W,b+c),(W-c*.75,b+c*.12),(W,0),(W-x*1.2,0),(W-x*1.2-c*.72,b),(x,b),(x,0)],hole]
    if ch=='S': return W,[[(0,0),(0,y),(W-x,y),(W-x,m-y/2),(c,m-y/2),(0,m-y/2+c),(0,H-c),(c,H),(W,H),(W,H-y),(x,H-y),(x,m+y/2),(W-c,m+y/2),(W,m+y/2-c),(W,c),(W-c,0)]]
    if ch=='T': return W,[[(0,H-y),(0,H),(W,H),(W,H-y),(W/2+x/2,H-y),(W/2+x/2,0),(W/2-x/2,0),(W/2-x/2,H-y)]]
    if ch=='V':
        a=x*1.02*math.sqrt(1+(W/2/H)**2); f=a*.52; y1=H-H/(W/2-f)*(W/2-a)
        return W,[[(0,H),(a,H),(W/2,y1),(W-a,H),(W,H),(W/2+f,0),(W/2-f,0)]]
    if ch=='Y':
        b=H*.4; a=x*.98*math.sqrt(1+((W/2)/(H-b))**2); f=x/2; y1=H-(H-b)/(W/2-f)*(W/2-a)
        return W,[[(0,H),(a,H),(W/2,y1),(W-a,H),(W,H),(W/2+f,b),(W/2+f,0),(W/2-f,0),(W/2-f,b)]]
    raise KeyError(ch)

def fillet(pts,r,n=7):
    if r<=0: return pts
    out=[]; N=len(pts)
    for i in range(N):
        p=Vector(pts[i]); a=Vector(pts[i-1])-p; b=Vector(pts[(i+1)%N])-p
        ang=a.angle(b,0)
        if ang>math.pi*.97: out.append(tuple(p)); continue
        t=min(r/math.tan(ang/2),a.length*.49,b.length*.49)
        s=p+a.normalized()*t; e=p+b.normalized()*t
        for k in range(n+1):
            u=k/n; q=s*(1-u)**2+p*2*u*(1-u)+e*u*u; out.append(tuple(q))
    return out
def blunt(pts,cut=.16):
    out=[]; N=len(pts)
    for i in range(N):
        p=Vector(pts[i]); a=Vector(pts[i-1])-p; b=Vector(pts[(i+1)%N])-p
        if a.angle(b,0)<math.radians(62): out+=[tuple(p+a.normalized()*cut),tuple(p+b.normalized()*cut)]
        else: out.append(tuple(p))
    return out
def dense(pts,step):
    out=[]
    for i,p in enumerate(pts):
        q=pts[(i+1)%len(pts)]; d=math.dist(p,q); n=max(1,int(d/step))
        out+= [(p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n) for k in range(n)]
    return out

def outlines(text,W=4.4,H=6,x=1.35,y=1.25,c=.9,gap=.42,space=2.2,r=0,slant=0):
    letters=[]; pen=0
    for ch in text:
        if ch==' ': pen+=space; continue
        w,rings=glyph(ch,W,H,x,y,c)
        rings=[fillet(R,r if i==0 else r*.6) for i,R in enumerate(rings)]
        letters.append([[(px+pen+py*slant,py) for px,py in R] for R in rings]); pen+=w+gap
    total=pen-gap
    return [[[(px-total/2-H*slant/2,py-H/2) for px,py in R] for R in L] for L in letters],total

def solid(rings,extrude,bevel,res,mat,z=0,name='l'):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'
    for R in rings:
        s=cu.splines.new('POLY'); s.points.add(len(R)-1); s.use_cyclic_u=True
        for i,(a,b) in enumerate(R): s.points[i].co=(a,b,0,1)
    cu.extrude=extrude; cu.bevel_depth=bevel; cu.bevel_resolution=res; cu.offset=-bevel
    o=bpy.data.objects.new(name,cu); bpy.context.collection.objects.link(o); o.location.z=z
    bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    n=bpy.data.objects.new(name,me); n.location=o.location; bpy.context.collection.objects.link(n)
    bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(mat)
    return n
def inset(rings,d):
    everything=[p for R in rings for p in R]; out=[]
    for k,R in enumerate(rings):
        area=sum(R[i-1][0]*R[i][1]-R[i][0]*R[i-1][1] for i in range(len(R))); sign=(1 if area>0 else -1)*(1 if k==0 else -1); N=len(R); keep=[]
        for i in range(N):
            t=Vector(R[(i+1)%N])-Vector(R[i-1])
            if t.length<1e-6: continue
            t.normalize(); q=(R[i][0]-t.y*sign*d,R[i][1]+t.x*sign*d)
            if min(math.dist(q,p) for p in everything)>=d*.965: keep.append(q)
        if len(keep)>2: out.append(keep)
    return out
def smooth(o,deg=32):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    m=o.modifiers.new('w','WELD'); m.merge_threshold=.0008; bpy.ops.object.modifier_apply(modifier='w')
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))

# ---------- materials ----------
def principled(name,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    for key,v in k.items(): b.inputs[key].default_value=v
    return m
def grade(m,stops,sock='Base Color',axis=1,lo=-3,hi=3,noise=0,scale=.35):
    """Colour that runs up the word (axis 1) or along it (axis 0)."""
    t=m.node_tree; N=t.nodes; L=t.links; b=N['Principled BSDF']
    g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],s.inputs[0])
    r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=lo; r.inputs[2].default_value=hi; src=s.outputs[axis]
    if noise:
        n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=3; L.new(g.outputs['Position'],n.inputs['Vector'])
        mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY_ADD'; L.new(n.outputs[0],mu.inputs[0]); mu.inputs[1].default_value=noise; L.new(src,mu.inputs[2]); src=mu.outputs[0]
    L.new(src,r.inputs[0]); ra=N.new('ShaderNodeValToRGB'); L.new(r.outputs[0],ra.inputs[0]); e=ra.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for i,(p,col) in enumerate(stops): e[i].position=p; e[i].color=(*col,1)
    L.new(ra.outputs[0],b.inputs[sock]); return m
def hexc(h): return tuple(((int(h[i:i+2],16)/255)/12.92 if int(h[i:i+2],16)/255<=.04045 else ((int(h[i:i+2],16)/255+.055)/1.055)**2.4) for i in (1,3,5))

# ---------- the studio ----------
def card(loc,size,power,color=(1,1,1),look=(0,0,0)):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc); o=bpy.context.object; o.scale=(*size,1)
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('Z','Y').to_euler()
    m=bpy.data.materials.new('card'); m.use_nodes=True; t=m.node_tree; t.nodes.clear()
    e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*color,1); e.inputs[1].default_value=power; u=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],u.inputs[0])
    o.data.materials.append(m); o.visible_camera=False; o.visible_shadow=False; return o
def studio(world,top=9,side=7,fill=1.2,tint=(1,1,1),tint2=(1,1,1),span=50,streaks=5):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*world,1)
    card((0,26,16),(span*1.5,9),top,tint); card((0,-22,20),(span*1.4,4),side*.55,tint2)
    for i in range(streaks):
        a=(i+.5)/streaks*2-1; card((a*span*.9,4,34),(2.6,26),side,tint if i%2 else tint2,look=(a*span*.35,0,0))
    card((-span,6,10),(16,18),side*1.1,tint); card((span,2,10),(16,18),side*.8,tint2)
    card((0,0,60),(span*2,20),fill,tint)

STYLES={}; EXPOSURE={'viral-clips':-.45}
def style(f): STYLES[f.__name__.replace('_','-')]=f; return f

@style
def viral_clips(dark):
    L,T=outlines('VIRAL CLIPS',W=4.8,H=5.4,x=1.5,y=1.3,c=.9,gap=.4,slant=.34)
    steel=principled('steel',Metallic=1,Roughness=.16,Anisotropic=.7); grade(steel,[(0,hexc('#8d97a8' if dark else '#3b4250')),(1,hexc('#ffffff' if dark else '#7d8798'))],lo=-3,hi=3)
    hot=principled('hot',Roughness=.4,**{'Base Color':(*hexc('#ff4a0a'),1),'Emission Color':(*hexc('#ff3c00'),1),'Emission Strength':1.0 if dark else .8})
    for R in L:
        o=solid(R,.7,.16,0,steel); o.data.materials.append(hot)
        for keep in (0,1):
            q=o.copy(); q.data=o.data.copy(); bpy.context.collection.objects.link(q)
            bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active=q
            w=q.modifiers.new('w','WELD'); w.merge_threshold=.001; bpy.ops.object.modifier_apply(modifier='w')
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
            before=len(q.data.polygons)
            bpy.ops.mesh.bisect(plane_co=(0,-.55 ,0),plane_no=(-.075,1,0),use_fill=True,clear_inner=bool(keep),clear_outer=not keep)
            bpy.ops.object.mode_set(mode='OBJECT')
            for p in q.data.polygons:
                n=p.normal
                if abs(n.x*-.075+n.y)>.99 and abs((p.center.y+.55)-.075*p.center.x)<.02: p.material_index=1
            q.location=(.42,.12,.1) if keep else (-.42,-.12,-.1)
        bpy.data.objects.remove(o)
    studio((.05,.055,.07) if dark else (.02,.024,.035),top=9,side=7,tint2=(1,.86,.76))


def cut(rings,depth,bevel,face,edge,res=0,slits=(),z=0):
    """A letter with a satin face and a polished edge: exact corners, no noise."""
    o=solid([blunt(R) for R in rings],depth,bevel,res,face,z); me=o.data; me.materials.append(edge)
    for p in me.polygons:
        p.use_smooth=False
        if .03<abs(p.normal.z)<.995 : p.material_index=1
    if slits:
        import bmesh
        bm=bmesh.new()
        for kind,v,w in slits:
            r=bmesh.ops.create_cube(bm,size=1)
            for q in r['verts']: q.co=(q.co.x*400,q.co.y*w+v,q.co.z*40) if kind=='y' else (q.co.x*w+v,q.co.y*40,q.co.z*40)
        k=bpy.data.meshes.new('k'); bm.to_mesh(k); bm.free(); ko=bpy.data.objects.new('k',k); bpy.context.collection.objects.link(ko)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
        w=o.modifiers.new('w','WELD'); w.merge_threshold=.0008; m=o.modifiers.new('b','BOOLEAN'); m.operation='DIFFERENCE'; m.object=ko; m.solver='EXACT'
        bpy.ops.object.modifier_apply(modifier='w'); bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(ko)
    return o

def silk(ramp,strength=1.0,scale=1.1,twist=5.0,angle=(.5,.2,.6),key=3.2,keytint=(1,1,1)):
    """The room is a hanging of folded silk: polished metal picks up its flow."""
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; t=w.node_tree; N=t.nodes; L=t.links; bg=N['Background']
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=angle; L.new(tc.outputs['Generated'],mp.inputs[0])
    wv=N.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value=scale; wv.inputs['Distortion'].default_value=twist; wv.inputs['Detail'].default_value=1.5; wv.inputs['Detail Scale'].default_value=1.1; L.new(mp.outputs[0],wv.inputs[0])
    ra=N.new('ShaderNodeValToRGB'); L.new(wv.outputs['Fac'] if 'Fac' in wv.outputs else wv.outputs[1],ra.inputs[0]); ra.color_ramp.interpolation='EASE'; e=ra.color_ramp.elements
    while len(e)<len(ramp): e.new(.5)
    for i,(p,c) in enumerate(ramp): e[i].position=p; e[i].color=(*hexc(c),1)
    L.new(ra.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strength
    card((0,30,22),(110,10),key,keytint); card((-60,8,14),(10,26),key*.7,keytint)
def metal(name,stops,rough=.1,axis=1,lo=-5.5,hi=5.5,flow=.34,size=.085,noise=0,scale=.2):
    m=principled(name,Metallic=1,Roughness=rough); grade(m,[(p,hexc(c)) for p,c in stops],lo=lo,hi=hi,axis=axis,noise=noise,scale=scale)
    if flow:
        t=m.node_tree; N=t.nodes; g=N.new('ShaderNodeNewGeometry'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=size; n.inputs['Detail'].default_value=.6; t.links.new(g.outputs['Position'],n.inputs['Vector'])
        b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=1; b.inputs['Distance'].default_value=flow*6; t.links.new(n.outputs[0],b.inputs['Height']); t.links.new(b.outputs[0],N['Principled BSDF'].inputs['Normal'])
    return m
def stack(lines,H=5,x=1.2,y=1.05,c=.95,gap=.42,lead=.75,slant=0):
    """Words one over the other, centred, each with its own letter width."""
    out=[]; n=len(lines)
    for i,(text,W) in enumerate(lines):
        L,T=outlines(text,W=W,H=H,x=x,y=y,c=c,gap=gap,slant=slant,space=W*.45); up=((n-1)/2-i)*(H+lead)
        for R in L: out.append([[(p[0]+up*slant,p[1]+up) for p in r] for r in R])
    return out

@style
def niche_finder(dark):
    face=metal('f',[(0,'#5d9bff' if dark else '#2f6cf5'),(1,'#d9efff' if dark else '#7db8ff')]); edge=metal('e',[(0,'#a9d0ff' if dark else '#5b97ff'),(1,'#ffffff' if dark else '#c4e0ff')],rough=.05)
    for R in stack([('NICHE',8.3),('FINDER',6.75)]): cut(R,.35,.3,face,edge)
    silk([(0,'#0626b8' if dark else '#031a86'),(.35,'#1466ff' if dark else '#0a48e0'),(.62,'#59b8ff' if dark else '#2a8cff'),(.8,'#f2fbff'),(1,'#3a7bff' if dark else '#1557ea')],strength=1.35)

@style
def bending(dark):
    face=metal('f',[(0,'#dfe6f2' if dark else '#8f9db6'),(1,'#ffffff' if dark else '#c3cede')],flow=.42); edge=metal('e',[(0,'#eef3fb' if dark else '#b4c1d6'),(1,'#ffffff')],rough=.04)
    def bulge(p):
        u=p[0]/21; return (p[0]*(1+.012*abs(p[1])),p[1]*(1.32-.42*u*u))
    for R in stack([('NICHE',8.1),('BENDING',5.75)],lead=.8): cut([[bulge(p) for p in r] for r in R],.35,.27,face,edge)
    silk([(0,'#10141d' if dark else '#070a12'),(.3,'#5b6a86' if dark else '#2c3850'),(.55,'#b9c7e0' if dark else '#7687a8'),(.75,'#ffffff'),(1,'#8a9ab8' if dark else '#43516d')],strength=1.25,twist=6.5)

@style
def any_video(dark):
    face=metal('f',[(0,'#ffb648' if dark else '#e79420'),(1,'#ffeebc' if dark else '#ffcf6a')]); edge=metal('e',[(0,'#ffd98a' if dark else '#ffc252'),(1,'#fffbe8' if dark else '#fff0b8')],rough=.05)
    for R in stack([('ANY',8.6),('VIDEO',6.6)],c=1.05): cut(R,.35,.28,face,edge)
    silk([(0,'#4a2200' if dark else '#331500'),(.35,'#c47a12' if dark else '#9c5606'),(.6,'#ffc85a' if dark else '#eda32c'),(.8,'#fffbe6'),(1,'#d99022' if dark else '#b8700e')],strength=1.3,keytint=(1,.96,.86))

@style
def viral_script(dark):
    face=metal('f',[(0,'#ff4d5e' if dark else '#e82a40'),(1,'#ffc4b8' if dark else '#ff7f74')]); edge=metal('e',[(0,'#ff9a9a' if dark else '#ff6a6e'),(1,'#fff0ec' if dark else '#ffc9c2')],rough=.05)
    for R in stack([('VIRAL',7.0),('SCRIPT',6.2)],x=1.45,y=.8,slant=.32): cut(R,.35,.24,face,edge)
    silk([(0,'#5c0010' if dark else '#40000b'),(.35,'#e01030' if dark else '#b80622'),(.6,'#ff5a55' if dark else '#f5303c'),(.8,'#fff3ef'),(1,'#ff2a48' if dark else '#d0102c')],strength=1.3,keytint=(1,.93,.9))

@style
def image_generator(dark):
    face=metal('f',[(0,'#f1ecff' if dark else '#cfc4ff'),(1,'#ffffff' if dark else '#f3eeff')],flow=.5); edge=metal('e',[(0,'#ffffff' if dark else '#d9ccff'),(1,'#ffffff')],rough=.05)
    for R in stack([('IMAGE',7.6),('GENERATOR',4.75)],c=1.25): cut(R,.35,.27,face,edge)
    silk([(0,'#7a4dff' if dark else '#4a1fe0'),(.18,'#2fa8ff' if dark else '#0a7cf0'),(.36,'#5ff0dc' if dark else '#00b8b0'),(.52,'#fff3b0' if dark else '#ffbf3a'),(.68,'#ff9ac8' if dark else '#ff4a9a'),(.84,'#ffffff'),(1,'#b27aff' if dark else '#7a3cf5')],strength=1.15,scale=.8,twist=7)

@style
def video_generator(dark):
    face=metal('f',[(0,'#d06bff' if dark else '#a53df0'),(1,'#ffd0ee' if dark else '#ff86cc')]); edge=metal('e',[(0,'#f0b8ff' if dark else '#dd8cff'),(1,'#fff2fb' if dark else '#ffd0ec')],rough=.05)
    for R in stack([('VIDEO',7.6),('GENERATOR',4.75)],slant=.36,c=.8): cut(R,.35,.26,face,edge)
    silk([(0,'#3a0a9c' if dark else '#2a0478'),(.32,'#c01ae0' if dark else '#9a08c0'),(.58,'#ff4fae' if dark else '#f01f8c'),(.8,'#fff0fa'),(1,'#e030d0' if dark else '#b812a8')],strength=1.3)

@style
def voiceover(dark):
    face=metal('f',[(0,'#3df0a4' if dark else '#14c480'),(1,'#d2ffe6' if dark else '#7cf0ba')]); edge=metal('e',[(0,'#9affd2' if dark else '#5fe6ae'),(1,'#f2fff9' if dark else '#ccffe6')],rough=.05)
    def wave(p):
        u=(p[0]+29)/58; return (p[0],p[1]*(.74+.56*u))
    for R in stack([('VOICEOVER',6.0)],H=5.4,x=1.3,y=1.1): cut([[wave(p) for p in r] for r in R],.35,.28,face,edge)
    silk([(0,'#003d2a' if dark else '#002a1c'),(.35,'#0aa86c' if dark else '#047a4c'),(.6,'#4df0ac' if dark else '#14c882'),(.8,'#f2fff8'),(1,'#12c47e' if dark else '#069a60')],strength=1.3)

@style
def verlab_mcp(dark):
    face=metal('f',[(0,'#cfdaf0' if dark else '#4a5a7c'),(1,'#ffffff' if dark else '#8294ba')]); edge=metal('e',[(0,'#e6eeff' if dark else '#8fa6d6'),(1,'#ffffff' if dark else '#dbe7ff')],rough=.05)
    for R in stack([('VERLAB MCP',6.2)],H=5.2,x=1.3,y=1.1,c=1.15): cut(R,.35,.28,face,edge)
    silk([(0,'#0a1a4a' if dark else '#04091c'),(.3,'#2a5cf0' if dark else '#16399c'),(.55,'#a9c6ff' if dark else '#4f86ff'),(.78,'#ffffff'),(1,'#4a7cff' if dark else '#2450c8')],strength=1.25)

def render(name,theme):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4)
    s=bpy.context.scene
    STYLES[name](theme=='dark')
    pts=[o.matrix_world@Vector(c) for o in s.objects if o.type in('MESH','CURVE') and o.visible_camera for c in o.bound_box]
    x0,x1=min(p.x for p in pts),max(p.x for p in pts); y0,y1=min(p.y for p in pts),max(p.y for p in pts)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera=cam
    w=(x1-x0)*1.12; h=(y1-y0)*1.4; mid=Vector(((x0+x1)/2,(y0+y1)/2,.4)); D=w*1.35
    cam.location=mid+Vector((0,-D*.1,D)); cam.rotation_euler=(mid-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.sensor_width=36; cam.data.lens=36*cam.location.__sub__(mid).length/w; cam.data.clip_end=1000
    s.render.resolution_x=PX; s.render.resolution_y=int(PX*h/w); s.render.film_transparent=True
    s.render.engine='CYCLES'; c=s.cycles; c.samples=SPP; c.use_denoising=True; c.max_bounces=8; c.sample_clamp_indirect=6
    try:
        pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices(); [setattr(d,'use',d.type=='METAL') for d in pr.devices]; c.device='GPU'
    except Exception as ex: print('cpu',ex)
    s.view_settings.view_transform='Standard'; s.view_settings.exposure=EXPOSURE.get(name,0)
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    s.render.filepath=f'{OUT}/{name}-{theme}.png'; bpy.ops.render.render(write_still=True)

names=list(STYLES) if WANT=='all' else WANT.split(',')
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.preferences.addon_enable(module='cycles')
import time
for n in names:
    for th in ('dark','light'):
        t=time.time()
        try: render(n,th); print('DONE',n,th,round(time.time()-t,1))
        except Exception as ex:
            import traceback; traceback.print_exc(); print('FAIL',n,th)
