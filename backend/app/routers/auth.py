from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import creer_jeton, verifier_mot_de_passe
from ..database import get_db
from ..models import Utilisateur
from ..schemas import LoginIn, TokenOut

router = APIRouter(prefix="/auth", tags=["Authentification"])


@router.post("/login", response_model=TokenOut)
def connexion(data: LoginIn, db: Session = Depends(get_db)):
    """Vérifie le courriel et le mot de passe, puis renvoie un jeton JWT."""
    utilisateur = db.scalar(select(Utilisateur).where(Utilisateur.email == data.email.lower()))
    if utilisateur is None or not verifier_mot_de_passe(data.mot_de_passe, utilisateur.mot_de_passe_hache):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Courriel ou mot de passe incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return TokenOut(access_token=creer_jeton(utilisateur.id))
