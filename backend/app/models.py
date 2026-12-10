"""Modèles SQLAlchemy : un modèle = une table."""
import datetime as dt

from sqlalchemy import CheckConstraint, Date, Float, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Utilisateur(Base):
    __tablename__ = "utilisateurs"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    mot_de_passe_hache: Mapped[str] = mapped_column(String(255))


class Classe(Base):
    __tablename__ = "classes"

    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str] = mapped_column(String(100), unique=True)
    annee_scolaire: Mapped[str] = mapped_column(String(20))

    eleves: Mapped[list["Eleve"]] = relationship(back_populates="classe")

    @property
    def nb_eleves(self) -> int:
        return len(self.eleves)


class Eleve(Base):
    __tablename__ = "eleves"
    __table_args__ = (CheckConstraint("sexe IN ('M', 'F')", name="ck_eleve_sexe"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    matricule: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    nom: Mapped[str] = mapped_column(String(100))
    prenom: Mapped[str] = mapped_column(String(100))
    date_naissance: Mapped[dt.date] = mapped_column(Date)
    sexe: Mapped[str] = mapped_column(String(1))
    classe_id: Mapped[int] = mapped_column(ForeignKey("classes.id"))

    classe: Mapped["Classe"] = relationship(back_populates="eleves")
    notes: Mapped[list["Note"]] = relationship(
        back_populates="eleve", cascade="all, delete-orphan"
    )

    @property
    def classe_nom(self) -> str | None:
        return self.classe.nom if self.classe else None


class Matiere(Base):
    __tablename__ = "matieres"
    __table_args__ = (CheckConstraint("coefficient > 0", name="ck_matiere_coefficient"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str] = mapped_column(String(100), unique=True)
    coefficient: Mapped[float] = mapped_column(Float)

    notes: Mapped[list["Note"]] = relationship(back_populates="matiere")


class Note(Base):
    __tablename__ = "notes"
    __table_args__ = (
        CheckConstraint("valeur >= 0 AND valeur <= 100", name="ck_note_valeur"),
        # Une seule note par élève et par matière : le relevé reste sans ambiguïté.
        UniqueConstraint("eleve_id", "matiere_id", name="uq_note_eleve_matiere"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    eleve_id: Mapped[int] = mapped_column(ForeignKey("eleves.id", ondelete="CASCADE"))
    matiere_id: Mapped[int] = mapped_column(ForeignKey("matieres.id"))
    valeur: Mapped[float] = mapped_column(Float)
    date: Mapped[dt.date] = mapped_column(Date, default=dt.date.today)

    eleve: Mapped["Eleve"] = relationship(back_populates="notes")
    matiere: Mapped["Matiere"] = relationship(back_populates="notes")

    @property
    def eleve_nom(self) -> str:
        return f"{self.eleve.prenom} {self.eleve.nom}"

    @property
    def matiere_nom(self) -> str:
        return self.matiere.nom

    @property
    def coefficient(self) -> float:
        return self.matiere.coefficient
