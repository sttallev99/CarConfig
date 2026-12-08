import { useEffect, useRef, useState } from "react";
import { selectedCodes, useConfigurator } from "../store/useConfigurator";

type LiveMessage = { type: "selection"; option_codes: string[] };

/**
 * Connects to /ws/sessions/{sessionId}. Local changes are sent to the others,
 * changes from the others are applied locally.
 * The host (the device that started the session) sends its state as soon as it connects.
 */
export function useLiveSync(sessionId: string | null, isHost: boolean) {
  const data = useConfigurator((s) => s.data);
  const selection = useConfigurator((s) => s.selection);
  const applyCodes = useConfigurator((s) => s.applyCodes);
  const [connected, setConnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const applyingRemote = useRef(false); // true while we apply a change that came from another device

  useEffect(() => {
    if (!sessionId || !data) return;
    const protocol = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${location.host}/ws/sessions/${encodeURIComponent(sessionId)}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      if (isHost) {
        const message: LiveMessage = { type: "selection", option_codes: selectedCodes(useConfigurator.getState().selection) };
        ws.send(JSON.stringify(message));
      }
    };
    ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data) as LiveMessage;
      if (message.type === "selection") {
        applyingRemote.current = true;
        applyCodes(message.option_codes);
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [sessionId, isHost, data, applyCodes]);

  // Send local changes (but not the ones we just received - that would echo forever)
  useEffect(() => {
    if (applyingRemote.current) {
      applyingRemote.current = false;
      return;
    }
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN) {
      const message: LiveMessage = { type: "selection", option_codes: selectedCodes(selection) };
      ws.send(JSON.stringify(message));
    }
  }, [selection]);

  return { connected };
}
