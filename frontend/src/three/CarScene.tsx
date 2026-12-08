import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, useProgress } from "@react-three/drei";
import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import { Car, type CarLook } from "./Car";
import type { CameraPreset } from "../store/useConfigurator";

// Where the camera goes for each preset: [camera position, point it looks at]
export const CAMERA_PRESETS: Record<CameraPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  front: { position: [5.4, 1.6, 3.6], target: [0, 0.6, 0] },
  side: { position: [0, 1.3, 7.2], target: [0, 0.6, 0] },
  rear: { position: [-5.4, 1.8, -3.6], target: [0, 0.6, 0] },
  top: { position: [0.01, 8.5, 0.01], target: [0, 0.5, 0] },
  wheel: { position: [3.4, 0.8, 3.6], target: [1.6, 0.35, 0.86] }, // front wheel on the camera side
};

type Props = {
  look: CarLook;
  camera: CameraPreset;
  cameraVersion: number;
  autoRotate: boolean;
  onUserInteract: () => void;
};

export function CarScene({ look, camera, cameraVersion, autoRotate, onUserInteract }: Props) {
  return (
    <>
      <Canvas shadows dpr={[1, 2]} camera={{ position: CAMERA_PRESETS.front.position, fov: 40 }}>
        <color attach="background" args={["#e8eaed"]} />

        {/* Studio lighting without downloading an HDR file: big glowing panels reflected in the paint */}
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 8, 5]} intensity={1.2} castShadow shadow-mapSize={[1024, 1024]} />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
          <Lightformer form="rect" intensity={2} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} />
          <Lightformer form="rect" intensity={2} position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
          <Lightformer form="ring" intensity={1.5} position={[0, 3, -8]} scale={4} />
        </Environment>

        <Suspense fallback={null}>
          <Car look={look} />
        </Suspense>

        {/* Soft shadow under the car */}
        <ContactShadows position={[0, 0.001, 0]} opacity={0.55} scale={12} blur={2.4} far={3} />
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[12, 64]} />
          <meshStandardMaterial color="#dcdfe3" />
        </mesh>

        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={3.5}
          maxDistance={12}
          maxPolarAngle={Math.PI / 2 - 0.05} // never look from below the floor
          autoRotate={autoRotate}
          autoRotateSpeed={0.8}
          onStart={onUserInteract} // the user grabbed the car -> stop auto-rotation
        />
        <CameraRig preset={camera} version={cameraVersion} />
      </Canvas>
      <LoadingOverlay />
    </>
  );
}

/**
 * Shown over the scene while the 3D model downloads. It is plain HTML outside the
 * <Canvas>, because an <Html> element inside a Suspense fallback breaks when it unmounts.
 */
function LoadingOverlay() {
  const active = useProgress((s) => s.active);
  const progress = useProgress((s) => s.progress);
  if (!active) return null;
  return <div className="viewer-loading muted small">Loading car… {Math.round(progress)}%</div>;
}

/** Smoothly flies the camera to a preset whenever the preset (or version) changes. */
function CameraRig({ preset, version }: { preset: CameraPreset; version: number }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const goal = useRef({ position: new THREE.Vector3(), target: new THREE.Vector3(), active: false });

  useEffect(() => {
    if (version === 0) return; // keep the initial camera on first render
    const p = CAMERA_PRESETS[preset];
    goal.current.position.set(...p.position);
    goal.current.target.set(...p.target);
    goal.current.active = true;
  }, [preset, version]);

  useFrame((_, delta) => {
    if (!goal.current.active || !controls) return;
    const t = 1 - Math.exp(-5 * delta); // frame-rate independent easing
    camera.position.lerp(goal.current.position, t);
    controls.target.lerp(goal.current.target, t);
    controls.update();
    if (camera.position.distanceTo(goal.current.position) < 0.01) goal.current.active = false;
  });

  return null;
}
