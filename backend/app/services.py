"""Glue between the database and the pure rules engine."""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app import rules
from app.models import CarModel, Option, OptionCategory


def get_model_or_404(db: Session, slug: str) -> CarModel:
    stmt = (
        select(CarModel)
        .where(CarModel.slug == slug)
        .options(
            # Load categories -> options -> rules in a few queries instead of N+1
            selectinload(CarModel.categories)
            .selectinload(OptionCategory.options)
            .selectinload(Option.rules)
        )
    )
    model = db.scalars(stmt).first()
    if model is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Model '{slug}' not found")
    return model


def engine_inputs(model: CarModel):
    """Convert database objects into the plain dataclasses the rules engine expects."""
    options: dict[str, rules.OptionInfo] = {}
    categories: list[rules.CategoryInfo] = []
    rule_list: list[rules.Rule] = []
    for cat in model.categories:
        categories.append(rules.CategoryInfo(cat.code, cat.name, cat.required, cat.multi_select))
        for opt in cat.options:
            options[opt.code] = rules.OptionInfo(opt.code, opt.name, cat.code, opt.price)
            for r in opt.rules:
                rule_list.append(rules.Rule(opt.code, r.kind, r.target.code))
    return options, categories, rule_list


def quote_model(model: CarModel, codes: list[str]) -> rules.QuoteResult:
    options, categories, rule_list = engine_inputs(model)
    try:
        return rules.quote(model.base_price, codes, options, categories, rule_list)
    except rules.UnknownOptionError as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(exc)) from exc
