"""Meridian retrofit. Run only in an empty scratch scene, through Blender MCP.
All drawing functions use Blender Z up with north along Y, one metre per unit.
"""
import sys
from math import sin, cos, pi, tau
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import district_settings as ds
import city_streets as streets
import landmark_buildings as lm
import ca_lib as ca

SHELL, DARK, SILVER = "CA_Facade", "CA_Paint", "CA_Metal"
GLASS, LIGHT, CYAN = "CA_GlassOpaque", "CA_Signage", "CA_AccentCyan"
GOLD, BLUE, MINT, PURPLE = ("CA_Accent" + c for c in ("Gold", "Blue", "Emerald", "Violet"))
SIDES = (-1, 1)


def strip(k, name, a, b, width, depth, material):
    """Rectangular section spanning arbitrary endpoints."""
    v = Vector(b) - Vector(a)
    part = k.box(name, a, (width, depth, v.length), material)
    part.matrix_world = Matrix.Translation(Vector(a)) @ v.to_track_quat('Z', 'Y').to_matrix().to_4x4()


def sweep(k, name, profile, fn, n, mat):
    """Closed extruded ribbon with mitred joints, shared seam and metre UVs."""
    vertices = [fn(i*tau/n, r, z) for i in range(n) for r, z in profile]
    faces = []
    for i in range(n):
        for j in range(4):
            a, b = 4*i, 4*((i+1) % n)
            j1 = (j+1) % 4
            faces.append((a+j, b+j, b+j1, a+j1))
    k.mesh(name, vertices, faces, mat)


def ring(k, name, x, y, h, r, w, d, mat, wave=0, count=36):
    sweep(k, name, [(r, 0), (r, d), (r-w, d), (r-w, 0)],
          lambda t, a, z: (x+a*cos(t), y+a*sin(t), h+z+wave*sin(3*t)), count, mat)


def plaza(k):
    # Etched, smoked entrance leaves behind the existing transom and handles.
    for s in SIDES:
        k.box("Smoked door",(.717*s,-9.28,.64),(1.4,.04,2.3),GLASS)
        k.box("Kick plate",(.717*s,-9.38,.64),(1.36,.07,.15),SILVER)
        for i in SIDES:
            strip(k,"Angle bracket",(.49*s,-9.33,1.92+i*.27),(.88*s,-9.33,1.92),.035,.046,LIGHT)
    k.box("Header",(0,-9.36,3.02),(2.85,.17,.79),DARK)
    k.box("Threshold",(0,-9.46,3.03),(2.8,.04,.06),CYAN)
    for p in ds.L["districts"]["central-plaza"]["items"]:
        if p["type"] != "wayfinder":
            continue
        x,z = p["at"]
        k.box("Atlas case",(x,-z-.07,1.13),(.56,.16,.94),DARK)
        k.box("Atlas screen",(x,-z-.16,1.18),(.495,.04,.84),"CA_Screen")
        for dx,dy in ((-.15,.17),(.15,.17),(.15,-.1),(-.15,-.1),(0,-.21)):
            strip(k,"Route",(x,-z-.193,1.68),(x+dx,-z-.193,1.68+dy),.015,.018,CYAN)
            k.box("Station",(x+dx,-z-.205,1.65+dy),(.054,.02,.054),LIGHT)
        k.box("You are here",(x,-z-.21,1.64),(.08,.02,.08),GOLD)
        k.text("Map","MAP",(x,-z-.21,1.31),.091,LIGHT,resolution=1)
    # Split orbital mark. The footing stays in each existing fountain.
    for s in SIDES:
        x = 6.3*s
        for i in range(2):
            def orbit(t, r, z):
                return (x+s*(.48*r*cos(t)+.42*r*sin(t)+z),
                        -18-1.85*r*cos(t)+z*.22, 3.25+2.62*r*sin(t))
            radius = 1-.12*i
            sweep(k, "Meridian / arc", [(radius, -.115), (radius, .115),
                  (radius-.074, .115), (radius-.074, -.115)], orbit, 24, SHELL if not i else CYAN)
        for j in range(3):
            ring(k, "Ripple", x, -18, .69+j*.065, .68-j*.13, .06, .05, LIGHT, count=12)
        for j in range(9):
            h = .28+1.45*sin(pi*j/8)**2
            y = -15.4-.65*j
            k.tube("Fountain / filament", (x,y,.63), (x,y,.63+h), .055, CYAN, .016, sides=5, caps=False)
        # Arching canopy ribs, kept above the walking route
        for j in range(7):
            y = -10.1-j*.62
            strip(k, "Portico / blade", (s*2.9,y,4.53), (s*(6.1-j*.22),y,5.36-j*.08), .18,.22,SHELL)
        strip(k, "Portico / reveal", (s*6.1,-10.1,5.36), (s*4.78,-13.82,4.88), .095,.08,CYAN)
        strip(k, "Column fork", (s*3.6,-13.3,2.6), (s*4.9,-13.3,4.95), .14,.14,SILVER)
        for i in range(8):
            k.box("Guide", (s*2.46,-12-i*1.34,.313), (.065,1.19,.008), CYAN)
        for i in range(3):
            strip(k, "Arrival", (0,-19.25-i*.8,.326), (s*.66,-19.68-i*.8,.326), .115,.009,LIGHT)
        k.box("Door light", (s*3.14,-10,.64), (.082,.06,3.59), CYAN)
        for j in range(4):
            k.box("Reveal", (s*(3.49+j*.19),-10,.64), (.098,.13,3.88), "CA_Wood")
    ring(k,"Compass",0,-18,.314,3.72,.08,.01,SILVER,count=30)
    ring(k,"Compass",0,-18,.314,3.53,.04,.01,LIGHT,count=30)
    # Rising white outriggers enclose a blue glass core. Slender split crown.
    for q in range(4):
        def pt(u,v,h):
            return Matrix.Rotation(q*pi/2,3,'Z') @ Vector((u,-v,h))
        for i,(a,b,h0,h1) in enumerate(((6.52,5.72,6.2,22.6),(5.72,4.98,22.6,38.9),(4.98,4.34,38.9,51.5))):
            strip(k,"Exoframe",pt(-a,a,h0),pt(b,b,h1),.49,.36,SHELL)
            strip(k,"Data trace",pt(-a+.6,a,h0),pt(b+.6,b,h1),.095,.08,CYAN)
            strip(k,"Edge",pt(-a,a,h0),pt(-a,a,h1),.33,.48,SILVER)
            strip(k,"Sky lobby",pt(-a,a,h1),pt(a,a,h1),.33,.38,SHELL)
        strip(k,"Spire",pt(4.1,4.1,50.5),pt(2.3,2.3,63),.44,.46,SHELL)
    ring(k,"Beacon",0,0,59.1,5.25,.48,.48,SHELL,.48)
    ring(k,"Beacon edge",0,0,58.91,5.22,.19,.17,CYAN,.48)


