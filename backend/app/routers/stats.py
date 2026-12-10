from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Classe, Eleve, Matiere
from ..schemas import StatsOut

router = APIRouter(tags=["Tableau de bord"])


@router.get("/stats", response_model=StatsOut)
def statistiques(db: Session = Depends(get_db)):
    """Totaux affichés sur le tableau de bord."""
    return StatsOut(
        nb_eleves=db.scalar(select(func.count()).select_from(Eleve)),
        nb_classes=db.scalar(select(func.count()).select_from(Classe)),
        nb_matieres=db.scalar(select(func.count()).select_from(Matiere)),
    )
