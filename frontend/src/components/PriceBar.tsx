import { useState } from "react";
import { api, ApiError } from "../api/client";
import { formatPrice } from "../format";
import { selectedCodes, useConfigurator } from "../store/useConfigurator";

export function PriceBar() {
  const data = useConfigurator((s) => s.data);
  const quote = useConfigurator((s) => s.quote);
  const notice = useConfigurator((s) => s.notice);
  const selection = useConfigurator((s) => s.selection);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (!data || !quote) return null;
  const problems = [...quote.missing, ...quote.conflicts];

  async function save() {
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await api.saveConfiguration(data!.model.slug, selectedCodes(selection));
      setShareUrl(`${location.origin}${location.pathname}?config=${saved.share_code}`);
    } catch (e) {
      setSaveError(e instanceof ApiError ? "Could not save - check the highlighted problems." : "Network error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <footer className="price-bar">
      {notice && <p className="notice">{notice}</p>}
      {problems.length > 0 && (
        <ul className="problems">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      <div className="price-row">
        <div>
          <span className="muted small">Total price</span>
          <strong className="total">{formatPrice(quote.total)}</strong>
          <span className="muted small">
            Base {formatPrice(quote.base_price)} + options {formatPrice(quote.options_price)}
          </span>
        </div>
        <button className="primary" disabled={!quote.valid || saving} onClick={save}>
          {saving ? "Saving..." : "Save & share"}
        </button>
      </div>

      {saveError && <p className="error small">{saveError}</p>}
      {shareUrl && (
        <div className="share">
          <input readOnly value={shareUrl} onFocus={(e) => e.target.select()} aria-label="Share link" />
          <button className="chip" onClick={() => navigator.clipboard?.writeText(shareUrl)}>
            Copy
          </button>
        </div>
      )}
    </footer>
  );
}