def tech(k):
    # Terrace reveals and exterior bracing on Innovation Hub
    for i,(x,y,z,w) in enumerate(((57.5,47,12,17),(59.5,49,18,13),(61.5,51,23,9))):
        for s in SIDES:
            strip(k,"Fold", (x+s*w/2,y-.18,z-5.92),(x+s*(w/2-2),y-.18,z),.32,.42,SHELL)
        k.box("Lab lip",(x,y-.28,z-.32),(w+.9,.86,.35),DARK)
        k.box("Lab lamp",(x,y-.72,z-.2),(w,.06,.1),MINT)
        for t in range(2):
            k.box("Living screen",(x+w*.22,y-.51,z+.28*t),(w*.36,.66,.34),"CA_Leaves" if not t else "CA_LeafTip",taper=(.94,.73))
    # Enclosed service bridge between the hub and the data centre. No supports on the path.
    for z,m in ((6.52,DARK),(9.4,SHELL)):
        k.box("Truss chord",(74,53,z),(16.22,3.2,.26),m)
    k.box("Cable gallery",(74,53,6.78),(16.15,2.84,2.62),GLASS)
    for side in SIDES:
        for j in range(8):
            a = (66+j*2,53+1.52*side,6.76+(j%2)*2.64)
            b = (68+j*2,53+1.52*side,9.4-(j%2)*2.64)
            strip(k,"Truss web",a,b,.13,.18,SILVER)
        k.box("Transit",(74,53+1.63*side,6.6),(16,.09,.11),CYAN)
    # Pelican shelters share the existing solar posts, with no new at-grade obstruction.
    for x in (56,66):
        k.box("Shelter",(x,34,3.32),(10.12,2.2,.14),SHELL)
        k.box("Shelter light",(x,32.87,3.32),(9.96,.08,.08),MINT)
        for side in SIDES:
            strip(k,"Tie",(x+side*5,34,2.21),(x+side*3,34,3.32),.11,.11,SILVER)
            k.box("Induction pad",(x+side*.89,34.6,.531),(.24,.28,.014),DARK)
            # End hoops double as armrests and cycle locking rails on the free side.
            xx = x + side * 1.23
            for y in (34.39, 34.81):
                k.tube("Cycle stand", (xx,y,.50), (xx,y,.99), .038, SILVER, sides=6, caps=False)
            k.tube("Locking rail", (xx,34.35,.98), (xx,34.85,.98), .047, SILVER, sides=8)
            k.tube("Grip", (xx,34.48,.98), (xx,34.72,.98), .05, DARK, sides=8)
        # Flush slot drains under the long drip edge of each roof.
        k.box("Channel", (x,35.18,.068), (7.4,.16,.012), SILVER)
        for i in range(20):
            a = x-3.6+i*.36
            k.mesh("Slot", [(a,35.13,.087),(a+.29,35.13,.087),(a+.29,35.23,.087),(a,35.23,.087)],
                   [(0,1,2,3)],DARK)
    # A half planter occupies the back of the centre solar seat.
    k.box("Flower bed",(61,34.47,.52),(1.18,.41,.22),SHELL,taper=(1.05,1))
    for j in range(9):
        x = 60.51 + j*.122
        k.box("Shrub",(x,34.47,.74),(.153,.39,.19+.065*(j%2)),
              "CA_Leaves" if j%2 else "CA_LeafTip", taper=(.63,.68))
        k.box("Bloom",(x,34.43,.92+.065*(j%2)),(.086,.112,.07),
              "CA_CanvasWarm" if j%3 else "CA_Canvas", taper=(1.22,1.32))
    # North / south rack rhythm and two instrumented cooling banks
    for s in SIDES:
        x = 90+s*8.13
        for i in range(6):
            y = 44.6+4.54*i
            strip(k,"Radiator", (x,y,.4), (x,y+.33,10.6),.28,.32,SILVER)
            k.box("Telemetry",(x+.19*s,y+.19,2.6+i%3),(.08,.15,4.6),CYAN)
        for z in (1,9.92):
            k.box("Feed", (x,56,z), (.45,23.5,.35), DARK)
        for j in range(4):
            k.box("Activity", (90+s*(3+j*1.18),43.89,9.62),(1,.1,.3),BLUE if j%3 else CYAN)
    for s in SIDES:
        # branch motif over Open Source Lab
        for j in range(3):
            strip(k,"Branch", (60+s*2.5,78.84,4.7+j*2.5),
                  (60+s*8.86,78.84,7.7+j*2.5),.18,.22,SHELL)
        k.box("Repository spine",(60+s*2.6,78.78,3.85),(.12,.13,9.24),MINT)
    for i in range(4):
        k.box("Roof lantern",(60,81.2+4.5*i,15.58),(17.35,.27,.16),LIGHT)


