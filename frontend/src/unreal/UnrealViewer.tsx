import { useEffect, useRef, useState } from "react";
import { Config, PixelStreaming } from "@epicgames-ps/lib-pixelstreamingfrontend-ue5.6";
import { RESPONSE_CHANNEL, type SendCommand, type UnrealResponse } from "./messages";

type Props = {
  signallingUrl: string; // e.g. "ws://localhost:80"
  onReady: (send: SendCommand | null) => void;
  onResponse: (response: UnrealResponse) => void;
};

/** Shows the Pixel Streaming video of a running Unreal app and exposes a typed send function. */
export function UnrealViewer({ signallingUrl, onReady, onResponse }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Connecting to Unreal...");

  // Keep the latest callbacks in refs so the stream is not recreated when they change
  const onReadyRef = useRef(onReady);
  const onResponseRef = useRef(onResponse);
  onReadyRef.current = onReady;
  onResponseRef.current = onResponse;

  useEffect(() => {
    if (!containerRef.current) return;

    const config = new Config({
      initialSettings: {
        ss: signallingUrl,
        AutoConnect: true,
        AutoPlayVideo: true,
        StartVideoMuted: true,
        KeyboardInput: false,
      },
    });
    const stream = new PixelStreaming(config, { videoElementParent: containerRef.current });

    stream.addEventListener("webRtcConnected", () => setStatus(""));
    stream.addEventListener("webRtcDisconnected", (e) =>
      setStatus(
        `Disconnected from Unreal${e.data.eventString ? ` (${e.data.eventString})` : ""}. ` +
          `Check that the Pixel Streaming signalling server is running at ${signallingUrl} ` +
          "and the Unreal app is connected to it - or use Mock.",
      ),
    );
    stream.addEventListener("webRtcFailed", () => setStatus("The video connection to Unreal failed. Try again or use Mock."));

    // Unreal -> React
    stream.addResponseEventListener(RESPONSE_CHANNEL, (message) => {
      try {
        onResponseRef.current(JSON.parse(message) as UnrealResponse);
      } catch {
        console.warn("Unreal sent a message that is not JSON:", message);
      }
    });

    // React -> Unreal
    onReadyRef.current((command) => stream.emitUIInteraction(command));

    return () => {
      onReadyRef.current(null);
      stream.removeResponseEventListener(RESPONSE_CHANNEL);
      stream.disconnect();
    };
  }, [signallingUrl]);

  return (
    <div className="viewer-fill">
      <div ref={containerRef} className="viewer-fill" />
      {status && <div className="viewer-status">{status}</div>}
    </div>
  );
}
