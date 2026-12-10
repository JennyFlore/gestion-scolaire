"""Authentification : hachage bcrypt, jetons JWT, protection des routes."""
import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import get_db
from .models import Utilisateur

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    raise RuntimeError(
        "La variable SECRET_KEY est absente. Copiez backend/.env.example vers "
        "backend/.env puis générez une clé : python -c \"import secrets; print(secrets.token_hex(32))\""
    )
ALGORITHM = "HS256"
EXPIRATION_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

# Affiche le bouton "Authorize" dans Swagger (/docs)
schema_bearer = HTTPBearer(auto_error=False)


def hacher_mot_de_passe(mot_de_passe: str) -> str:
    # bcrypt ne lit que les 72 premiers octets
    return bcrypt.hashpw(mot_de_passe.encode()[:72], bcrypt.gensalt()).decode()


def verifier_mot_de_passe(mot_de_passe: str, hache: str) -> bool:
    try:
        return bcrypt.checkpw(mot_de_passe.encode()[:72], hache.encode())
    except ValueError:
        return False


def creer_jeton(utilisateur_id: int) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(minutes=EXPIRATION_MINUTES)
    return jwt.encode({"sub": str(utilisateur_id), "exp": expiration}, SECRET_KEY, algorithm=ALGORITHM)


def utilisateur_courant(
    identifiants: HTTPAuthorizationCredentials | None = Depends(schema_bearer),
    db: Session = Depends(get_db),
) -> Utilisateur:
    """Dépendance appliquée à toutes les routes sauf /auth/login."""
    erreur = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentification requise ou jeton invalide",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if identifiants is None:
        raise erreur
    try:
        charge = jwt.decode(identifiants.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        utilisateur_id = int(charge["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise erreur
    utilisateur = db.get(Utilisateur, utilisateur_id)
    if utilisateur is None:
        raise erreur
    return utilisateur


def creer_admin_si_absent(db: Session) -> None:
    """Crée le compte administrateur à partir de ADMIN_EMAIL / ADMIN_PASSWORD."""
    email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    mot_de_passe = os.getenv("ADMIN_PASSWORD", "")
    if not email or not mot_de_passe:
        print("[avertissement] ADMIN_EMAIL / ADMIN_PASSWORD absents : aucun administrateur créé.")
        return
    if db.scalar(select(Utilisateur).where(Utilisateur.email == email)):
        return
    db.add(Utilisateur(email=email, mot_de_passe_hache=hacher_mot_de_passe(mot_de_passe)))
    db.commit()