def learning(k):
    # Book leaves open above the lower stone colonnade.
    for s in SIDES:
        for i in range(10):
            x = -58+s*(.55+i*1.04)
            h = 6.28+i*.18
            strip(k,"Reading wing", (x,48,5.66),(x,44.6+i*.12,h),.96,.19,
                  "CA_Wood" if i in (2,6) else SHELL)
        strip(k,"Reading light",(-58,44.55,6.19),(-58+s*10.2,45.72,7.99),.12,.14,GOLD)
        for j in range(4):
            k.box("Garden",(-58+s*(5.42+j*1.28),47.55,4.84),(1.27,.72,.47+.18*(j%2)),
                  "CA_Leaves" if j%2 else "CA_LeafTip",taper=(.84,.9))
    # Sun sails above the group tables, suspended from the pergola
    for i in range(3):
        a = -42+i*2.3
        points = [(a,55,3.4),(a+.1,50.4,3.05),(a+2.24,50.4,3.8),(a+2.2,55,3.4)]
        k.mesh("Reading sail",points,[(0,1,2),(0,2,3),(2,1,0),(3,2,0)],"CA_CanvasWarm" if i==1 else SHELL)
        strip(k,"Suspension",(a,58,3.36),(a+.1,50.4,3.05),.068,.068,SILVER)


def arena(k):
    # Three lobes pick out the gates from the stands.
    for z,r,w,d,m in ((11.1,13.26,.95,.57,SHELL),(10.87,13.22,.35,.19,PURPLE),
                      (12.05,8.5,.55,.34,DARK),(12.42,8.5,.35,.12,LIGHT)):
        ring(k,"Velocity", -60,-58,z,r,w,d,m,.82 if r>9 else .14,48)
    def node(a,r,z):
        return (-60+r*cos(a),-58+r*sin(a),z)
    for i in range(24):
        a = tau*i/24
        strip(k,"Stay",node(a,12.8,11.38+.82*sin(3*a)),node(a+.14,8.25,12.3),.22,.21,SILVER)
        strip(k,"Fin",node(a,12.12,4.68),node(a+.09,12.64,7.8),.32,.44,SHELL if i%3 else PURPLE)


