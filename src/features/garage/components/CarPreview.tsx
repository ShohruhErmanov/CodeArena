import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo } from "react";
import { paintModel } from "@/features/vehicles/paint";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { assetUrl, MODEL_ASSETS, type OwnedCarCode } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";

function Car({ code, paint }: { code: OwnedCarCode; paint: string | null }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS[`car:${code}`]));
  // The same file may be out in the city: it is drawn there with nodes of its own.
  const model = useMemo(() => scene.clone(true), [scene]);
  useLayoutEffect(() => paintModel(model, paint), [model, paint]);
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
  return (
    <div role="img" aria-label={label} className="size-full touch-none">
      <Canvas dpr={[1, 1.75]} camera={{ position: [4.4, 1.9, 5.2], fov: 32 }} frameloop={still ? "demand" : "always"} gl={{ antialias: true, alpha: true }}>
        <FitView />
        <ambientLight intensity={0.5} />
        <directionalLight position={[4, 7, 5]} intensity={1.6} />
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={3.2} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[7, 3, 1]} />
          <Lightformer form="rect" intensity={1.4} position={[-6, 1.5, 1]} rotation-y={Math.PI / 2} scale={[6, 1.2, 1]} />
          <Lightformer form="rect" intensity={1.4} position={[6, 1.5, 1]} rotation-y={-Math.PI / 2} scale={[6, 1.2, 1]} />
          <Lightformer form="rect" intensity={0.5} color="#8fb4ff" position={[0, 1, -7]} scale={[12, 3, 1]} />
        </Environment>
        <ErrorBoundary key={code} fallback={null}>
          <Suspense fallback={null}>
            <Car code={code} paint={paint} />
            <ContactShadows position={[0, 0.005, 0]} opacity={0.75} scale={9} blur={1.8} far={2.5} resolution={256} frames={1} />
          </Suspense>
        </ErrorBoundary>
        <OrbitControls target={[0, 0.65, 0]} enablePan={false} minDistance={4.5} maxDistance={12} minPolarAngle={0.7} maxPolarAngle={1.52} autoRotate={!still} autoRotateSpeed={0.9} />
      </Canvas>
    </div>
  );
}
