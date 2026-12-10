from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Classe, Eleve, Matiere, Note
from ..schemas import EleveIn, EleveOut, LigneReleve, ReleveOut
from .utils import obtenir_ou_404, valider

router = APIRouter(prefix="/eleves", tags=["Élèves"])


def _verifier_donnees(db: Session, data: EleveIn, sauf_id: int | None = None) -> None:
    if db.get(Classe, data.classe_id) is None:
        raise HTTPException(status_code=400, detail="La classe choisie n'existe pas")
    requete = select(Eleve).where(Eleve.matricule == data.matricule)
    if sauf_id is not None:
        requete = requete.where(Eleve.id != sauf_id)
    if db.scalar(requete) is not None:
        raise HTTPException(status_code=400, detail="Ce matricule est déjà utilisé")


@router.get("", response_model=list[EleveOut])
def lister(
    response: Response,
    classe_id: int | None = Query(None, description="Filtrer par classe"),
    q: str | None = Query(None, description="Recherche par nom, prénom ou matricule"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=500, description="Nombre d'élèves par page"),
    db: Session = Depends(get_db),
):
    """Liste paginée des élèves. Le total est dans l'en-tête X-Total-Count."""
    requete = select(Eleve)
    if classe_id is not None:
        requete = requete.where(Eleve.classe_id == classe_id)
    if q and q.strip():
        motif = f"%{q.strip()}%"
        requete = requete.where(
            or_(Eleve.nom.ilike(motif), Eleve.prenom.ilike(motif), Eleve.matricule.ilike(motif))
        )
    total = db.scalar(select(func.count()).select_from(requete.subquery()))
    eleves = db.scalars(
        requete.options(selectinload(Eleve.classe))
        .order_by(Eleve.nom, Eleve.prenom)
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    response.headers["X-Total-Count"] = str(total)
    return [EleveOut.model_validate(e) for e in eleves]


@router.post("", response_model=EleveOut, status_code=201)
def creer(data: EleveIn, db: Session = Depends(get_db)):
    _verifier_donnees(db, data)
    eleve = Eleve(**data.model_dump())
    db.add(eleve)
    valider(db, "Ce matricule est déjà utilisé")
    return EleveOut.model_validate(eleve)


@router.get("/{eleve_id}", response_model=EleveOut)
def lire(eleve_id: int, db: Session = Depends(get_db)):
    return EleveOut.model_validate(obtenir_ou_404(db, Eleve, eleve_id, "Élève"))


@router.put("/{eleve_id}", response_model=EleveOut)
def modifier(eleve_id: int, data: EleveIn, db: Session = Depends(get_db)):
    eleve = obtenir_ou_404(db, Eleve, eleve_id, "Élève")
    _verifier_donnees(db, data, sauf_id=eleve_id)
    for champ, valeur in data.model_dump().items():
        setattr(eleve, champ, valeur)
    valider(db, "Ce matricule est déjà utilisé")
    db.refresh(eleve)
    return EleveOut.model_validate(eleve)


@router.delete("/{eleve_id}", status_code=204)
def supprimer(eleve_id: int, db: Session = Depends(get_db)):
    """Supprime l'élève et ses notes."""
    eleve = obtenir_ou_404(db, Eleve, eleve_id, "Élève")
    db.delete(eleve)
    valider(db)
    return Response(status_code=204)


@router.get("/{eleve_id}/releve", response_model=ReleveOut)
def releve(eleve_id: int, db: Session = Depends(get_db)):
    """Notes par matière et moyenne pondérée : somme(note x coef) / somme(coef)."""
    eleve = obtenir_ou_404(db, Eleve, eleve_id, "Élève")
    notes = db.scalars(
        select(Note)
        .join(Matiere, Note.matiere_id == Matiere.id)
        .where(Note.eleve_id == eleve_id)
        .options(selectinload(Note.matiere))
        .order_by(Matiere.nom)
    ).all()
    lignes = [
        LigneReleve(
            note_id=n.id,
            matiere_id=n.matiere_id,
            matiere=n.matiere.nom,
            coefficient=n.matiere.coefficient,
            valeur=n.valeur,
            date=n.date,
        )
        for n in notes
    ]
    total_coefficients = sum(l.coefficient for l in lignes)
    moyenne = (
        round(sum(l.valeur * l.coefficient for l in lignes) / total_coefficients, 2)
        if total_coefficients
        else None
    )
    return ReleveOut(eleve=EleveOut.model_validate(eleve), lignes=lignes, moyenne=moyenne)
