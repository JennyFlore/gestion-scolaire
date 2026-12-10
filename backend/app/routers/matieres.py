from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Matiere
from ..schemas import MatiereIn, MatiereOut
from .utils import obtenir_ou_404, valider

router = APIRouter(prefix="/matieres", tags=["Matières"])


def _nom_deja_pris(db: Session, nom: str, sauf_id: int | None = None) -> bool:
    requete = select(Matiere).where(Matiere.nom == nom)
    if sauf_id is not None:
        requete = requete.where(Matiere.id != sauf_id)
    return db.scalar(requete) is not None


@router.get("", response_model=list[MatiereOut])
def lister(db: Session = Depends(get_db)):
    matieres = db.scalars(select(Matiere).order_by(Matiere.nom)).all()
    return [MatiereOut.model_validate(m) for m in matieres]


@router.post("", response_model=MatiereOut, status_code=201)
def creer(data: MatiereIn, db: Session = Depends(get_db)):
    if _nom_deja_pris(db, data.nom):
        raise HTTPException(status_code=400, detail="Une matière porte déjà ce nom")
    matiere = Matiere(**data.model_dump())
    db.add(matiere)
    valider(db, "Une matière porte déjà ce nom")
    return MatiereOut.model_validate(matiere)


@router.get("/{matiere_id}", response_model=MatiereOut)
def lire(matiere_id: int, db: Session = Depends(get_db)):
    return MatiereOut.model_validate(obtenir_ou_404(db, Matiere, matiere_id, "Matière"))


@router.put("/{matiere_id}", response_model=MatiereOut)
def modifier(matiere_id: int, data: MatiereIn, db: Session = Depends(get_db)):
    matiere = obtenir_ou_404(db, Matiere, matiere_id, "Matière")
    if _nom_deja_pris(db, data.nom, sauf_id=matiere_id):
        raise HTTPException(status_code=400, detail="Une matière porte déjà ce nom")
    matiere.nom = data.nom
    matiere.coefficient = data.coefficient
    valider(db, "Une matière porte déjà ce nom")
    return MatiereOut.model_validate(matiere)


@router.delete("/{matiere_id}", status_code=204)
def supprimer(matiere_id: int, db: Session = Depends(get_db)):
    matiere = obtenir_ou_404(db, Matiere, matiere_id, "Matière")
    if matiere.notes:
        raise HTTPException(
            status_code=400,
            detail=f"Impossible de supprimer : {len(matiere.notes)} note(s) utilisent cette matière.",
        )
    db.delete(matiere)
    valider(db)
    return Response(status_code=204)
