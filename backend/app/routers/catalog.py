from fastapi import APIRouter
from sqlalchemy import select

from app.database import SessionDep
from app.models import CarModel
from app.schemas import (
    CarModelConfigData,
    CarModelDetail,
    CarModelSummary,
    QuoteIn,
    QuoteOut,
    RuleOut,
)
from app.services import engine_inputs, get_model_or_404, quote_model

router = APIRouter(prefix="/api/models", tags=["catalog"])


@router.get("")
def list_models(db: SessionDep) -> list[CarModelSummary]:
    return db.scalars(select(CarModel).order_by(CarModel.name)).all()


@router.get("/{slug}")
def get_model(slug: str, db: SessionDep) -> CarModelConfigData:
    model = get_model_or_404(db, slug)
    _, _, rule_list = engine_inputs(model)
    return CarModelConfigData(
        model=CarModelDetail.model_validate(model),
        rules=[RuleOut(option=r.option, kind=r.kind, target=r.target) for r in rule_list],
    )


@router.post("/{slug}/quote")
def quote(slug: str, data: QuoteIn, db: SessionDep) -> QuoteOut:
    """Price + validation for a selection. Called every time the user changes an option."""
    model = get_model_or_404(db, slug)
    result = quote_model(model, data.option_codes)
    return QuoteOut(
        base_price=result.base_price,
        options_price=result.options_price,
        total=result.total,
        valid=result.valid,
        conflicts=result.conflicts,
        missing=result.missing,
    )
