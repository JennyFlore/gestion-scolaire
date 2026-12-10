"""Point d'entrée de l'API : FastAPI + CORS + routes protégées par JWT."""
import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .auth import creer_admin_si_absent, utilisateur_courant
from .database import SessionLocal, engine
from .models import Base
from .routers import auth, classes, eleves, matieres, notes, stats


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Création des tables au démarrage (Alembic reste recommandé en production)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        creer_admin_si_absent(db)
    yield


app = FastAPI(
    title="Gestion scolaire - Collège Horizon",
    description="API REST de gestion des classes, élèves, matières et notes.",
    version="1.0.0",
    lifespan=lifespan,
)

origines = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origines,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],
)

# Seule la route de connexion est publique.
app.include_router(auth.router)
protegee = [Depends(utilisateur_courant)]
for module in (stats, classes, eleves, matieres, notes):
    app.include_router(module.router, dependencies=protegee)
