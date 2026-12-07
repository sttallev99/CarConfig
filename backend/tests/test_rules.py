import pytest

from app.rules import CategoryInfo, OptionInfo, Rule, UnknownOptionError, quote

OPTIONS = {
    "paint_white": OptionInfo("paint_white", "Alpine White", "paint", 0),
    "paint_red": OptionInfo("paint_red", "Racing Red", "paint", 1200),
    "wheels_aero_19": OptionInfo("wheels_aero_19", 'Aero 19"', "wheels", 0),
    "wheels_sport_21": OptionInfo("wheels_sport_21", 'Sport 21"', "wheels", 1800),
    "pkg_sport": OptionInfo("pkg_sport", "Sport package", "packages", 3500),
    "pkg_night": OptionInfo("pkg_night", "Night package", "packages", 900),
}
CATEGORIES = [
    CategoryInfo("paint", "Paint", required=True, multi_select=False),
    CategoryInfo("wheels", "Wheels", required=True, multi_select=False),
    CategoryInfo("packages", "Packages", required=False, multi_select=True),
]
RULES = [
    Rule("wheels_sport_21", "requires", "pkg_sport"),
    Rule("pkg_night", "excludes", "paint_white"),
]


def run(codes):
    return quote(50000, codes, OPTIONS, CATEGORIES, RULES)


def test_price_is_base_plus_options():
    result = run(["paint_red", "wheels_aero_19"])
    assert result.options_price == 1200
    assert result.total == 51200
    assert result.valid


def test_missing_required_category():
    result = run(["paint_red"])
    assert not result.valid
    assert result.missing == ["Please choose wheels."]


def test_only_one_option_in_single_select_category():
    result = run(["paint_red", "paint_white", "wheels_aero_19"])
    assert any("Only one paint" in c for c in result.conflicts)


@pytest.mark.parametrize(
    "codes, expected_conflict",
    [
        (["paint_red", "wheels_sport_21"], 'Sport 21" requires Sport package.'),
        (["paint_white", "wheels_aero_19", "pkg_night"], "Night package is not available with Alpine White."),
    ],
)
def test_rules_produce_conflicts(codes, expected_conflict):
    assert expected_conflict in run(codes).conflicts


def test_requires_rule_is_satisfied():
    result = run(["paint_red", "wheels_sport_21", "pkg_sport"])
    assert result.valid
    assert result.total == 50000 + 1200 + 1800 + 3500


def test_multi_select_category_allows_several():
    assert run(["paint_red", "wheels_aero_19", "pkg_sport", "pkg_night"]).valid


def test_unknown_option_raises():
    with pytest.raises(UnknownOptionError):
        run(["paint_gold"])
