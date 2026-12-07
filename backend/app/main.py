from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS
from app.database import Base, engine
from app.routers import admin, auth, catalog, configurations, live


@asynccontextmanager
async def lifespan(app: FastAPI):
    # For this project we create tables on startup. In a team project you would use Alembic.
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="CarConfig API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(catalog.router)
app.include_router(configurations.router)
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(live.router)


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok"}
