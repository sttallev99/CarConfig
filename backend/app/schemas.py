"""Pydantic schemas = the JSON shapes of the API."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Catalog ----------

class OptionOut(ORMModel):
    code: str
    name: str
    price: float
    is_default: bool
    params: dict


class CategoryOut(ORMModel):
    code: str
    name: str
    required: bool
    multi_select: bool
    options: list[OptionOut]


class CarModelSummary(ORMModel):
    slug: str
    name: str
    brand: str
    base_price: float
    description: str


class CarModelDetail(CarModelSummary):
    categories: list[CategoryOut]


class RuleOut(BaseModel):
    option: str
    kind: str
    target: str


class CarModelConfigData(BaseModel):
    """Everything the frontend needs to build the configurator for one model."""

    model: CarModelDetail
    rules: list[RuleOut]


# ---------- Quote (price + validation) ----------

class QuoteIn(BaseModel):
    option_codes: list[str] = Field(default_factory=list)


class QuoteOut(BaseModel):
    base_price: float
    options_price: float
    total: float
    valid: bool
    conflicts: list[str]
    missing: list[str]


# ---------- Configurations ----------

class ConfigurationIn(BaseModel):
    model_slug: str
    option_codes: list[str]


class ConfigurationOut(BaseModel):
    share_code: str
    model_slug: str
    model_name: str
    option_codes: list[str]
    total_price: float
    created_at: datetime


# ---------- Auth ----------

class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)


class UserOut(ORMModel):
    id: int
    email: str
    role: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- Admin ----------

class OptionPriceUpdate(BaseModel):
    price: float = Field(ge=0)
