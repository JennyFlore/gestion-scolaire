"""Schémas Pydantic v2 : validation des données entrantes et forme des réponses."""
import datetime as dt
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class Entree(BaseModel):
    """Base des schémas d'entrée : on retire les espaces autour des textes."""

    model_config = ConfigDict(str_strip_whitespace=True)


class Sortie(BaseModel):
    """Base des schémas de sortie : lecture depuis les objets SQLAlchemy."""

    model_config = ConfigDict(from_attributes=True)


# ---------- Authentification ----------
class LoginIn(Entree):
    email: EmailStr
    mot_de_passe: str = Field(min_length=1)


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- Classes ----------
class ClasseIn(Entree):
    nom: str = Field(min_length=1, max_length=100, examples=["7e année A"])
    annee_scolaire: str = Field(min_length=1, max_length=20, examples=["2026-2027"])


class ClasseOut(Sortie):
    id: int
    nom: str
    annee_scolaire: str
    nb_eleves: int


# ---------- Élèves ----------
class EleveIn(Entree):
    matricule: str = Field(min_length=1, max_length=30)
    nom: str = Field(min_length=1, max_length=100)
    prenom: str = Field(min_length=1, max_length=100)
    date_naissance: dt.date
    sexe: Literal["M", "F"]
    classe_id: int

    @field_validator("date_naissance")
    @classmethod
    def pas_dans_le_futur(cls, valeur: dt.date) -> dt.date:
        if valeur > dt.date.today():
            raise ValueError("La date de naissance ne peut pas être dans le futur")
        return valeur


class EleveOut(Sortie):
    id: int
    matricule: str
    nom: str
    prenom: str
    date_naissance: dt.date
    sexe: str
    classe_id: int
    classe_nom: str | None = None


# ---------- Matières ----------
class MatiereIn(Entree):
    nom: str = Field(min_length=1, max_length=100, examples=["Mathématiques"])
    coefficient: float = Field(gt=0, le=20, examples=[3])


class MatiereOut(Sortie):
    id: int
    nom: str
    coefficient: float


# ---------- Notes ----------
class NoteIn(Entree):
    eleve_id: int
    matiere_id: int
    valeur: float = Field(ge=0, le=100, description="Note sur 100")
    date: dt.date | None = None


class NoteOut(Sortie):
    id: int
    eleve_id: int
    matiere_id: int
    valeur: float
    date: dt.date
    eleve_nom: str
    matiere_nom: str
    coefficient: float


# ---------- Relevé de notes ----------
class LigneReleve(BaseModel):
    note_id: int
    matiere_id: int
    matiere: str
    coefficient: float
    valeur: float
    date: dt.date


class ReleveOut(BaseModel):
    eleve: EleveOut
    lignes: list[LigneReleve]
    moyenne: float | None = Field(
        description="Moyenne générale pondérée sur 100 (null s'il n'y a aucune note)"
    )


# ---------- Tableau de bord ----------
class StatsOut(BaseModel):
    nb_eleves: int
    nb_classes: int
    nb_matieres: int
