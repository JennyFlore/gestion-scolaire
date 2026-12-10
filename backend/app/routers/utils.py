"""Petites fonctions partagées par les routeurs."""
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session


def obtenir_ou_404(db: Session, modele, identifiant: int, libelle: str):
    objet = db.get(modele, identifiant)
    if objet is None:
        raise HTTPException(status_code=404, detail=f"{libelle} introuvable")
    return objet


def valider(db: Session, message: str = "Cette opération viole une contrainte de la base de données") -> None:
    """commit() qui transforme une violation de contrainte en erreur 400 claire."""
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail=message)
