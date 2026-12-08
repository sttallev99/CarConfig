import { type Renderer, useConfigurator } from "../store/useConfigurator";

type Props = {
  onAccount: () => void;
  onLive: () => void;
  liveConnected: boolean;
};

const RENDERERS: { id: Renderer; label: string }[] = [
  { id: "three", label: "3D" },
  { id: "unreal", label: "Unreal" },
  { id: "mock", label: "Mock" },
];

export function Header({ onAccount, onLive, liveConnected }: Props) {
  const data = useConfigurator((s) => s.data);
  const renderer = useConfigurator((s) => s.renderer);
  const setRenderer = useConfigurator((s) => s.setRenderer);

  return (
    <header className="header">
      <div className="brand">
        <span className="muted small">{data?.model.brand ?? "CarConfig"}</span>
        <strong>{data?.model.name ?? "Loading..."}</strong>
      </div>

      <div className="segmented" role="radiogroup" aria-label="Renderer">
        {RENDERERS.map((r) => (
          <button
            key={r.id}
            role="radio"
            aria-checked={renderer === r.id}
            className={renderer === r.id ? "active" : ""}
            onClick={() => setRenderer(r.id)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="header-actions">
        <button className={liveConnected ? "chip live" : "chip"} onClick={onLive}>
          {liveConnected ? "● Live" : "Live"}
        </button>
        <button className="chip" onClick={onAccount}>
          Account
        </button>
      </div>
    </header>
  );
}
