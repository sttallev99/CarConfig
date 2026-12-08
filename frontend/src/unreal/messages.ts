// The contract between the web app and the Unreal project.
// Agree on this file with the Unreal team - it is the "API" of the 3D scene.

import type { CameraPreset } from "../store/useConfigurator";

export type UnrealCommand =
  | { action: "setOption"; category: string; value: string } // value = option code, e.g. "paint_candy_red"
  | { action: "camera"; preset: CameraPreset }
  | { action: "autoRotate"; enabled: boolean };

export type UnrealResponse =
  | { type: "applied"; category: string; value: string }
  | { type: "ready" }
  | { type: "error"; message: string };

/** Name used by both sides for responses (Send Pixel Streaming Response / addResponseEventListener). */
export const RESPONSE_CHANNEL = "carconfig";

/** A viewer is anything that can receive commands: the real Unreal stream or the mock. */
export type SendCommand = (command: UnrealCommand) => void;
