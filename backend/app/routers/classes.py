from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Classe
from ..schemas import ClasseIn, ClasseOut
from .utils import obtenir_ou_404, valider

router = APIRouter(prefix="/classes", tags=["Classes"])


def _nom_deja_pris(db: Session, nom: str, sauf_id: int | None = None) -> bool:
    requete = select(Classe).where(Classe.nom == nom)
    if sauf_id is not None:
        requete = requete.where(Classe.id != sauf_id)
    return db.scalar(requete) is not None


@router.get("", response_model=list[ClasseOut])
def lister(db: Session = Depends(get_db)):
    classes = db.scalars(select(Classe).options(selectinload(Classe.eleves)).order_by(Classe.nom)).all()
    return [ClasseOut.model_validate(c) for c in classes]


@router.post("", response_model=ClasseOut, status_code=201)
def creer(data: ClasseIn, db: Session = Depends(get_db)):
    if _nom_deja_pris(db, data.nom):
        raise HTTPException(status_code=400, detail="Une classe porte déjà ce nom")
    classe = Classe(**data.model_dump())
    db.add(classe)
    valider(db, "Une classe porte déjà ce nom")
    return ClasseOut.model_validate(classe)


@router.get("/{classe_id}", response_model=ClasseOut)
def lire(classe_id: int, db: Session = Depends(get_db)):
    return ClasseOut.model_validate(obtenir_ou_404(db, Classe, classe_id, "Classe"))


@router.put("/{classe_id}", response_model=ClasseOut)
def modifier(classe_id: int, data: ClasseIn, db: Session = Depends(get_db)):
    classe = obtenir_ou_404(db, Classe, classe_id, "Classe")
    if _nom_deja_pris(db, data.nom, sauf_id=classe_id):
        raise HTTPException(status_code=400, detail="Une classe porte déjà ce nom")
    classe.nom = data.nom
    classe.annee_scolaire = data.annee_scolaire
    valider(db, "Une classe porte déjà ce nom")
    return ClasseOut.model_validate(classe)


@router.delete("/{classe_id}", status_code=204)
def supprimer(classe_id: int, db: Session = Depends(get_db)):
    classe = obtenir_ou_404(db, Classe, classe_id, "Classe")
    if classe.eleves:
        raise HTTPException(
            status_code=400,
            detail=f"Impossible de supprimer : la classe contient {len(classe.eleves)} élève(s). "
            "Déplacez ou supprimez-les d'abord.",
        )
    db.delete(classe)
    valider(db)
    return Response(status_code=204)
