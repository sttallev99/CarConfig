import { useEffect, useRef, useState } from "react";
import type { SendCommand, UnrealCommand, UnrealResponse } from "./messages";

type Props = {
  onReady: (send: SendCommand | null) => void;
  onResponse: (response: UnrealResponse) => void;
};

/**
 * Behaves like UnrealViewer but needs no Unreal and no GPU.
 * Same props, same messages - so the rest of the app cannot tell the difference.
 * Useful for development, tests and demos on a laptop.
 */
export function MockUnrealViewer({ onReady, onResponse }: Props) {
  const [log, setLog] = useState<string[]>([]);
  const onResponseRef = useRef(onResponse);
  onResponseRef.current = onResponse;

  useEffect(() => {
    const send: SendCommand = (command: UnrealCommand) => {
      setLog((l) => [`→ ${JSON.stringify(command)}`, ...l].slice(0, 12));
      // Pretend Unreal needs a moment to apply the change, then answers
      setTimeout(() => {
        const response: UnrealResponse =
          command.action === "setOption"
            ? { type: "applied", category: command.category, value: command.value }
            : { type: "ready" };
        setLog((l) => [`← ${JSON.stringify(response)}`, ...l].slice(0, 12));
        onResponseRef.current(response);
      }, 300);
    };
    onReady(send);
    return () => onReady(null);
  }, [onReady]);

  return (
    <div className="viewer-fill mock-viewer">
      <p className="mock-title">Unreal mock - messages that would go to the Unreal scene</p>
      <ul>
        {log.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
