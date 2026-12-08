"""SQLAlchemy models = the database tables."""

from datetime import datetime, timezone

from sqlalchemy import JSON, Column, DateTime, ForeignKey, String, Table
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class CarModel(Base):
    __tablename__ = "car_models"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(50), unique=True, index=True)  # used in URLs
    name: Mapped[str] = mapped_column(String(100))
    brand: Mapped[str] = mapped_column(String(50))
    base_price: Mapped[float]
    description: Mapped[str] = mapped_column(default="")

    categories: Mapped[list["OptionCategory"]] = relationship(
        back_populates="car_model",
        cascade="all, delete-orphan",
        order_by="OptionCategory.sort_order",
    )


class OptionCategory(Base):
    __tablename__ = "option_categories"

    id: Mapped[int] = mapped_column(primary_key=True)
    car_model_id: Mapped[int] = mapped_column(ForeignKey("car_models.id"))
    code: Mapped[str] = mapped_column(String(30))  # "paint", "wheels", "interior", "packages"
    name: Mapped[str] = mapped_column(String(100))
    required: Mapped[bool] = mapped_column(default=True)  # must the user pick something?
    multi_select: Mapped[bool] = mapped_column(default=False)  # packages: several allowed
    sort_order: Mapped[int] = mapped_column(default=0)

    car_model: Mapped["CarModel"] = relationship(back_populates="categories")
    options: Mapped[list["Option"]] = relationship(
        back_populates="category", cascade="all, delete-orphan", order_by="Option.price"
    )


class Option(Base):
    __tablename__ = "options"

    id: Mapped[int] = mapped_column(primary_key=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("option_categories.id"))
    code: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(100))
    price: Mapped[float] = mapped_column(default=0)
    is_default: Mapped[bool] = mapped_column(default=False)
    # Free-form data for the 3D view, e.g. {"color": "#9e0f14", "finish": "gloss"}.
    # The 3D team and the web team agree on these keys.
    params: Mapped[dict] = mapped_column(JSON, default=dict)

    category: Mapped["OptionCategory"] = relationship(back_populates="options")
    rules: Mapped[list["OptionRule"]] = relationship(
        foreign_keys="OptionRule.option_id", cascade="all, delete-orphan"
    )


class OptionRule(Base):
    """A compatibility rule: option X 'requires' or 'excludes' option Y."""

    __tablename__ = "option_rules"

    id: Mapped[int] = mapped_column(primary_key=True)
    option_id: Mapped[int] = mapped_column(ForeignKey("options.id"))
    kind: Mapped[str] = mapped_column(String(10))  # "requires" or "excludes"
    target_option_id: Mapped[int] = mapped_column(ForeignKey("options.id"))

    option: Mapped["Option"] = relationship(foreign_keys=[option_id], overlaps="rules")
    target: Mapped["Option"] = relationship(foreign_keys=[target_option_id])


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str]
    role: Mapped[str] = mapped_column(String(10), default="user")  # "user" or "admin"


# Many-to-many: one configuration has many options, one option is in many configurations.
configuration_options = Table(
    "configuration_options",
    Base.metadata,
    Column("configuration_id", ForeignKey("configurations.id"), primary_key=True),
    Column("option_id", ForeignKey("options.id"), primary_key=True),
)


class Configuration(Base):
    __tablename__ = "configurations"

    id: Mapped[int] = mapped_column(primary_key=True)
    share_code: Mapped[str] = mapped_column(String(12), unique=True, index=True)
    car_model_id: Mapped[int] = mapped_column(ForeignKey("car_models.id"))
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    total_price: Mapped[float]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    car_model: Mapped["CarModel"] = relationship()
    options: Mapped[list["Option"]] = relationship(secondary=configuration_options)
