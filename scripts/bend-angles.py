"""The object on each bend card. blender -b -P scripts/bend-angles.py -- <ranking|timeline|conflict> <width> <samples> <out.png>"""
import bpy, sys, math
from mathutils import Vector
WHAT,PX,SPP,OUT=(lambda a:(a[0],int(a[1]),int(a[2]),a[3]))(sys.argv[sys.argv.index('--')+1:])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S=bpy.context.scene

def hexc(h): return tuple(((v/12.92) if v<=.04045 else ((v+.055)/1.055)**2.4) for v in (int(h[i:i+2],16)/255 for i in (1,3,5)))
def mat(name,col,rough=.22,metal=0,coat=.6):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*hexc(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.06
    return m
BLUE=mat('blue','#0a5cf0'); SKY=mat('sky','#4aa8ff'); WHITE=mat('white','#f3f6fb',.3); INK=mat('ink','#0b1c44',.3)

def finish(o,m,bev=.14,seg=8):
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    if bev:
        k=o.modifiers.new('b','BEVEL'); k.width=bev; k.segments=seg; k.limit_method='ANGLE'; k.angle_limit=math.radians(40)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35)); o.data.materials.clear(); o.data.materials.append(m); o.select_set(False); return o
def box(loc,size,m,bev=.16,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return finish(o,m,bev)
def cyl(loc,r,d,m,bev=.1,rot=(math.pi/2,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,vertices=128,location=loc,rotation=rot); return finish(bpy.context.object,m,bev)
def ball(loc,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=96,ring_count=48,location=loc); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def slab(pts,depth,m,bev=.12):
    cu=bpy.data.curves.new('s','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
    for i,(x,y) in enumerate(pts): s.points[i].co=(x,y,0,1)
    cu.extrude=depth/2; cu.bevel_depth=bev; cu.bevel_resolution=8; o=bpy.data.objects.new('s',cu); bpy.context.collection.objects.link(o); cu.materials.append(m); o.rotation_euler=(math.pi/2,0,0); return o
def digit(t,loc,size,m):
    cu=bpy.data.curves.new('t','FONT'); cu.body=t; cu.size=size; cu.extrude=.07; cu.bevel_depth=.025; cu.bevel_resolution=4; cu.align_x='CENTER'; cu.align_y='CENTER'
    cu.font=bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Black.ttf'); o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(math.pi/2,0,0); cu.materials.append(m)
def rounded(pts,r=.22,n=8):
    out=[]
    for i,p in enumerate(pts):
        p=Vector(p); a=Vector(pts[i-1])-p; b=Vector(pts[(i+1)%len(pts)])-p; ang=a.angle(b); t=min(r/math.tan(ang/2),a.length*.45,b.length*.45); s=p+a.normalized()*t; e=p+b.normalized()*t
        out+=[tuple(s*(1-u)**2+p*2*u*(1-u)+e*u*u) for u in (k/n for k in range(n+1))]
    return out

if WHAT=='ranking':
    for x,h,m,t,c in ((-2.02,1.75,WHITE,'2',BLUE),(0,2.75,BLUE,'1',WHITE),(2.02,1.15,WHITE,'3',BLUE)):
        box((x,0,h/2-1.9),(1.94,1.94,h),m,.17); digit(t,(x,-.98,h-1.9-.62),.95,c)
    ball((0,0,2.75-1.9+.72),.72,SKY)
elif WHAT=='timeline':
    cyl((0,0,0),2.15,.75,BLUE,.22); cyl((0,-.3,0),1.78,.3,WHITE,.05)
    for i in range(12):
        a=i*math.pi/6; big=i%3==0; box((math.sin(a)*1.45,-.47,math.cos(a)*1.45),(.13 if big else .08,.08,.34 if big else .2),INK if big else SKY,.03,(0,a,0))
    for a,l,w,m,y in ((math.radians(-52),.95,.2,INK,-.54),(math.radians(48),1.3,.15,BLUE,-.62)):
        box((math.sin(a)*l*.42,y,math.cos(a)*l*.42),(w,.1,l),m,.045,(0,a,0))
    cyl((0,-.66,0),.2,.2,SKY,.05); box((0,0,2.42),(.5,.42,.5),SKY,.1); box((0,0,2.75),(.95,.6,.36),BLUE,.12)
    box((1.6,0,1.72),(.34,.36,.5),SKY,.09,(0,math.radians(43),0))
else:
    A=[(-3,-.62),(-3,.62),(-1.35,.62),(-1.35,1.3),(.0,0),(-1.35,-1.3),(-1.35,-.62)]
    a=slab(rounded(A),.75,BLUE,.16); a.location=(-.12,0,.32); a.rotation_euler=(math.pi/2,math.radians(-9),0)
    b=slab(rounded([(-x,y) for x,y in A][::-1]),.75,WHITE,.16); b.location=(.12,0,-.32); b.rotation_euler=(math.pi/2,math.radians(-9),0)
    for i,(x,z,r) in enumerate(((.1,1.55,.17),(.62,1.95,.1),(-.55,2.0,.11),(-.1,-1.6,.17),(-.65,-1.95,.1),(.5,-2.05,.12))): ball((x,-.2,z),r,SKY)

def light(loc,size,power,col=(1,1,1)):
    d=bpy.data.lights.new('l','AREA'); d.shape='RECTANGLE'; d.size,d.size_y=size; d.energy=power; d.color=col; o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False
light((-4,-6,7),(5,5),620); light((6,-5,2),(1.4,7),330); light((-7,-2,0),(1.2,6),240,(.7,.85,1)); light((0,5,6),(8,2),420,(.75,.88,1)); light((0,-8,-3),(8,2),90,(.6,.8,1))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.82,.9,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
c=bpy.data.cameras.new('c'); c.lens={'ranking':66,'timeline':52,'conflict':64}[WHAT]; cam=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(cam); aim=Vector((0,0,{'ranking':-.1,'timeline':.35,'conflict':0}[WHAT])); cam.location={'ranking':(-5.2,-14.5,5.2),'timeline':(-5.6,-14.6,3.2),'conflict':(-3.6,-15.2,3.4)}[WHAT]; cam.rotation_euler=(aim-cam.location).to_track_quat('-Z','Y').to_euler(); S.camera=cam
S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True
p=bpy.context.preferences.addons['cycles'].preferences
try:
    p.compute_device_type='METAL'; p.get_devices()
    for d in p.devices: d.use=True
    S.cycles.device='GPU'
except Exception as e: print(e)
S.render.film_transparent=True; S.render.resolution_x=PX; S.render.resolution_y=round(PX*.7); S.view_settings.view_transform='Standard'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=OUT
bpy.ops.render.render(write_still=True)
