"""Fill the database with demo data.  Run with:  python -m app.seed

The brand and model are fictional on purpose - a demo should not use real trademarks.
"""

from sqlalchemy import select

from app.database import Base, SessionLocal, engine
from app.models import CarModel, Option, OptionCategory, OptionRule, User
from app.security import hash_password

CATALOG = {
    "slug": "velora-gt",
    "name": "Velora GT",
    "brand": "Nordwind",
    "base_price": 64900,
    "description": "Electric grand tourer - the demo model for CarConfig.",
    "categories": [
        {
            "code": "paint", "name": "Paint", "required": True, "multi_select": False,
            "options": [
                ("paint_white", "Alpine White", 0, True, {"color": "#eef0f2", "finish": "gloss"}),
                ("paint_black", "Obsidian Black", 900, False, {"color": "#121417", "finish": "gloss"}),
                ("paint_red", "Racing Red", 1200, False, {"color": "#b3121f", "finish": "gloss"}),
                ("paint_blue", "Ocean Blue", 1200, False, {"color": "#1d4e89", "finish": "gloss"}),
                ("paint_graphite", "Matte Graphite", 2500, False, {"color": "#4a4d52", "finish": "matte"}),
            ],
        },
        {
            "code": "wheels", "name": "Wheels", "required": True, "multi_select": False,
            "options": [
                ("wheels_aero_19", 'Aero 19"', 0, True, {"style": "aero", "size": 19, "color": "#c9ccd1"}),
                ("wheels_turbine_20", 'Turbine 20"', 1100, False, {"style": "turbine", "size": 20, "color": "#9aa0a6"}),
                ("wheels_sport_21", 'Sport 21"', 1800, False, {"style": "sport", "size": 21, "color": "#1b1d21"}),
            ],
        },
        {
            "code": "interior", "name": "Interior", "required": True, "multi_select": False,
            "options": [
                ("interior_black", "Black leather", 0, True, {"color": "#1c1c1e"}),
                ("interior_grey", "Light grey", 800, False, {"color": "#b9b6b0"}),
                ("interior_cognac", "Cognac leather", 1500, False, {"color": "#8a4b26"}),
            ],
        },
        {
            "code": "packages", "name": "Packages", "required": False, "multi_select": True,
            "options": [
                ("pkg_night", "Night package", 900, False, {"trim": "black"}),
                ("pkg_sport", "Sport package", 3500, False, {"spoiler": True}),
            ],
        },
    ],
    # (option, kind, target)
    "rules": [
        ("wheels_sport_21", "requires", "pkg_sport"),
        ("pkg_night", "excludes", "paint_white"),
    ],
}


def seed() -> None:
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.scalars(select(CarModel).where(CarModel.slug == CATALOG["slug"])).first():
            print("Catalog already seeded - nothing to do.")
        else:
            model = CarModel(
                slug=CATALOG["slug"], name=CATALOG["name"], brand=CATALOG["brand"],
                base_price=CATALOG["base_price"], description=CATALOG["description"],
            )
            by_code: dict[str, Option] = {}
            for order, cat in enumerate(CATALOG["categories"]):
                category = OptionCategory(
                    code=cat["code"], name=cat["name"], required=cat["required"],
                    multi_select=cat["multi_select"], sort_order=order,
                )
                for code, name, price, is_default, params in cat["options"]:
                    option = Option(code=code, name=name, price=price, is_default=is_default, params=params)
                    category.options.append(option)
                    by_code[code] = option
                model.categories.append(category)
            db.add(model)
            db.flush()  # gives every option an id, needed for the rules below
            for option_code, kind, target_code in CATALOG["rules"]:
                db.add(OptionRule(option=by_code[option_code], kind=kind, target=by_code[target_code]))
            print(f"Seeded {model.name} with {len(by_code)} options.")

        if not db.scalars(select(User).where(User.email == "admin@carconfig.dev")).first():
            db.add(User(email="admin@carconfig.dev", password_hash=hash_password("admin12345"), role="admin"))
            print("Created admin user admin@carconfig.dev / admin12345")
        db.commit()


if __name__ == "__main__":
    seed()