def company(k):
    for s in SIDES:
        for z in (9.1,18.2,27.8):
            if s>0:
                # Round the building, not through it: people walk about on the floor behind the first belt.
                for size,y,h,mat,part in ((16.56,z,.29,DARK,"Garden belt"),(16.46,z+.3,.09,GOLD,"Brass trim")):
                    depth = size/2-7.62
                    for t in SIDES:
                        k.box(part,(58,-56+t*(size-depth)/2,y),(size,depth,h),mat)
                        k.box(part,(58+t*(size-depth)/2,-56,y),(depth,size-2*depth,h),mat)
            for j in range(6):
                k.box("Sky hedge",(58+s*(2+j*.95),-56+s*7.9,z+.42),
                      (.93,.58,.51+.22*(j%2)), "CA_Leaves" if j%3 else "CA_LeafTip",taper=(.9,.81))
        for j in range(3):
            x = 58+s*(5.5+j*1.07)
            strip(k,"Blade",(x,-47.79,8.44),(x,-47.79,30.8-j),.25,.46,SILVER)
            strip(k,"Crown",(x,-47.79,30.8-j),(x,-63.9,28.3),.29,.38,SILVER)
    for j in range(5):
        strip(k,"Sky bridge", (59, -40.2+j*.26,3.1),(65,-40.2+j*.26,3.1),.24,.19,"CA_Wood")


def market(k):
    for s in SIDES:
        for j in range(16):
            x = -7.5+j
            y = -84+6*s
            mat = ("CA_CanvasTeal",SHELL,"CA_CanvasWarm",SHELL)[j%4]
            strip(k,"Awning",(x,y,5.41),(x,y+1.97*s,4.55),.98,.12,mat)
            k.box("Valance",(x,y+1.97*s,4.27),(.98,.15,.32),mat)
        for j in range(4):
            x = -6+4*j
            for t in range(3):
                k.box("Beacon", (x+t*.28-.28,-84+6.04*s,6.57),(.15,.07,.36+.28*(t==1)),GOLD)
        for j in range(4):
            y = -47.2-6*j
            k.box("Display", (11.41*s,y,1.24),(.07,1.85,.81),DARK)
            for t in range(4):
                k.box("Price ticker",(11.36*s,y-.62+t*.4,1.45),(.05,.28,.23+.24*((j+t)%2)),MINT if j%2 else GOLD)


SETTINGS = dict(zip(("central-plaza","tech","learning","competition","company","marketplace"),
                    (plaza,tech,learning,arena,company,market)))

