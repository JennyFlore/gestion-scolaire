import datetime as dt

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Eleve, Matiere, Note
from ..schemas import NoteIn, NoteOut
from .utils import obtenir_ou_404, valider

router = APIRouter(prefix="/notes", tags=["Notes"])

MESSAGE_DOUBLON = "Cet élève a déjà une note dans cette matière : modifiez-la plutôt."


def _verifier_donnees(db: Session, data: NoteIn, sauf_id: int | None = None) -> None:
    if db.get(Eleve, data.eleve_id) is None:
        raise HTTPException(status_code=400, detail="L'élève choisi n'existe pas")
    if db.get(Matiere, data.matiere_id) is None:
        raise HTTPException(status_code=400, detail="La matière choisie n'existe pas")
    requete = select(Note).where(Note.eleve_id == data.eleve_id, Note.matiere_id == data.matiere_id)
    if sauf_id is not None:
        requete = requete.where(Note.id != sauf_id)
    if db.scalar(requete) is not None:
        raise HTTPException(status_code=400, detail=MESSAGE_DOUBLON)


@router.get("", response_model=list[NoteOut])
def lister(eleve_id: int | None = None, db: Session = Depends(get_db)):
    requete = select(Note).options(selectinload(Note.eleve), selectinload(Note.matiere))
    if eleve_id is not None:
        requete = requete.where(Note.eleve_id == eleve_id)
    notes = db.scalars(requete.order_by(Note.date.desc(), Note.id.desc())).all()
    return [NoteOut.model_validate(n) for n in notes]


@router.post("", response_model=NoteOut, status_code=201)
def creer(data: NoteIn, db: Session = Depends(get_db)):
    _verifier_donnees(db, data)
    note = Note(
        eleve_id=data.eleve_id,
        matiere_id=data.matiere_id,
        valeur=data.valeur,
        date=data.date or dt.date.today(),
    )
    db.add(note)
    valider(db, MESSAGE_DOUBLON)
    db.refresh(note)
    return NoteOut.model_validate(note)


@router.put("/{note_id}", response_model=NoteOut)
def modifier(note_id: int, data: NoteIn, db: Session = Depends(get_db)):
    note = obtenir_ou_404(db, Note, note_id, "Note")
    _verifier_donnees(db, data, sauf_id=note_id)
    note.eleve_id = data.eleve_id
    note.matiere_id = data.matiere_id
    note.valeur = data.valeur
    note.date = data.date or note.date
    valider(db, MESSAGE_DOUBLON)
    db.refresh(note)
    return NoteOut.model_validate(note)


@router.delete("/{note_id}", status_code=204)
def supprimer(note_id: int, db: Session = Depends(get_db)):
    note = obtenir_ou_404(db, Note, note_id, "Note")
    db.delete(note)
    valider(db)
    return Response(status_code=204)
