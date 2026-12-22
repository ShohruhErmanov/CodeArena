"""Hero retrofits. Local south is -Y. All dimensions in metres."""
from math import sin, cos, pi, tau
from meridian import strip, ring, SHELL, SILVER, DARK, GOLD, LIGHT, CYAN, PURPLE, SIDES

WOOD = "CA_Wood"


def louvres(k, start, end, count, height, angle, finish, width=.32):
    """Rotating vertical sunshades across a recessed bay."""
    x0, y, z = start
    for i in range(count):
        t = i / (count - 1)
        a = angle * (.45 + .55*sin(pi*t))
        k.box("Brise soleil", (x0+(end-x0)*t,y,z), (width,.07,height), finish, rot_z=a)


def tower(k):
    # Deep timber-lined pockets flank the central glazed lift hall.
    for side in range(4):
        for s in SIDES:
            for level, (r,z,h) in enumerate(((6.3,6.6,15.4),(5.45,22.8,15.4),(4.6,39,11.35))):
                a = side*pi/2
                for j in range(3):
                    u, v = s*(r-.65-j*.36), r+.13
                    x, y = u*cos(a)+v*sin(a), u*sin(a)-v*cos(a)
                    k.box("Champagne pinstripe", (x,y,z), (.115,.4,h),
                          GOLD if j==0 else SILVER, rot_z=a+s*.34)
    for s in SIDES:
        x = s*6.56
        louvres(k, (x-1.47,-9.43,.65),x+1.47,10,3.92,s*.92,WOOD,.26)
        for z in (1.08,4.34):
            k.box("Lobby reveal",(x,-9.5,z),(3.36,.42,.09),LIGHT)
        # Stacked terrace gardens read as horizontal bands against vertical fins.
        for r,z in ((6.3,22.17),(5.45,38.35),(4.6,50.5)):
            k.box("Terrace soffit",(0,s*r,z),(r*2+.3,.98,.24),DARK)
            k.box("Soffit line",(0,s*(r+.49),z+.08),(2*r,.035,.052),LIGHT)


def hub(k):
    # Three south terraces. Blades open towards the garden end of each floor.
    for x,y,w,z in ((1.5,-5,17,6),(3.5,-3,13,12),(5.5,-1,9,18)):
        for i in range(int(w)-2):
            t = i/(w-3)
            h = 1.1+2.3*(.5+.5*cos(2*pi*t))
            u = x-w/2+1.5+i
            k.box("Porcelain fin",(u,y-.24,z+4.96-h),(.12,.5,h),SHELL,rot_z=.47-.94*t)
            k.box("Solar edge",(u,y-.3,z+4.93-h),(.14,.4,.065),"CA_AccentEmerald")
        k.box("Terrace beam",(x,y-.32,z+4.96),(w-.6,.68,.18),DARK)
    for s in SIDES:
        for i in range(3):
            k.box("Split jamb",(s*(1.9+i*.23),-6.83,.15),(.105,.46,3.42),SILVER)
    k.box("Transom",(0,-6.98,3.55),(5.07,.68,.13),LIGHT)


def cloud(k):
    # Switchboard pattern on both long elevations, increasing density towards the core.
    for s in SIDES:
        for j in range(11):
            y = (j-5)*2.02
            k.box("Heat exchanger",(s*8.03,y,3.36),(.31,.22,7.54),SILVER)
            for i in range(3):
                z = 4.1+i*2.23
                k.box("Switch blade",(s*8.17,y+.83,z),(.12,1.42,.36),DARK)
                k.box("Load index",(s*8.24,y+.48,z+.075),(.042,.19+.13*((i*7+j)%5),.18),
                      CYAN if (i+j)%4 else "CA_AccentBlue")
        for j in range(4):
            x = s*(3.35+.93*j)
            k.box("Intake mullion",(x,-11.98,3.2),(.13,.49,4.58),SILVER)
            k.box("Conduit",(x,-12.24,3.34),(.054,.05,2.12+.48*j),CYAN)


def lab(k):
    for s in SIDES:
        # A folded timber veil with a deep, alternating section.
        for j in range(8):
            y = -7.7+j*2.2
            for i in range(3):
                a,b = .95+i*3.88, .95+(i+1)*3.88
                y0 = y+(.68 if (i+j)%2 else -.68)
                strip(k,"Lamella",(s*9.06,y0,a),(s*9.06,2*y-y0,b),.18,.36,WOOD)
        for z in (4.84,8.71,12.57):
            k.box("Spandrel",(s*9.12,0,z),(.52,17.86,.14),SHELL)
            k.box("Reveal",(s*9.37,0,z-.06),(.03,17.83,.045),LIGHT)
        louvres(k,(s*6.25-2,-9.13,8.96),s*6.25+2,9,3.5,.95*s,WOOD)


HEROES = {"developer-tower": tower, "innovation-hub": hub, "cloud-data-center": cloud, "open-source-lab": lab}


