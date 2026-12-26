import { addAfterEffect, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { BatchedMesh, Mesh, Scene } from "three";
import type { CharacterRuntime } from "@/features/character/runtime";
import { getTraffic } from "@/features/traffic/runtime";
import { getVehicleRuntimes } from "@/features/vehicles/runtime";
import { createFrameLog, usePerformance } from "./performanceStore";

/** Milliseconds between two readings: counting the scene for every frame would itself cost frames. */
const EVERY = 500;

function countScene(scene: Scene): { meshes: number; people: number } {
  let [meshes, people] = [0, 0];
  scene.traverseVisible((object) => {
    if (!(object as Mesh).isMesh) return;
    meshes += 1;
    if (object.name !== "city-people") return;
    const batch = object as BatchedMesh;
    for (let i = 0; i < batch.instanceCount; i += 1) if (batch.getVisibleAt(i)) people += 1;
  });
  return { meshes, people };
}

/** Measures while the panel is open. Lives in the canvas, renders nothing. */
export default function PerformanceProbe({ runtime }: { runtime: CharacterRuntime }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const log = createFrameLog();
    let last = performance.now();
    let told = last;
    // After the frame is drawn: renderer.info then describes this frame.
    return addAfterEffect(() => {
      const now = performance.now();
      log.add(now - last);
      last = now;
      if (now - told < EVERY) return;
      told = now;
      const { render, memory, programs } = gl.info;
      const [recent, long] = [log.over(0.5), log.over(10)];
      const traffic = getTraffic();
      usePerformance.getState().publish({
        ...countScene(scene),
        fps: recent.fps,
        averageFps: long.fps,
        frameTime: recent.mean,
        worstFrame: long.worst,
        drawCalls: render.calls,
        triangles: render.triangles,
        programs: programs?.length ?? 0,
        geometries: memory.geometries,
        textures: memory.textures,
        parkedCars: getVehicleRuntimes().length,
        trafficCars: traffic?.simulation.vehicles.length ?? 0,
        trafficCost: traffic?.cost ?? 0,
        trafficLights: traffic?.posts.length ?? 0,
        clip: runtime.clip,
      });
    });
  }, [gl, scene, runtime]);
  return null;
}
