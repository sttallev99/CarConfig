import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { OptionParams } from "../api/types";

/** Everything the 3D car needs to know, built from the selected options' params. */
export type CarLook = {
  paint: OptionParams; // color, finish
  wheels: OptionParams; // color (rim tint)
  interior: OptionParams; // color (seats); none = original black vinyl
  packages: OptionParams; // trim, hood, glass
};

const MODEL_URL = "/models/AmericanMuscle.glb";

type Material = THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
type PartName = "paint" | "hood" | "wheels" | "seats" | "trim" | "glass";

/**
 * Which meshes each configurable part is made of, by the names inside the glTF file.
 * Mesh names follow "<Part>_<material>_0", e.g. "Door_FL_body_0" or "Wheel_RR_RIMMUSCLE_01_0".
 */
const PARTS: Record<PartName, (mesh: THREE.Mesh, material: Material) => boolean> = {
  paint: (mesh, mat) => mat.name === "body" && !mesh.name.startsWith("Hood"), // Body, doors, trunk lid
  hood: (mesh) => mesh.name.startsWith("Hood_body"),
  wheels: (_, mat) => mat.name === "RIMMUSCLE_01", // all four wheels
  seats: (mesh) => mesh.name.startsWith("Seats"),
  trim: (mesh, mat) => /^(Grill|Bumper_rear|Splitter_Front)/.test(mesh.name) || mat.name === "GENERIC_BADGES",
  glass: (_, mat) => mat.name === "UCB_GLASS_CLEAN", // windshield, door glass, rear glass
};

type Slot = { material: Material; original: Material };

/**
 * The car from AmericanMuscle.glb. Every mesh gets its own copy of its material, so
 * parts that share a material in the file (e.g. hood and body) can be changed separately.
 * The file's car faces +z; it is turned to face +x like the camera presets expect.
 */
export function Car({ look }: { look: CarLook }) {
  const { scene } = useGLTF(MODEL_URL);

  const car = useMemo(() => {
    const root = scene.clone(true);
    const parts = Object.fromEntries(Object.keys(PARTS).map((p) => [p, [] as Slot[]])) as Record<PartName, Slot[]>;
    const materials: Material[] = [];

    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj.name === "Plane") {
        obj.visible = false; // the file's own ground plane; the scene has its own floor
        return;
      }
      const material = (obj.material as Material).clone();
      obj.material = material;
      obj.castShadow = !material.transparent; // glass should not throw dark shadows
      obj.receiveShadow = true;

      for (const part of Object.keys(PARTS) as PartName[]) {
        if (PARTS[part](obj, material)) {
          const original = material.clone();
          parts[part].push({ material, original });
          materials.push(original);
        }
      }
      materials.push(material);
    });
    return { root, parts, materials };
  }, [scene]);

  useEffect(() => () => car.materials.forEach((m) => m.dispose()), [car]);

  useEffect(() => applyLook(car.parts, look), [car, look]);

  return (
    <group rotation-y={Math.PI / 2}>
      <primitive object={car.root} />
    </group>
  );
}

/** Puts the selected options onto the materials of the parts. */
function applyLook(parts: Record<PartName, Slot[]>, look: CarLook) {
  const paintColor = look.paint.color ?? "#0b0b0c";
  const matte = look.paint.finish === "matte";

  for (const { material } of parts.paint) setPaint(material, paintColor, matte);
  for (const { material } of parts.hood) {
    if (look.packages.hood === "black") setPaint(material, "#141414", true); // satin black
    else setPaint(material, paintColor, matte);
  }

  // The rim texture is chrome-like, so a multiply tint colours the rim; the black tyre stays black
  for (const { material } of parts.wheels) material.color.set(look.wheels.color ?? "#ffffff");

  // Coloured upholstery: drop the dark vinyl texture, keep the normal map for the stitching
  for (const { material, original } of parts.seats) {
    const color = look.interior.color;
    const map = color ? null : original.map;
    if (material.map !== map) {
      material.map = map;
      material.needsUpdate = true; // texture on/off changes the shader
    }
    if (color) material.color.set(color);
    else material.color.copy(original.color);
  }

  const blackout = look.packages.trim === "black";
  for (const { material, original } of parts.trim) {
    material.color.copy(original.color).multiplyScalar(blackout ? 0.12 : 1);
  }

  const tinted = look.packages.glass === "tinted";
  for (const { material, original } of parts.glass) {
    material.color.copy(original.color).multiplyScalar(tinted ? 0.25 : 1);
    material.opacity = tinted ? 0.85 : original.opacity;
  }
}

function setPaint(material: Material, color: string, matte: boolean) {
  material.color.set(color);
  material.metalness = matte ? 0.3 : 0.2;
  material.roughness = matte ? 0.55 : 0.12;
  if (material instanceof THREE.MeshPhysicalMaterial) {
    material.clearcoat = matte ? 0 : 1;
    material.clearcoatRoughness = 0.04;
  }
}

useGLTF.preload(MODEL_URL);
