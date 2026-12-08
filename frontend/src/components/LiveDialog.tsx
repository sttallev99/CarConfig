type Props = { sessionId: string; connected: boolean; onClose: () => void };

/** Shows the link another device opens to join the live session. */
export function LiveDialog({ sessionId, connected, onClose }: Props) {
  const url = `${location.origin}${location.pathname}?session=${sessionId}`;
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label="Live session" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <h2>Live session</h2>
        <p className="muted">
          Open this link on another device (phone, showroom screen). Every change is mirrored in real time.
        </p>
        <div className="share">
          <input readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Live link" />
          <button className="chip" onClick={() => navigator.clipboard?.writeText(url)}>
            Copy
          </button>
        </div>
        <p className="small">{connected ? "● Connected" : "Connecting..."}</p>
      </div>
    </div>
  );
}
