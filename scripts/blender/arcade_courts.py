"""District inlays and installation work, in world coordinates."""
from math import sin, cos, pi, tau
from meridian import strip, ring, SHELL, SILVER, DARK, GOLD, LIGHT, CYAN, PURPLE, SIDES


def plaza(k):
    # A suspended astrolabe on each fountain's existing axle.
    for s in SIDES:
        x = 6.3*s
        k.lathe("Reflector",[(0,0),(.31,.1),(.42,.31),(.31,.56),(0,.68)],
                GOLD,(x,-18,2.91),sides=12)
        for i in range(12):
            a = tau*i/12
            def rim(r):
                return (x+s*(.48*cos(a)+.42*sin(a))*r,-18-1.85*cos(a)*r,3.25+2.62*sin(a)*r)
            strip(k,"Hour marker",rim(.84),rim(.69 if i%3==0 else .77),.075,.075,GOLD)
        k.tube("Dial axle",(x,-18,.73),(x,-18,3.19),.032,SILVER,sides=6)
    # Brass index set into the existing promenade, clear of the two main paths.
    for i in range(40):
        a = tau*i/40
        k.box("Compass rose",(3.98*cos(a),-18+3.98*sin(a),.314),
              (.64 if i%5==0 else .28,.083,.009),GOLD if i%5==0 else DARK,rot_z=a)
    for s in SIDES:
        for i in range(6):
            k.box("Stone joint",(s*1.78,-15-i*1.2,.309),(1.06,.04,.009),"CA_Stone")


def inlay(k,x,y,length,width,angle,mat,h=.073):
    # Single upward-facing, non-colliding pavement insert.
    def at(u,v):
        return (x+u*cos(angle)-v*sin(angle), y+u*sin(angle)+v*cos(angle), h)
    k.mesh("Setts",[at(a*length/2,b*width/2) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))],
           [(0,1,2,3)],mat)


def tech(k):
    # Recessed conductor lines turn at 45 degrees to point at the hub.
    for s in SIDES:
        for i in range(3):
            x = 56+s*(1.9+i*.31)
            y = 38.25 + .34*i
            inlay(k,x,42+.17*i,3.7-.34*i,.085,pi/2,DARK)
            inlay(k,x+s*.95,y+.95,2.68,.085,-s*pi/4,DARK)
            inlay(k,x+s*3.9,y,5.9,.085,0,DARK)
            inlay(k,x+s*6.8,y,.27,.27,pi/4,CYAN,.081)
    # Exterior shading on the existing elevated gallery.
    for i in range(13):
        x = 66.8+i*1.2
        strip(k,"Gallery sunscreen",(x,51.09,8.58),(x,51.55,9.78),.24,.18,SILVER)
        k.box("Gallery top",(x,53,9.72),(.24,3.08,.1),SHELL)


COURTS = {"central-plaza": plaza, "tech": tech}


def learning(k):
    # Shaded work tables share the existing study pavilion. Books and task lamps
    # sit on the tables, never in a circulation lane.
    for x,y in ((-40.8,53.4),(-36.4,53.4),(-36.4,49.4)):
        for i in range(3):
            k.box("Folio",(x,y,.82+i*.059),(.34,.32,.059),
                  (DARK,"CA_CanvasWarm",SHELL)[i],rot_z=i*.14)
        k.tube("Task lamp",(x-.68,y,.82),(x-.68,y,1.26),.023,SILVER,sides=6)
        k.box("Shade",(x-.54,y,1.26),(.34,.09,.057),DARK)
        k.box("Diffuser",(x-.5,y,1.246),(.21,.08,.014),LIGHT)
    for i in range(32):
        a = tau*i/32
        inlay(k,-80+7.79*cos(a),55.6+7.79*sin(a),.48,.14,a,GOLD if i%4 else DARK)


def competition(k):
    # Running lanes and the timing line follow the north concourse.
    for j in range(3):
        for i in range(17):
            a = .45+i*.14
            r = 14.4+j*.53
            inlay(k,-60+r*cos(a),-58+r*sin(a),1.76,.13,a+pi/2,PURPLE if j==1 else DARK)
    for i in range(18):
        for j in range(2):
            inlay(k,-63.4+i*.4,-38-j*.4,.36,.36,0,SHELL if (j+i)%2 else DARK)


COURTS.update({"learning": learning, "competition": competition})


def company(k):
    # Bronze ripples around reed islands inside the existing reflecting pool.
    for i in range(5):
        x,y = 45.9+.55*(-1)**i,-55-i*.98
        ring(k,"Pool inlay",x,y,.461,.41,.042,.02,GOLD,count=14)
        for j in range(7):
            a = tau*j/7
            k.tube("Reed",(x+.12*cos(a),y+.12*sin(a),.45),
                   (x+.32*cos(a),y+.32*sin(a),.83+.28*sin(3*a)),.045,
                   "CA_LeafTip" if j%2 else "CA_Leaves",.009,sides=4,caps=False)
    for x in (59,65):
        for j in range(8):
            k.box("Pavilion sunshade",(x-1.7+j*.48,-40.2,2.92),(.27,3.72,.12),SILVER)
        k.box("Garden tray",(x,-41.92,2.93),(3.44,.34,.18),DARK)
        for j in range(8):
            k.box("Herbs",(x-1.47+.42*j,-41.92,3.1),(.42,.32,.2+.12*(j%2)),
                  "CA_Leaves" if j%3 else "CA_LeafTip",taper=(.82,.86))


def market(k):
    # Tensioned festival pennants suspended from the existing light standards.
    for row,y in enumerate((-50.2,-57.2,-64.2)):
        def at(t):
            return (t,y,3.97+.014*t*t)
        for i in range(16):
            x = i-7.5
            strip(k,"Cable",at(x-.5),at(x+.5),.036,.036,SILVER)
            mat = ("CA_CanvasWarm",SHELL,"CA_CanvasTeal",GOLD)[(i+row)%4]
            pts = [at(x-.38),at(x+.38),(x+.08,y-.13,at(x)[2]-.58)]
            k.mesh("Bunting",pts,[(0,1,2)],mat)
            k.mesh("Reverse",pts,[(2,1,0)],mat)
    for s in SIDES:
        for i in range(24):
            inlay(k,s*9.65,-43.2-i,.72,.27,s*pi/4,GOLD if i%4 else DARK)


COURTS.update({"company": company, "marketplace": market})
