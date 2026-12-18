"""CodeArena facade study. Run via execute_blender_code in a dedicated scratch process.
The MCP caller supplies out_dir (new folder), scratch_id and process_id.
This script must never run against a user's open file. See docs/3d/BLENDER_PIPELINE.md.
"""
import bpy
import os
import random
import math
from pathlib import Path
from mathutils import Vector

def rgb(hexcode):
    def linear(x):
        return x / 12.92 if x <= .04045 else ((x+.055)/1.055)**2.4
    return tuple(linear(int(hexcode[i:i+2],16)/255) for i in (0,2,4))+(1.,)

s = bpy.context.scene
out = Path(out_dir)
if (os.getpid() != process_id or s.name != scratch_id or not scratch_id.startswith("foundation-")
        or bpy.data.filepath or len(s.objects) or out.parent.name != scratch_id or out.exists()):
    raise RuntimeError("Expected isolated, empty, unsaved scratch instance and fresh output")
out.mkdir()
rng = random.Random(411)
s.unit_settings.system = 'METRIC'
s.unit_settings.scale_length = 1
s.name = "CodeArena | West Portal"
s.world = bpy.data.worlds.new("Blue hour")
s.world.use_nodes = True
wn = s.world.node_tree.nodes
link = s.world.node_tree.links.new
background = next(n for n in wn if n.type=='BACKGROUND')
background.inputs['Color'].default_value=(.068,.107,.223,1)
# Camera-only cyclorama. Keep reflected sky light independent from the display backdrop.
texcoord=wn.new('ShaderNodeTexCoord')
split=wn.new('ShaderNodeSeparateXYZ')
ramp=wn.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color=rgb('0B142A')
ramp.color_ramp.elements[1].color=rgb('48578B')
ramp.color_ramp.elements[1].position=.46
link(texcoord.outputs['Window'],split.inputs[0])
link(split.outputs[1],ramp.inputs[0])
sky=wn.new('ShaderNodeBackground')
link(ramp.outputs[0],sky.inputs[0])
mix=wn.new('ShaderNodeMixShader')
link(wn.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
link(background.outputs[0],mix.inputs[1])
link(sky.outputs[0],mix.inputs[2])
link(mix.outputs[0],next(n for n in wn if n.type=='OUTPUT_WORLD').inputs['Surface'])
s.view_settings.view_transform = 'AgX'
s.view_settings.exposure = 0
s.render.engine = 'CYCLES'
s.cycles.device = 'CPU'
s.cycles.samples = 24
s.cycles.use_denoising = True
s.cycles.max_bounces = 5
s.cycles.transparent_max_bounces = 8
s.render.resolution_x, s.render.resolution_y = 1440, 900
s.render.resolution_percentage = 100
s.render.image_settings.file_format = 'PNG'
s.render.image_settings.color_mode = 'RGB'
s.render.filepath = str(out / "west-portal.png")
s.render.film_transparent = False
s.render.image_settings.color_depth = '8'

# Keep a portable metallic-roughness material core. No external image or font dependencies.
materials = {}
def mat(key, color, metallic, roughness, emission=0, alpha=1):
    m = bpy.data.materials.new('CA_P1_'+key)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    for k, value in [('Base Color',rgb(color)), ('Metallic',metallic), ('Roughness',roughness), ('Alpha',alpha)]:
        p.inputs[k].default_value=value
    if emission:
        p.inputs['Emission Color'].default_value=rgb(color)
        p.inputs['Emission Strength'].default_value=emission
    if alpha<1:
        m.surface_render_method='BLENDED'
        m.use_backface_culling=True
    m.diffuse_color=rgb(color)[:3]+(alpha,)
    m.roughness, m.metallic=roughness,metallic
    m.asset_mark()
    m.asset_data.description='CodeArena / '+key+' | sRGB #'+color+' | metallic-roughness'
    m.use_fake_user=True
    materials[key]=m
    return m

for args in [
    ('Concrete','A4ACBA',0,.79), ('Asphalt','323E51',0,.91),
    ('Glass','5686AD',0,.16,0,.36), ('Metal','A7B5C8',1,.31),
    ('Paint','26354B',0,.39), ('Wood','B57143',0,.54),
    ('Stone','C4C1B9',0,.68), ('Grass','94AD61',0,.84),
    ('Leaves','39725C',0,.71), ('Water','317A90',0,.14),
    ('Facade','E3E6EB',0,.37), ('Interior','D9C7AA',0,.74),
    ('Sign','CFD9FF',0,.3,2.5), ('Blue','3D8BFF',0,.31,3.0),
    ('Violet','8B5CF6',0,.31,2.4), ('Warm','FFBC74',0,.35,4.0),
    ('Ink','101B2D',0,.5), ('Bark','664836',0,.82),
    ('Paving','8894A5',0,.76), ('LeafTip','77A062',0,.78),
]:
    mat(*args)
bpy.data.libraries.write(str(out/'codearena-materials.blend'),set(materials.values()),fake_user=True,compress=True)

def section(name):
    global coll
    coll=bpy.data.collections.new(name)
    s.collection.children.link(coll)

def mesh(name,verts,faces,key,bevel=0,smooth=False):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.materials.append(materials[key])
    data.update()
    obj=bpy.data.objects.new(name,data)
    coll.objects.link(obj)
    uv=data.uv_layers.new(name='UVMap')
    for p in data.polygons:
        p.use_smooth=smooth
        a=max(range(3),key=lambda i:abs(p.normal[i]))
        for i in p.loop_indices:
            v=data.vertices[data.loops[i].vertex_index].co
            uv.data[i].uv=(v[(a+1)%3],v[(a+2)%3])
    if bevel:
        b=obj.modifiers.new('Edge radius','BEVEL')
        b.width=bevel
        b.segments=1 if bevel<.015 else 3
        b.harden_normals=True
        obj.modifiers.new('Panel normals','WEIGHTED_NORMAL')
    return obj

def box(name,x,y,z,w,d,h,key,edge=.0):
    verts=[(a*w/2,b*d/2,c*h/2) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    obj=mesh(name,verts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],key,edge)
    obj.location=(x,y,z)
    return obj

def tube(name,a,b,r,t,key,n=10):
    axis=Vector(b)-Vector(a)
    verts=[(rr*math.cos(i*math.tau/n),rr*math.sin(i*math.tau/n),z) for z,rr in ((0,r),(axis.length,t)) for i in range(n)]
    faces=[(i,(i+1)%n,n+(i+1)%n,i+n) for i in range(n)]
    faces.extend([tuple(reversed(range(n))),tuple(range(n,2*n))])
    o=mesh(name,verts,faces,key,smooth=True)
    o.location=a
    o.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
    o.data.polygons[-1].use_smooth=o.data.polygons[-2].use_smooth=False
    return o

def label(name,word,x,y,z,width,key,tracking=1.06):
    data=bpy.data.curves.new(name,'FONT')
    data.body=word
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.space_character=tracking
    data.extrude=.012
    data.resolution_u=4
    data.materials.append(materials[key])
    o=bpy.data.objects.new(name,data)
    coll.objects.link(o)
    o.rotation_euler[0]=math.pi/2
    o.location=x,y,z
    bpy.context.view_layer.update()
    data.size*=width/o.dimensions.x
    return o

section("01 | Street")
# Plane of arrival. A recessed drainage slot separates curb and walk.
box('Subgrade',0,0,-.182,19,13,.22,'Ink',.04)
box('Road',0,-5.19,-.082,19,3,.15,'Asphalt',.02)
for i in range(-7,8):
    box('Kerb',i*1.2,-3.56,-.045,1.19,.25,.09,'Stone',.012)
for i in range(-3,4):
    box('Crossing',2.1+i*.72,-5.18,.001,.38,2.72,.012,'Stone',.004)
for x in (-6,-2,6,8):
    box('Edge paint',x,-4,.001,1.21,.085,.008,'Concrete')
for i in range(61):
    box('Channel',-9+i*.30,-3.377,-.015,.276,.09,.028,'Metal')
for row in range(11):
    for col in range(14):
        x=(col-6.5)*1.32
        key=rng.choice(['Concrete','Concrete','Paving','Concrete'])
        box('Paver',x,-2.922+row*.80,-.038,1.311,.79,.076,key,.007 if row<4 else 0)
for i in (-1,1):
    box('Path inlay',2.1+1.78*i,-1.68,.002,.042,3.24,.005,'Metal')
box('Street plinth',0,1.72,.08,13.72,4.66,.16,'Ink',.024)
box('Threshold',2.1,-.51,.105,3.5,.62,.11,'Stone',.018)
section('02 | Shell')
box('West backing',-3.50,1.94,2.85,6.65,4.18,5.45,'Paint',.04)
box('Inner return',-.34,2.05,2.32,.44,4.25,4.38,'Interior',.02)
box('Rear lining',3.22,3.96,2.25,7.05,.18,4.32,'Interior',.02)
box('Rear spandrel',3.22,3.96,4.31,7.05,.18,.38,'Ink')
# Large precast panels with cast tie holes and recessed vertical joints
for i in range(4):
    for j in range(3):
        x=-5.925+i*1.625
        z=1.04+j*1.77
        box('Cast stone',x,-.21,z,1.61,.164,1.752,'Stone',.012)
        for dx in (-.63,.63):
            for dz in (-.68,.68):
                tube('Tie recess',(x+dx,-.293,z+dz),(x+dx,-.296,z+dz),.021,.018,'Paving',8)
box('Parapet',-3.49,1.86,5.603,6.76,4.44,.11,'Metal',.02)
for i in range(4):
    box('Reveal',-5.925+i*1.625,-.301,5.37,1.595,.025,.089,'Paint')
    box('Reveal light',-5.925+i*1.625,-.316,5.38,1.54,.01,.017,'Warm')
# Raised dark graphic panel with an inset light return.
box('Sign shadow',-2.94,-.33,2.89,4.99,.14,1.43,'Ink',.03)
box('Sign rail',-2.94,-.411,2.89,4.91,.052,1.35,'Paint',.015)
label('Wordmark','CodeArena',-2.47,-.465,2.99,3.17,'Sign',1.03)
label('Wayfinding','D E V E L O P E R    T O W E R',-2.49,-.46,2.55,2.71,'Facade')
# Twin brackets and the inset tower from BrandMark.tsx.
for k in (-1,1):
    for dz in (-1,1):
        a=Vector((-4.62+k*.431,-.485,2.89))
        b=Vector((-4.62+k*.235,-.485,2.89+dz*.316))
        bar=box('Bracket',*((a+b)*.5),.075,.064,(b-a).length+.03,'Violet',.012)
        bar.rotation_euler[1]=math.atan2((b-a).x,(b-a).z)
box('Mark',-4.62,-.484,2.84,.199,.063,.49,'Blue',.012)
box('Crown',-4.62,-.48,3.157,.084,.061,.167,'Blue',.008)
box('Baseline',-4.62,-.49,2.586,.323,.06,.074,'Sign',.008)
# Continuous folded canopy with a bronze timber underside
box('Roof shadow',3.19,1.095,4.44,7.66,6.40,.46,'Ink',.06)
box('Cornice',3.19,1.07,4.65,7.92,6.65,.46,'Facade',.085)
box('Edge reveal',3.19,-2.13,4.35,7.70,.06,.036,'Blue',.006)
for i in range(41):
    box('Soffit batten',-.40+i*.18,1.03,4.18,.158,6.05,.125,'Wood',.013)
for x in (.12,3.72,6.47):
    box('Canopy line',x,1,4.107,.064,5.95,.028,'Warm',.007)
for x in (.28,6.59):
    box('Steel post',x,-1.52,2.09,.228,.24,4.18,'Paint',.026)
    box('Steel cap',x,-1.648,2.1,.105,.02,4.11,'Metal',.006)
for i in range(12):
    box('Solar screen',6.85,-1.35+i*.45,2.13,.23,.075,4.17,'Wood',.012).rotation_euler.z=-.36

section("03 | Storefront")
for x in (0,.96,2.1,3.24,4.85,6.45):
    box('Mullion',x,-.02,2.13,.069,.145,4.06,'Paint',.009)
for a,b in zip((0,.96,2.1,3.24,4.85),(.96,2.1,3.24,4.85,6.45)):
    for bot,top in ((.18,2.62),(2.69,4.12)):
        panel=box('Tint',.5*(a+b),-.02,.5*(bot+top),b-a-.045,.019,top-bot,'Glass')
    box('Door rail',.5*(a+b),-.03,.245,b-a,.12,.13,'Metal',.006)
box('Transom',3.24,-.025,2.65,6.56,.15,.092,'Paint',.01)
for x in (1.96,2.24):
    tube('Pull',(x,-.202,.88),(x,-.202,1.80),.022,.022,'Metal')
    for z in (.97,1.71):
        tube('Mount',(x,-.025,z),(x,-.202,z),.017,.017,'Metal')
box('Side window',6.49,1.96,2.14,.018,3.9,3.99,'Glass')
for y in (.05,1.34,2.63,3.93):
    box('Corner rail',6.48,y,2.14,.15,.078,4,'Paint',.009)
box('Gallery floor',3.18,1.91,.154,6.65,4.2,.033,'Stone')
for i in range(29):
    box('Oak lining',.05+i*.137,3.768,2.15,.103,.14,4,'Wood',.01)
box('Lobby counter',2.3,2.46,.675,3.36,.79,1.012,'Concrete',.07)
box('Desk light',2.3,2.46,1.16,3.41,.82,.045,'Warm',.015)
box('Desk slab',2.3,2.46,1.236,3.54,.93,.11,'Stone',.022)
label('Index','01',5.03,3.80,3.22,.91,'Paint')
for x,z in [(1.08,2.72),(2.15,2.98),(3.22,2.78)]:
    tube('Pendant',(x,2,z),(x,2,4.16),.012,.012,'Paint',6)
    tube('Shade',(x,2,z),(x,2,z+.19),.26,.17,'Paint',24)
    tube('Diffuser',(x,2,z-.018),(x,2,z),.254,.254,'Warm',24)

section("04 | Landscape")
box('Planter foot',-4.03,-1.45,.225,5.12,1.74,.43,'Paint',.055)
box('Planter',-4.03,-1.45,.382,5.24,1.82,.35,'Concrete',.038)
box('Bed',-4.05,-1.46,.554,4.91,1.56,.041,'Bark',.012)
box('Seat shadow',-3.23,-2.49,.35,3.67,.6,.15,'Ink',.025)
box('Seat line',-3.23,-2.776,.318,3.57,.045,.025,'Warm',.008)
for j in range(5):
    box('Slatted bench',-3.23,-2.74+j*.096,.457,3.74,.085,.086,'Wood',.014)
for x in (-4.92,-1.54):
    box('Bracket',x,-2.49,.194,.135,.43,.38,'Paint',.016)
# Bent, individually tapered branches carry two-tone folded leaf clusters.
def limb(points,base,tip):
    for i in range(len(points)-1):
        r=(tip-base)/(len(points)-1)
        tube('Branch',points[i],points[i+1],base+i*r,base+(i+1)*r,'Bark',8)

leaf_sets={k:([],[]) for k in ['Leaves','LeafTip','Grass']}
def leaf(a,v,w,key):
    vs,fs=leaf_sets[key]
    start=len(vs)
    cross=Vector((-v.y,v.x,0)).normalized()*w
    mid=a+v*.46
    ridge=mid+Vector((0,0,w*.52))
    vs.extend([a,mid-cross,a+v,ridge,mid+cross])
    fs.extend([[start+i for i in f] for f in [(0,1,3),(3,1,2),(0,3,4),(3,2,4)]])
trunk=[Vector(p) for p in [(-6,-1.52,.53),(-6,-1.51,1.57),(-6.44,-1.49,2.54),(-6.45,-1.59,3.28),(-6.38,-1.64,4.15)]]
limb(trunk,.147,.047)
for i in range(16):
    origin=trunk[1+i//5]
    a=i*2.4
    reach=rng.uniform(.76,1.63)*(1.13-i*.021)
    x=math.cos(a)*reach
    if i<10 and x>0: x*=.27
    y=math.sin(a)*reach*.62
    top=origin+Vector((x,y,rng.uniform(.88,1.52)))
    elbow=origin+Vector((x*.36,y*.47,.76))
    limb([origin,elbow,top],.061-i*.0019,.012)
    for j in range(5):
        tip=top+Vector((rng.uniform(-.45,.45),rng.uniform(-.36,.36),rng.uniform(0,.46)))
        tube('Twig',top,tip,.021,.007,'Bark',6)
        for k in range(16):
            angle=k*2.4
            rad=rng.uniform(.05,.47)
            p=tip+Vector((rad*math.cos(angle),rad*math.sin(angle),rng.uniform(-.14,.19)))
            v=Vector((math.cos(angle)*.272,math.sin(angle)*.272,rng.uniform(-.19,.21)))
            leaf(p,v,.115,rng.choice(['Leaves','Leaves','LeafTip']))
for i in range(3):
    x=5.76-i*.52
    h=.67+i*.11
    tube('Ceramic',(x,1.28,.17),(x,1.28,h),.178,.226,'Concrete',16)
    for j in range(22):
        a=j*2.4
        leaf(Vector((x,1.28,h)),Vector((.29*math.sin(a),.29*math.cos(a),rng.uniform(.32,1.2))),.082,'Leaves')
for i in range(112):
    base=Vector((rng.uniform(-6.41,-1.7),rng.uniform(-2.13,-.85),.56))
    for j in range(10):
        ang=j*2.40
        leaf(base,Vector((.185*math.cos(ang),.185*math.sin(ang),rng.uniform(.15,.52))),.032,rng.choice(['Grass','LeafTip','Leaves']))
for key,(v,f) in leaf_sets.items():
    mesh('Foliage_'+key,v,f,key)

section("05 | Metre reference")
# A matte 1.80 m proportion study, deliberately separate from the avatar rig.
def figure():
    profiles=[]
    def form(name,rows):
        vs,fs=[],[]
        n=12
        for j,(x,y,z,w,d) in enumerate(rows):
            for k in range(n):
                a=k*math.tau/n
                vs.append((x+w*math.cos(a),y+d*math.sin(a),z))
                if j:
                    u=(j-1)*n
                    fs.append((u+k,u+(k+1)%n,u+n+(k+1)%n,u+n+k))
        fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
        ob=mesh('Scale_'+name,vs,fs,'Facade',smooth=True)
        ob.rotation_euler.z=-.48
        ob.location=(3.84,-1.94,.002)
        profiles.append(ob)
    form('Head',[(0,0,1.49,.055,.06),(0,0,1.55,.06,.06),(0,.041,1.59,.062,.073),
                 (0,.022,1.683,.09,.106),(0,.005,1.744,.085,.094),(0,0,1.79,.05,.054),(0,0,1.8,.019,.019)])
    form('Torso',[(0,0,.84,.115,.093),(0,0,.94,.172,.113),(0,0,1.11,.129,.093),
                  (0,0,1.34,.182,.127),(0,0,1.433,.208,.102),(0,0,1.483,.166,.079),(0,0,1.52,.067,.063)])
    for k in (-1,1):
        form('Leg',[(.132*k,-.065*k,.052,.044,.047),(.132*k,-.065*k,.17,.038,.042),
                 (.117*k,-.038*k,.347,.061,.07),(.112*k,.018,.505,.056,.057),
                 (.099*k,0,.764,.082,.094),(.082*k,0,.941,.084,.103)])
        form('Foot',[(.132*k,.048-.065*k,0,.058,.124),(.132*k,.05-.065*k,.048,.058,.125),
                  (.132*k,-.065*k,.118,.05,.06)])
        form('Arm',[(.218*k,.025,.796,.021,.032),(.232*k,.019,.851,.028,.046),(.239*k,.01,.929,.029,.036),
                (.249*k,-.015,1.078,.046,.054),(.238*k,-.043,1.165,.044,.052),(.211*k,0,1.394,.059,.076),
                (.189*k,0,1.454,.052,.056),(.177*k,0,1.477,.022,.03)])
    for o in profiles:
        o['Scale_m']=1.8
figure()

section("06 | Studio")
def aim(obj,pos,at):
    obj.location=pos
    obj.rotation_euler=(Vector(at)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
def lamp(name,pos,at,watts,size,color):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=watts
    data.shape='DISK'
    data.size=size
    data.color=rgb(color)[:3]
    obj=bpy.data.objects.new(name,data)
    coll.objects.link(obj)
    aim(obj,pos,at)
lamp('Evening key',(-5,-7,10),(0,0,2),825,6,'C8DAFF')
lamp('Sky fill',(8,-5,6),(1,0,2),610,6,'9BBDFF')
lamp('Tree rim',(-8,1,6),(-5,-1,3),570,3,'FFE4A1')
lamp('Lobby',(2.3,1.68,3.97),(2.3,2,0),390,3.3,'FFC98D')
lamp('Counter wash',(4,2,3.5),(4,3.9,2),165,2,'FFCB9F')
lamp('Arcade',(2,-1.76,3.96),(2,-1,0),165,3.4,'FFE2B3')
lamp('Bench wash',(-3,-2.54,.266),(-3,-2.99,0),25,.69,'FFC685')
lamp('Tree accent',(-5.44,-2.09,1),(-6.3,-1.5,3),52,.73,'FFCE8F')
camera=bpy.data.cameras.new('Street 45 mm')
cam=bpy.data.objects.new('Street eye',camera)
coll.objects.link(cam)
aim(cam,(8.5,-20.25,5.47),(.10,-.44,2.12))
camera.lens=45
s.camera=cam
# Preserve editable text and non-destructive modifiers in the master.
bpy.context.view_layer.update()
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.region_3d.view_perspective='CAMERA'
            sp.overlay.show_overlays=False
            sp.shading.color_type='MATERIAL'
            sp.shading.show_cavity=True
master=str(out/'west-portal.blend')
s.render.filepath='//renders/west-portal.png'
assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=master,compress=True,relative_remap=False)
s.render.filepath=str(out/'west-portal.png')
assert 'FINISHED' in bpy.ops.render.render(write_still=True,scene=s.name)
# Batch evaluated copies by material. World-space positions retain a common datum.
dg=bpy.context.evaluated_depsgraph_get()
batches={}
for obj in list(s.objects):
    if obj.type not in {'FONT','MESH'}: continue
    ev=obj.evaluated_get(dg)
    geo=ev.to_mesh()
    try:
        geo.calc_loop_triangles()
        key=obj.data.materials[0].name
        verts,faces,uvs,normals=batches.setdefault(key,([],[],[],[]))
        start=len(verts)
        verts.extend([ev.matrix_world @ v.co for v in geo.vertices])
        normal_matrix=ev.matrix_world.to_3x3().inverted().transposed()
        tex=geo.uv_layers.active
        corner_normals=geo.corner_normals
        for tri in geo.loop_triangles:
            a,b,c=(verts[i+start] for i in tri.vertices)
            if (b-a).cross(c-a).length_squared<1e-18: continue
            faces.append(tuple(i+start for i in tri.vertices))
            for i in tri.loops:
                uv=tex.data[i].uv[:] if tex else geo.vertices[geo.loops[i].vertex_index].co[:2]
                uvs.append(uv)
                normals.append((normal_matrix @ corner_normals[i].vector).normalized())
    finally:
        ev.to_mesh_clear()
section("Export only")
bpy.ops.object.select_all(action='DESELECT')
for key,(v,f,uvs,normals) in batches.items():
    o=mesh(key.replace('CA_P1_','Portal_'),v,f,key[6:],smooth=True)
    layer=o.data.uv_layers.active
    for loop,uv in zip(layer.data,uvs):
        loop.uv=uv
    o.data.normals_split_custom_set(normals)
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
assert len(bpy.context.selected_objects)==len(batches)
assert 'FINISHED' in bpy.ops.export_scene.gltf(
    filepath=str(out/'west-portal.glb'),export_format='GLB',use_selection=True,use_active_scene=True,
    export_yup=True,export_materials='EXPORT',export_texcoords=True,export_normals=True,
    export_animations=False,export_cameras=False,export_lights=False)
print('FOUNDATION_OK',len(batches),sum(len(b[1]) for b in batches.values()))
