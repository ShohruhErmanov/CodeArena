"""The city's streets with the Meridian waterfront, headless.

    node scripts/blender/run-blender.mjs scripts/blender/meridian_streets.py <new folder>/city-streets.glb <out.blend>

The output folder must not hold an earlier city-streets.glb. Publish with --position-bits=16 to public/assets/3d/meridian/.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import meridian as m

glb, blend = sys.argv[sys.argv.index("--") + 1:][:2]
m.ca.new_scene("CodeArena | Meridian streets")
Path(glb).parent.mkdir(parents=True, exist_ok=True)
m.roads(Path(glb).parent)
m.ca.save_blend(blend)
