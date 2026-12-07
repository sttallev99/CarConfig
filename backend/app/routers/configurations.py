import secrets
import string

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import SessionDep
from app.deps import CurrentUser, OptionalUser
from app.models import Configuration, Option
from app.schemas import ConfigurationIn, ConfigurationOut
from app.services import get_model_or_404, quote_model

router = APIRouter(prefix="/api", tags=["configurations"])

ALPHABET = string.ascii_uppercase + string.digits


def new_share_code(db: Session) -> str:
    """8 random characters, e.g. 'K7Q2ZP4M'. Retry in the unlikely case of a collision."""
    while True:
        code = "".join(secrets.choice(ALPHABET) for _ in range(8))
        if not db.scalars(select(Configuration).where(Configuration.share_code == code)).first():
            return code


def to_out(config: Configuration) -> ConfigurationOut:
    return ConfigurationOut(
        share_code=config.share_code,
        model_slug=config.car_model.slug,
        model_name=config.car_model.name,
        option_codes=sorted(o.code for o in config.options),
        total_price=config.total_price,
        created_at=config.created_at,
    )


@router.post("/configurations", status_code=status.HTTP_201_CREATED)
def save_configuration(data: ConfigurationIn, db: SessionDep, user: OptionalUser) -> ConfigurationOut:
    model = get_model_or_404(db, data.model_slug)
    result = quote_model(model, data.option_codes)  # never trust the price from the client
    if not result.valid:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            {"message": "Configuration is not valid", "conflicts": result.conflicts, "missing": result.missing},
        )
    options = db.scalars(select(Option).where(Option.code.in_(data.option_codes))).all()
    config = Configuration(
        share_code=new_share_code(db),
        car_model=model,
        user_id=user.id if user else None,
        total_price=result.total,
        options=list(options),
    )
    db.add(config)
    db.commit()
    db.refresh(config)
    return to_out(config)


@router.get("/configurations/{share_code}")
def get_configuration(share_code: str, db: SessionDep) -> ConfigurationOut:
    stmt = (
        select(Configuration)
        .where(Configuration.share_code == share_code.upper())
        .options(selectinload(Configuration.options), selectinload(Configuration.car_model))
    )
    config = db.scalars(stmt).first()
    if config is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Configuration not found")
    return to_out(config)


@router.get("/me/configurations")
def my_configurations(user: CurrentUser, db: SessionDep) -> list[ConfigurationOut]:
    stmt = (
        select(Configuration)
        .where(Configuration.user_id == user.id)
        .order_by(Configuration.created_at.desc())
        .options(selectinload(Configuration.options), selectinload(Configuration.car_model))
    )
    return [to_out(c) for c in db.scalars(stmt).all()]
