"""The rules and pricing engine.

Pure Python: no FastAPI, no database. It receives plain data and returns a result,
which makes it easy to unit-test and to reuse (API, admin tools, render scripts).
"""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class OptionInfo:
    code: str
    name: str
    category: str
    price: float


@dataclass(frozen=True)
class Rule:
    option: str  # option code that has the rule
    kind: str  # "requires" or "excludes"
    target: str  # option code it points to


@dataclass(frozen=True)
class CategoryInfo:
    code: str
    name: str
    required: bool
    multi_select: bool


@dataclass
class QuoteResult:
    base_price: float
    options_price: float
    total: float
    conflicts: list[str] = field(default_factory=list)
    missing: list[str] = field(default_factory=list)

    @property
    def valid(self) -> bool:
        return not self.conflicts and not self.missing


class UnknownOptionError(Exception):
    """Raised when the client sends an option code that doesn't belong to the model."""


def quote(
    base_price: float,
    selected_codes: list[str],
    options: dict[str, OptionInfo],
    categories: list[CategoryInfo],
    rules: list[Rule],
) -> QuoteResult:
    """Validate a selection and calculate its price."""
    unknown = [code for code in selected_codes if code not in options]
    if unknown:
        raise UnknownOptionError(f"Unknown option(s): {', '.join(unknown)}")

    selected = set(selected_codes)
    conflicts: list[str] = []
    missing: list[str] = []

    # 1. Category rules: required categories need a choice, single-select ones only one.
    for cat in categories:
        chosen = [options[c] for c in selected if options[c].category == cat.code]
        if cat.required and not chosen:
            missing.append(f"Please choose {cat.name.lower()}.")
        if not cat.multi_select and len(chosen) > 1:
            names = ", ".join(sorted(o.name for o in chosen))
            conflicts.append(f"Only one {cat.name.lower()} can be selected ({names}).")

    # 2. Compatibility rules between options.
    for rule in rules:
        if rule.option not in selected:
            continue
        this = options[rule.option].name
        target = options[rule.target].name if rule.target in options else rule.target
        if rule.kind == "requires" and rule.target not in selected:
            conflicts.append(f"{this} requires {target}.")
        if rule.kind == "excludes" and rule.target in selected:
            conflicts.append(f"{this} is not available with {target}.")

    options_price = sum(options[c].price for c in selected)
    return QuoteResult(
        base_price=base_price,
        options_price=options_price,
        total=base_price + options_price,
        conflicts=conflicts,
        missing=missing,
    )
