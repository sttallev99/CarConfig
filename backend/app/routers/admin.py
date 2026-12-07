from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.database import SessionDep
from app.deps import AdminUser
from app.models import Option
from app.schemas import OptionOut, OptionPriceUpdate

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.patch("/options/{code}")
def update_option_price(code: str, data: OptionPriceUpdate, db: SessionDep, admin: AdminUser) -> OptionOut:
    """Example of an internal-tool endpoint: only admins can change prices."""
    option = db.scalars(select(Option).where(Option.code == code)).first()
    if option is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Option '{code}' not found")
    option.price = data.price
    db.commit()
    db.refresh(option)
    return option
