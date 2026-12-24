import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { CanvasTexture, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type Group } from "three";
import { applyClimate } from "@/three/materials/climateMaterial";
import { openLayout } from "../layout";

/** The board of the billboard model, metres from the foot of its pole: middle, size, and the planes of its two faces. */
const BOARD = { y: 5.39, width: 5.95, height: 2.9, front: 0.29, back: 0.19 } as const;

/** The city advertises itself: the boards of the downloaded model are blank. Names of technologies need no translation. */
const POSTERS = [
  { from: "#16325c", to: "#2f7df6", big: "CodeArena", small: "HTML · CSS · JavaScript · React" },
  { from: "#0f3d33", to: "#23a26d", big: "Node.js", small: "Backend District" },
  { from: "#4a1d3f", to: "#e0567a", big: "</>", small: "CodeArena" },
] as const;

function paint({ from, to, big, small }: (typeof POSTERS)[number]): CanvasTexture {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [512, 248];
  const c = canvas.getContext("2d");
  if (c) {
    const sky = c.createLinearGradient(0, 0, 512, 248);
    sky.addColorStop(0, from);
    sky.addColorStop(1, to);
    c.fillStyle = sky;
    c.fillRect(0, 0, 512, 248);
    c.fillStyle = "rgba(255,255,255,0.09)";
    for (const [x, y, r] of [[440, 40, 110], [70, 230, 90], [300, 250, 60]] as const) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#ffffff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "700 84px 'Chakra Petch', system-ui, sans-serif";
    c.fillText(big, 256, 104, 470);
    c.font = "600 30px 'Chakra Petch', system-ui, sans-serif";
    c.fillText(small, 256, 188, 470);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Posters on both sides of every billboard, three designs in turn. */
export function Posters() {
  const group = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const boards = openLayout().decor.items.filter((i) => i.piece === "billboard");
    const plane = new PlaneGeometry(BOARD.width, BOARD.height);
    const up = new Vector3(0, 1, 0);
    const made = POSTERS.map((poster, k) => {
      const own = boards.filter((_, i) => i % POSTERS.length === k);
      const map = paint(poster);
      // A little light of its own: readable at night.
      const material = applyClimate(new MeshStandardMaterial({ name: "CA_Poster", map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.22, roughness: 0.6 }));
      const mesh = new InstancedMesh(plane, material, own.length * 2);
      own.forEach((b, i) => {
        for (const [side, z, turn] of [[0, BOARD.front, 0], [1, BOARD.back, Math.PI]] as const) {
          const at = new Matrix4().makeTranslation(b.x, b.y, b.z).multiply(new Matrix4().makeRotationAxis(up, b.yaw)).multiply(new Matrix4().makeTranslation(0, BOARD.y, z));
          mesh.setMatrixAt(i * 2 + side, at.multiply(new Matrix4().makeRotationAxis(up, turn)));
        }
      });
      mesh.name = "open-posters";
      mesh.computeBoundingSphere();
      return { mesh, material, map };
    });
    group.current?.add(...made.map((m) => m.mesh));
    invalidate();
    return () => {
      plane.dispose();
      for (const { mesh, material, map } of made) {
        mesh.removeFromParent();
        mesh.dispose();
        material.dispose();
        map.dispose();
      }
    };
  }, [invalidate]);
  return <group ref={group} name="open-posters" />;
}
