"""Instancing masters. Spread pieces across the source contact sheet only."""
from math import cos, sin

from mathutils import Matrix, Vector
import bpy

import city_kit
from meridian import strip, SILVER, DARK, LIGHT


def architecture(k):
    if not k.name.startswith("Storey"):
        return
    style = k.name[-1]
    # Alternate recessed lintels, bronze screens, transoms and ceramic shadow joints.
    for side in range(4):
        if style == "A":
            for u in (-2.8, 0, 2.8):
                k.pane(side,u,4.19,2.96,2.18,.16,DARK)
        elif style == "B":
            for u in (-2.6, 1.5):
                k.pane(side,u,4.4,2.66,2.12,.084,SILVER)
        elif style == "C":
            k.pane(side,0,4.45,2.98,8.81,.14,DARK)
            k.pane(side,0,4.45,.31,8.81,.12,SILVER)
        else:
            k.pane(side,0,4.515,.86,8.44,.12,DARK)


def furniture(k):
    if k.name in ("Plaza_Tree","Street_Tree"):
        # Stretch the crown into wind-swept fans. Reuse the leaf cards, vary
        # their tint and keep the trunk, grate and planter footprint unchanged.
        for part in k.parts:
            if part.name.startswith(("Crown","Leaves")):
                for v in part.data.vertices:
                    if v.co.z < 2:
                        continue
                    x,y,z = v.co
                    v.co.x += .17*(z-3.3)+.13*sin(y*4+z*2)
                    v.co.y += .14*cos(x*3+z)
                    v.co.z += .13*sin(y*2.8+x*3.7)
                if part.name.startswith("Leaves"):
                    part.data.materials[0] = city_kit.ca.material("CA_LeafTip")
                part.data.update()
    elif k.name == "Street_Light":
        strip(k,"Brace",(0,0,4.91),(0,-.88,5.71),.064,.085,SILVER)
    elif k.name == "Plaza_Lamp":
        k.box("Lantern",(0,0,3.48),(.17,.17,.22),LIGHT)
        k.box("Rain cap",(0,0,3.7),(.25,.25,.046),DARK)
    elif k.name == "Bench":
        for s in (-1,1):
            strip(k,"Armrest",(s*.75,.21,.632),(s*.75,-.17,.61),.054,.053,DARK)
            k.box("Support",(s*.75,-.16,.45),(.05,.05,.16),DARK)
    elif k.name == "Planter":
        k.box("Identification plaque",(0,-.42,.21),(.28,.04,.075),SILVER)


def kit(name):
    buildings = name == "building-kit"
    parts = city_kit.build("buildings" if buildings else "props")
    for i,k in enumerate(parts):
        (architecture if buildings else furniture)(k)
        bpy.context.view_layer.update()
        # Kit.batch subtracts the origin, so all GLB nodes stay at (0,0,0).
        step,columns = (12,6) if buildings else (5,5)
        k.origin = Vector(((i%columns)*step,(i//columns)*step,0))
        for obj in k.parts:
            obj.matrix_world = Matrix.Translation(k.origin) @ obj.matrix_world
    return parts
