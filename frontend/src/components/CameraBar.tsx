import { type CameraPreset, useConfigurator } from "../store/useConfigurator";

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: "front", label: "Front" },
  { id: "side", label: "Side" },
  { id: "rear", label: "Rear" },
  { id: "top", label: "Top" },
  { id: "wheel", label: "Wheel" },
];

export function CameraBar() {
  const camera = useConfigurator((s) => s.camera);
  const setCamera = useConfigurator((s) => s.setCamera);
  const autoRotate = useConfigurator((s) => s.autoRotate);
  const setAutoRotate = useConfigurator((s) => s.setAutoRotate);

  return (
    <div className="camera-bar" role="toolbar" aria-label="Camera">
      {PRESETS.map((p) => (
        <button key={p.id} className={camera === p.id ? "chip active" : "chip"} onClick={() => setCamera(p.id)}>
          {p.label}
        </button>
      ))}
      <button
        className={autoRotate ? "chip active" : "chip"}
        aria-pressed={autoRotate}
        onClick={() => setAutoRotate(!autoRotate)}
      >
        360°
      </button>
    </div>
  );
}