def horizon(k):
    """Two ranks of waterfront towers outside the traversable square.
    Back-facing service walls have no added trims. Keep below the CA beacon.
    """
    for side in range(4):
        turn = Matrix.Rotation(side*pi/2, 4, 'Z')
        start = len(k.parts)
        for i in range(17):
            x = (i-8)*19.5
            style = (i+side*2)%5
            y = 166 + 13*((2*i+side)%3)
            w = (15,18,11,19,14)[style]
            h = (28,44,22,16,36,49,23,15,25,39,51,31,19,33,24,45,20)[(i+4*side)%17]
            # Only the inner elevation is visible from the playable square.
            a,b = x-w/2,x+w/2
            u,v = y-6,y+6
            top = h*(1,.78,1,1,1.12)[style]
            k.mesh("Quay",[(a,u,0),(b,u,0),(b,v,0),(a,v,0),
                            (a,u,h),(b,u,top),(b,v,top),(a,v,h)],
                   [(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],
                   GLASS if style%2 else DARK)
            def leaf(x0,x1,z0,z1,mat):
                k.mesh("Louvre",[(x0,u-.12,z0),(x1,u-.12,z0),(x1,u-.12,z1),(x0,u-.12,z1)],[(0,1,2,3)],mat)
            if style in (0,2,4):
                k.box("Sail",(a+1,y-5,0),(w*.29,6,h*1.11),SHELL,taper=(.5,1))
                leaf(b-1,b-.61,h*.46,h*.96,CYAN)
            else:
                k.box("Lantern",(x,y,h*.77),(w*.52,8,h*.35),SILVER)
            for j in range(4):
                z = h*(.33+j*.14)
                leaf(a+3,b-2,z,z+.54,"CA_WindowLit" if (i+j)%3==0 else SILVER)
            if i%4==0:
                k.box("Podium",(x,y-9,0),(43,7,8+style),SILVER)
        bpy.context.view_layer.update()
        for o in k.parts[start:]:
            o.matrix_world = turn @ o.matrix_world


def group(name, kits):
    scene = bpy.context.scene
    section = bpy.data.collections.new(name)
    scene.collection.children.link(section)
    for k in kits:
        section.children.link(k.collection)
        scene.collection.children.unlink(k.collection)


def publish(folder, name, kits):
    path = folder/(name+'.glb')
    if path.exists():
        raise FileExistsError(path)
    group(name, kits)
    batches = [k.batch() for k in kits]
    report = ca.export_glb(batches,str(path))
    stage = batches[0].users_collection[0]
    for o in batches:
        bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.collections.remove(stage)
    print(name,sum(v["triangles"] for v in report["objects"].values()))


def district(folder,name):
    kits = []
    if ds.L["districts"][name]["paving"]:
        kits.append(ca.Kit("Ground"))
        ds.ground(kits[-1],name)
    k = ca.Kit("Setting")
    ds.setting(k,name)
    for o in k.parts:
        for mod in o.modifiers:
            if mod.type == 'BEVEL':
                mod.segments = 1
    ornament = ca.Kit("Architecture / "+name)
    SETTINGS[name](ornament)
    # Keep authoring pieces independent while exporting the same two-node contract.
    k.parts.extend(ornament.parts)
    group("Meridian / "+name,[ornament])
    publish(folder,"setting-"+name,[*kits,k])


def roads(folder):
    deck = ca.Kit("City_Ground")
    for maker in (streets.streets, streets.plaza, streets.tech):
        maker(deck)
    detail = ca.Kit("City_Details")
    streets.details(detail)
    quay = ca.Kit("Waterfront")
    horizon(quay)
    # Quantize the waterfront independently to preserve the curb seams.
    publish(folder,"city-streets",[deck,detail,quay])


CENTRES = [(0,0),(56,52),(90,56),(60,88),(-58,56),(-60,-58),(58,-56),(0,-84)]


def originals():
    for name, (x,y) in zip(lm.BUILDINGS,CENTRES,strict=True):
        k = lm.build(name)
        bpy.context.view_layer.update()
        for o in k.parts:
            o.matrix_world = Matrix.Translation((x,y,0)) @ o.matrix_world
        group("Landmark / "+name,[k])


def start():
    scene = bpy.context.scene
    if scene.objects or bpy.data.filepath or not scene.name.startswith('foundation-'):
        raise RuntimeError("Use the empty isolated MCP foundation process")
    scene.unit_settings.system = 'METRIC'
    cam = ca.studio((0,-7,5),(-14,-31,8),36,(960,576))
    cam.data.clip_end = 800
    scene.eevee.taa_render_samples = 6
    scene.eevee.use_raytracing = False


def checkpoint(folder, name):
    path = folder/(name+'.blend')
    if path.exists():
        raise FileExistsError(path)
    bpy.ops.file.pack_all()
    print(path, ca.save_blend(path))


def preview(folder, name, eye, target, lens=34):
    path = folder/(name+'.png')
    if path.exists():
        raise FileExistsError(path)
    cam = bpy.context.scene.camera
    ca.aim(cam,eye,target,lens)
    ca.render(path)
    print(path,path.stat().st_size)


def cameras():
    s = bpy.context.scene
    collection = bpy.data.collections.new("Cameras")
    s.collection.children.link(collection)
    for name, eye, target in (
        ("Overview",(74,-128,92),(0,0,16)),
        ("Hub",(61,16,11),(74,53,7)),
        ("Tower",(40,-78,30),(0,0,29)),
        ("Street",(0,-27,1.9),(0,-10,4)),
        ("Academy",(-60,29,6),(-58,56,5)),
        ("Arena",(-44,-32,9),(-60,-58,5)),
        ("Market",(14,-63,5),(0,-84,4)),
        ("HQ",(36,-33,12),(58,-56,11)),
    ):
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        collection.objects.link(cam)
        cam.data.clip_end = 800
        ca.aim(cam,eye,target,30)
    ca.aim(s.camera,(-10,-32,5),(0,-11,3.42),34)


def build(folder):
    """Pass a new staging directory. Inputs must never be production paths."""
    folder.mkdir(parents=True, exist_ok=False)
    start()
    roads(folder)
    for key in SETTINGS:
        district(folder,key)
    originals()
    cameras()
    checkpoint(folder,"meridian")
    preview(folder,"plaza",(-10,-32,5),(0,-11,3.42))