def academy(k):
    # Glulam rafters, recessed cut-outs and brass keystones on the four roof bays.
    for bay in range(4):
        x = -8.25+bay*5.5
        for s in SIDES:
            for y in (-8.17, 8.17):
                strip(k,"Gable edge",(x+s*2.73,y,10.14),(x,y,13.99),.24,.24,WOOD)
                strip(k,"Book light",(x+s*2.47,y,10.12),(x,y,13.55),.066,.079,LIGHT)
            for j in range(1,5):
                y = -8+3.2*j
                strip(k,"Standing seam",(x+s*2.72,y,10.22),(x,y,14),.12,.12,SILVER)
        k.box("Keystone",(x,-8.15,12.97),(.21,.26,.92),GOLD)
        k.box("Reading room visor",(x,-7.68,9.21),(5.14,1.18,.14),WOOD)
    for x,label,accent in ((-8.25,"HTML","CA_AccentWarm"),(-5.5,"CSS",CYAN),(5.5,"JS",GOLD),(8.25,"React","CA_AccentBlue")):
        k.box("Studio transom",(x,-7.87,3.41),(2.18,.22,.81),DARK)
        k.box("Track",(x,-8,3.43),(2.17,.06,.064),accent)
        k.text("Studio",label,(x,-8.02,3.86),.35,LIGHT,resolution=1)


def stadium(k):
    # A folded, perforated titanium skirt. Its gaps expose the timber behind.
    for i in range(32):
        a = tau*i/32
        def point(r,da,z):
            return (r*cos(a+da),r*sin(a+da),z)
        p = point(12.29,-.077,5.23)
        q = point(12.94,.013,7.77)
        r = point(12.42,.092,7.77)
        t = point(12.83,-.052,5.9)
        # Paired outward and inward faces, like the existing market awnings.
        k.mesh("Pleated skin",[p,t,q,r],[(0,3,1),(1,3,2)],SILVER if i%4 else SHELL)
        k.mesh("Pleat lining",[p,t,q,r],[(1,3,0),(2,3,1)],DARK)
        strip(k,"Pace line",t,q,.093,.071,PURPLE if i%4 else LIGHT)
    for radius,z in ((3.35,11.85),(4.65,11.72),(6.95,11.44)):
        ring(k,"Oculus",0,0,z,radius,.12,.08,DARK,count=32)
    for i in range(16):
        a = tau*i/16
        strip(k,"Radial stay",(3.35*cos(a),3.35*sin(a),11.94),
              (6.95*cos(a),6.95*sin(a),11.54),.105,.08,SILVER)


HEROES.update({"learning-academy": academy, "coding-arena": stadium})


def company(k):
    # Vertical bronze screens frame the recessed garden and the sheltered lobby.
    for s in SIDES:
        for z in (9.95,20.35):
            for i in range(9):
                y = -6.8+i*1.7
                h = 5.88+.56*cos(i*pi/4)
                k.box("Bronze screen",(s*7.93,y,z),(.58,.13,h),WOOD,rot_z=.25*s)
                if i % 2 == 0:
                    k.box("Brass nose",(s*8.21,y+s*.07,z),(.083,.14,h),GOLD)
        for y in (-7.86,7.86):
            x = s*5.47
            louvres(k,(x-1.39,y,.31),x+1.39,6,7.52,s*.85,WOOD,.38)
            k.box("Reception lantern",(s*3.8,y,.43),(.075,.21,7.36),LIGHT)
        for z in (12.69,16.41,23.91,27.66):
            k.box("Gallery shading",(0,7.89*s,z),(15.52,.76,.14),SILVER)
            k.box("Gallery edge",(0,8.28*s,z),(15.52,.038,.09),GOLD)


def market(k):
    # Longitudinal purlins and a brass lip follow each of the four barrel vaults.
    for x in (-6,-2,2,6):
        def arc(i,y):
            a = pi*i/10
            return (x-2*cos(a),y,6.25+1.65*sin(a))
        for s in SIDES:
            for i in range(10):
                strip(k,"Vault trim",arc(i,6.09*s),arc(i+1,6.09*s),.13,.15,GOLD)
        for i in (2,5,8):
            strip(k,"Purlin",arc(i,-6),arc(i,6),.11,.12,WOOD)
    for s in SIDES:
        for j in range(5):
            y = -4+j*2
            k.box("Exhibit panel",(s*7.23,y,1.32),(.16,1.53,1.46),DARK)
            k.box("Project board",(s*7.33,y,1.44),(.06,1.31,1.19),"CA_Screen")
            for i in range(3):
                k.box("Exhibit key",(s*7.38,y-.39+.39*i,1.57),
                      (.05,.22,.27+.22*((i+j)%3)),("CA_CanvasWarm",CYAN,LIGHT)[(i+j)%3])
            k.box("Display shelf",(s*7.54,y,1.26),(.56,1.7,.083),WOOD)


HEROES.update({"company-hq": company, "developer-marketplace": market})
