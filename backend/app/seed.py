"""Fill the database with demo data.  Run with:  python -m app.seed

The brand and model are fictional on purpose - a demo should not use real trademarks.
"""

from sqlalchemy import select

from app.database import Base, SessionLocal, engine
from app.models import CarModel, Option, OptionCategory, OptionRule, User
from app.security import hash_password

CATALOG = {
    "slug": "bravado-v8",
    "name": "Bravado V8",
    "brand": "Nordwind",
    "base_price": 48900,
    "description": "Classic American-style muscle coupe - the demo model for CarConfig.",
    # The 3D file is frontend/public/models/AmericanMuscle.glb. Each category below drives
    # real parts/materials of that file - see frontend/src/three/Car.tsx for the mapping.
    "categories": [
        {
            # Material "body": Body, Door_FL/FR, Trunkdoor (and Hood unless Contrast hood is chosen)
            "code": "paint", "name": "Paint", "required": True, "multi_select": False,
            "options": [
                ("paint_raven_black", "Raven Black", 0, True, {"color": "#0b0b0c", "finish": "gloss"}),
                ("paint_polar_white", "Polar White", 0, False, {"color": "#e9e7e1", "finish": "gloss"}),
                ("paint_candy_red", "Candy Apple Red", 1200, False, {"color": "#9e0f14", "finish": "gloss"}),
                ("paint_forest_green", "Forest Green", 1200, False, {"color": "#1f3b2b", "finish": "gloss"}),
                ("paint_midnight_blue", "Midnight Blue", 1200, False, {"color": "#14274a", "finish": "gloss"}),
                ("paint_sunset_orange", "Sunset Orange", 1500, False, {"color": "#d1531b", "finish": "gloss"}),
                ("paint_matte_gunmetal", "Matte Gunmetal", 2500, False, {"color": "#3d4044", "finish": "matte"}),
            ],
        },
        {
            # Material "RIMMUSCLE_01" on Wheel_FL/FR/RL/RR: the colour tints the rim (the tyre stays black)
            "code": "wheels", "name": "Wheels", "required": True, "multi_select": False,
            "options": [
                ("wheels_polished", "Classic 5-spoke, polished", 0, True, {"color": "#ffffff"}),
                ("wheels_gunmetal", "Classic 5-spoke, gunmetal", 700, False, {"color": "#6b6e73"}),
                ("wheels_black", "Classic 5-spoke, gloss black", 700, False, {"color": "#2a2b2e"}),
                ("wheels_gold", "Classic 5-spoke, gold", 1100, False, {"color": "#d4a84a"}),
            ],
        },
        {
            # Seats mesh; no colour = the original black vinyl texture
            "code": "interior", "name": "Interior", "required": True, "multi_select": False,
            "options": [
                ("interior_black_vinyl", "Black vinyl", 0, True, {}),
                ("interior_parchment", "Parchment vinyl", 800, False, {"color": "#d6cbb5"}),
                ("interior_saddle", "Saddle leather", 1400, False, {"color": "#8b5a2b"}),
                ("interior_oxblood", "Oxblood leather", 1400, False, {"color": "#5e1a17"}),
            ],
        },
        {
            "code": "packages", "name": "Packages", "required": False, "multi_select": True,
            "options": [
                # Grill, Bumper_rear, Splitter_Front and the badges turn black
                ("pkg_blackout", "Blackout package", 900, False, {"trim": "black"}),
                # Hood gets its own satin-black material
                ("pkg_contrast_hood", "Contrast hood", 600, False, {"hood": "black"}),
                # Material "UCB_GLASS_CLEAN": windshield, door and rear glass
                ("pkg_tinted_glass", "Tinted windows", 450, False, {"glass": "tinted"}),
            ],
        },
    ],
    # (option, kind, target)
    "rules": [
        ("wheels_gold", "requires", "pkg_blackout"),
        ("pkg_contrast_hood", "excludes", "paint_raven_black"),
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
