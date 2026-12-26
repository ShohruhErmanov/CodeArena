import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { Suspense, useLayoutEffect, useMemo, useState } from "react";
import { paintModel } from "@/features/vehicles/paint";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { ownedCarAsset, ownedCarUrl } from "@/features/vehicles/ownedCarUrl";
import type { OwnedCarCode } from "@/three/loaders/assetRegistry";
import { forgetFailedGLTF, useManagedGLTF } from "@/three/loaders/useManagedGLTF";

function Car({ code, paint, onReady }: { code: OwnedCarCode; paint: string | null; onReady: (code: OwnedCarCode) => void }) {
  const { scene } = useManagedGLTF(ownedCarUrl(code));
  // The same file may be out in the city: it is drawn there with nodes of its own.
  const model = useMemo(() => scene.clone(true), [scene]);
  useLayoutEffect(() => paintModel(model, paint, ownedCarAsset(code)), [model, paint, code]);
  useLayoutEffect(() => onReady(code), [onReady, code]);
  return <primitive object={model} />;
}

/** The whole car in a window of any shape: further away in a narrow one. */
function FitView() {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  useLayoutEffect(() => {
    camera.position.setLength(Math.min(11, 7 * Math.max(1, 1.75 / aspect)));
  }, [camera, aspect]);
  return null;
}

/** The real model of a car on a turntable, the one that is driven later. The light is made here: nothing is fetched. */
export default function CarPreview({ code, paint, label }: { code: OwnedCarCode; paint: string | null; label: string }) {
  const still = useMemo(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false, []);
  const t = useT();
  const [ready, setReady] = useState<OwnedCarCode | null>(null);
  const [failed, setFailed] = useState<OwnedCarCode | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = () => {
    forgetFailedGLTF(ownedCarUrl(code));
    setFailed(null);
    setAttempt((n) => n + 1);
  };
  return (
    <div className="relative size-full">
      <div role="img" aria-label={label} className="size-full touch-none">
        <Canvas dpr={[1, 1.75]} camera={{ position: [4.4, 1.9, 5.2], fov: 32 }} frameloop={still ? "demand" : "always"} gl={{ antialias: true, alpha: true }}>
          <FitView />
          <ambientLight intensity={0.8} />
          <directionalLight position={[4, 7, 5]} intensity={1.6} />
          <Environment resolution={128} frames={1}>
            <Lightformer form="rect" intensity={3.2} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[7, 3, 1]} />
            <Lightformer form="rect" intensity={2.6} position={[-6, 1.5, 1]} rotation-y={Math.PI / 2} scale={[6, 1.2, 1]} />
            <Lightformer form="rect" intensity={2.6} position={[6, 1.5, 1]} rotation-y={-Math.PI / 2} scale={[6, 1.2, 1]} />
            <Lightformer form="rect" intensity={1.6} color="#8fb4ff" position={[0, 1, -7]} scale={[12, 3, 1]} />
            {/* The camera's side: without it black paint has nothing to reflect. */}
            <Lightformer form="rect" intensity={1.2} position={[0, 2.2, 8]} scale={[12, 2, 1]} />
          </Environment>
          <ErrorBoundary key={`${code} ${attempt}`} fallback={null} onError={() => setFailed(code)}>
            <Suspense fallback={null}>
              <Car code={code} paint={paint} onReady={setReady} />
              <ContactShadows position={[0, 0.005, 0]} opacity={0.75} scale={9} blur={1.8} far={2.5} resolution={256} frames={1} />
            </Suspense>
          </ErrorBoundary>
          <OrbitControls target={[0, 0.65, 0]} enablePan={false} minDistance={4.5} maxDistance={12} minPolarAngle={0.7} maxPolarAngle={1.52} autoRotate={!still} autoRotateSpeed={0.9} />
        </Canvas>
      </div>
      {failed === code ? (
        <div role="alert" className="absolute inset-0 grid place-content-center justify-items-center gap-3 p-4 text-center text-sm">
          <p>{t("garage.shop.previewFailed")}</p>
          <Button variant="secondary" onClick={retry}><RotateCcw /> {t("garage.retry")}</Button>
        </div>
      ) : ready !== code && (
        <p role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted">
          <LoaderCircle aria-hidden="true" className="size-5 motion-safe:animate-spin" /> {t("garage.loading")}
        </p>
      )}
    </div>
  );
}
