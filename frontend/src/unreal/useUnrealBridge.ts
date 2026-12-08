import { useCallback, useEffect, useRef, useState } from "react";
import { useConfigurator } from "../store/useConfigurator";
import type { SendCommand, UnrealResponse } from "./messages";

/**
 * Keeps the Unreal scene in sync with the configurator state.
 * Whenever the selection or camera changes, it sends only what changed.
 */
export function useUnrealBridge() {
  const selection = useConfigurator((s) => s.selection);
  const camera = useConfigurator((s) => s.camera);
  const cameraVersion = useConfigurator((s) => s.cameraVersion);
  const autoRotate = useConfigurator((s) => s.autoRotate);

  const [send, setSend] = useState<SendCommand | null>(null);
  const [lastResponse, setLastResponse] = useState<UnrealResponse | null>(null);
  const sent = useRef<Record<string, string>>({}); // what Unreal already shows, per category

  // Called by the viewer when it is ready (or null when it goes away)
  const onReady = useCallback((fn: SendCommand | null) => {
    sent.current = {}; // a new connection knows nothing yet -> resend everything
    setSend(() => fn);
  }, []);

  // Selection -> setOption commands (one per selected option that Unreal doesn't show yet)
  useEffect(() => {
    if (!send) return;
    for (const [category, codes] of Object.entries(selection)) {
      const value = codes.join(","); // multi-select categories send a comma-separated list
      if (sent.current[category] !== value) {
        send({ action: "setOption", category, value });
        sent.current[category] = value;
      }
    }
  }, [send, selection]);

  useEffect(() => {
    if (send && cameraVersion > 0) send({ action: "camera", preset: camera });
  }, [send, camera, cameraVersion]);

  useEffect(() => {
    if (send) send({ action: "autoRotate", enabled: autoRotate });
  }, [send, autoRotate]);

  return { onReady, onResponse: setLastResponse, lastResponse };
}
