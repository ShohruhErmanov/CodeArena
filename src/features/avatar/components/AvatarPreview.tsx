import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import type { Camera } from "three";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { QUALITY_PROFILES } from "@/features/world/config/quality";
import { useWorldStore } from "@/features/world/store/worldStore";
import { applyToneMapping } from "@/three/lighting/atmosphere";
import { SceneLighting } from "@/three/lighting/SceneLighting";
import { AvatarAnimator } from "../animations/AvatarAnimator";
import { useDressedAvatar } from "../model/useDressedAvatar";

export type PreviewView = "face" | "body" | "back";

/** Camera distance and height in metres, and the turn of the avatar in degrees. */
const VIEWS: Record<PreviewView, { label: string; distance: number; height: number; turn: number }> = {
  // Framed for the player character (1.86 m, eyes at about 1.72 m).
  face: { label: "Face", distance: 1.35, height: 1.72, turn: -20 },
  body: { label: "Front", distance: 4.6, height: 0.98, turn: -20 },
  back: { label: "Back", distance: 4.6, height: 0.98, turn: 150 },
};

function aim(camera: Camera, distance: number, height: number): void {
  camera.position.set(0, height + distance * 0.04, distance);
  camera.lookAt(0, height, 0);
  camera.updateMatrixWorld();
}

function StandingAvatar({ view, turn }: { view: PreviewView; turn: number }) {
  // The same files as the avatar in the world, so nothing is downloaded twice.
  const detail = useWorldStore((s) => QUALITY_PROFILES[s.resolvedTier].avatarDetail);
  const { body, clips, wardrobe } = useDressedAvatar(detail, false);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const animator = new AvatarAnimator(body.root, clips);
    animator.settle();
    invalidate();
    return () => animator.dispose();
  }, [body, clips, invalidate]);
  useLayoutEffect(() => {
    aim(camera, VIEWS[view].distance, VIEWS[view].height);
    invalidate();
  }, [camera, view, invalidate]);
  return (
    <group rotation-y={(turn * Math.PI) / 180}>
      <primitive object={body.root} dispose={null} />
      {wardrobe}
    </group>
  );
}

const wrap = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180;

/** The avatar on a turntable. Draws only when something changes. */
export function AvatarPreview({ view, onView }: { view: PreviewView; onView: (view: PreviewView) => void }) {
  const [turn, setTurn] = useState(VIEWS[view].turn);
  const [shown, setShown] = useState(view);
  const dragFrom = useRef<number | null>(null);
  if (shown !== view) {
    setShown(view);
    setTurn(VIEWS[view].turn);
  }
  const drag = (event: PointerEvent) => {
    if (dragFrom.current === null) return;
    const moved = event.clientX - dragFrom.current;
    dragFrom.current = event.clientX;
    setTurn((t) => wrap(t + moved * 0.8));
  };
  const stop = () => {
    dragFrom.current = null;
  };
  return (
    <div>
      <div
        className="h-52 cursor-grab touch-pan-y overflow-hidden rounded-lg border border-line bg-surface-raised active:cursor-grabbing sm:h-96"
        onPointerDown={(event) => {
          dragFrom.current = event.clientX;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={drag}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        <ErrorBoundary fallback={<p className="p-4 text-sm text-muted">The preview is not available. Your choices still apply.</p>}>
          <Canvas
            frameloop="demand"
            dpr={[1, 2]}
            camera={{ fov: 26, near: 0.1, far: 20 }}
            gl={{ antialias: true, stencil: false }}
            onCreated={({ gl }) => {
              gl.domElement.setAttribute("role", "img");
              gl.domElement.setAttribute("aria-label", "Preview of your developer");
              applyToneMapping(gl);
            }}
          >
            <SceneLighting shadows={false} shadowMapSize={0} shadowExtent={2} environmentResolution={64} />
            <directionalLight position={[1.5, 2.5, 4]} intensity={1.6} />
            <Suspense fallback={null}>
              <StandingAvatar view={view} turn={turn} />
            </Suspense>
          </Canvas>
        </ErrorBoundary>
      </div>
      <div className="mt-2 flex gap-2">
        {(Object.keys(VIEWS) as PreviewView[]).map((id) => (
          <Button key={id} size="sm" variant="secondary" className="h-9 flex-1" aria-pressed={view === id} onClick={() => onView(id)}>
            {VIEWS[id].label}
          </Button>
        ))}
      </div>
      <label className="mt-2 flex items-center gap-3 text-sm text-muted">
        Turn
        <input
          type="range"
          min={-180}
          max={180}
          step={5}
          value={Math.round(turn)}
          onChange={(event) => setTurn(Number(event.target.value))}
          className="w-full accent-primary"
        />
      </label>
    </div>
  );
}
