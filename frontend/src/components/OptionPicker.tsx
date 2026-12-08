import { useState } from "react";
import type { Option } from "../api/types";
import { formatExtra } from "../format";
import { useConfigurator } from "../store/useConfigurator";

export function OptionPicker() {
  const data = useConfigurator((s) => s.data);
  const selection = useConfigurator((s) => s.selection);
  const select = useConfigurator((s) => s.select);
  const [activeTab, setActiveTab] = useState("paint");

  if (!data) return null;
  const category = data.model.categories.find((c) => c.code === activeTab) ?? data.model.categories[0];

  // "Requires Sport package" hints, built from the rules the backend sent
  const optionName = (code: string) =>
    data.model.categories.flatMap((c) => c.options).find((o) => o.code === code)?.name ?? code;
  const hintFor = (option: Option) =>
    data.rules
      .filter((r) => r.option === option.code)
      .map((r) => (r.kind === "requires" ? `Requires ${optionName(r.target)}` : `Not with ${optionName(r.target)}`))
      .join(" · ");

  return (
    <section className="options">
      <nav className="tabs" role="tablist">
        {data.model.categories.map((c) => (
          <button
            key={c.code}
            role="tab"
            aria-selected={c.code === category.code}
            className={c.code === category.code ? "tab active" : "tab"}
            onClick={() => setActiveTab(c.code)}
          >
            {c.name}
          </button>
        ))}
      </nav>

      <ul className="option-list" role="tabpanel">
        {category.options.map((option) => {
          const selected = selection[category.code]?.includes(option.code) ?? false;
          const hint = hintFor(option);
          return (
            <li key={option.code}>
              <button
                className={selected ? "option-card selected" : "option-card"}
                aria-pressed={selected}
                onClick={() => select(category.code, option.code)}
              >
                {option.params.color && (
                  <span
                    className={option.params.finish === "matte" ? "swatch matte" : "swatch"}
                    style={{ background: option.params.color }}
                  />
                )}
                <span className="option-text">
                  <span className="option-name">{option.name}</span>
                  {hint && <span className="option-hint">{hint}</span>}
                </span>
                <span className="option-price">{formatExtra(option.price)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {category.multi_select && <p className="muted small">You can choose several packages.</p>}
    </section>
  );
}
