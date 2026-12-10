import { paramsFor, useConfigurator } from "../store/useConfigurator";
import { CarScene } from "../three/CarScene";
import { MockUnrealViewer } from "../unreal/MockUnrealViewer";
import { UnrealViewer } from "../unreal/UnrealViewer";
import { useUnrealBridge } from "../unreal/useUnrealBridge";

// Address of the Pixel Streaming signalling server; override it in frontend/.env
const SIGNALLING_URL = import.meta.env.VITE_SIGNALLING_URL ?? `ws://${location.hostname}:80`;

/** Shows the car with the chosen renderer: three.js in the browser, or Unreal (real or mock). */
export function Viewer() {
  const data = useConfigurator((s) => s.data);
  const selection = useConfigurator((s) => s.selection);
  const renderer = useConfigurator((s) => s.renderer);
  const camera = useConfigurator((s) => s.camera);
  const cameraVersion = useConfigurator((s) => s.cameraVersion);
  const autoRotate = useConfigurator((s) => s.autoRotate);
  const setAutoRotate = useConfigurator((s) => s.setAutoRotate);
  const bridge = useUnrealBridge();

  if (renderer === "unreal") {
    return (
      <>
        <UnrealViewer signallingUrl={SIGNALLING_URL} onReady={bridge.onReady} onResponse={bridge.onResponse} />
        {bridge.lastResponse?.type === "applied" && (
          <div className="unreal-ack">
            ✓ Unreal: {bridge.lastResponse.category} → {bridge.lastResponse.value}
          </div>
        )}
      </>
    );
  }
  if (renderer === "mock") {
    return <MockUnrealViewer onReady={bridge.onReady} onResponse={bridge.onResponse} />;
  }

  const look = {
    paint: paramsFor(data, selection, "paint"),
    wheels: paramsFor(data, selection, "wheels"),
    interior: paramsFor(data, selection, "interior"),
    packages: paramsFor(data, selection, "packages"),
  };
  return (
    <CarScene
      look={look}
      camera={camera}
      cameraVersion={cameraVersion}
      autoRotate={autoRotate}
      onUserInteract={() => setAutoRotate(false)}
    />
  );
}
