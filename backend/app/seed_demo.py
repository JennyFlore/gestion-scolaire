"""Données de démonstration (facultatif) : python -m app.seed_demo

Remplit la base avec des classes, des matières, des élèves et des notes fictives
pour pouvoir tester l'application sans tout saisir à la main.
Ne fait rien si la base contient déjà des classes.
"""
import datetime as dt
import random

from sqlalchemy import func, select

from .database import SessionLocal, engine
from .models import Base, Classe, Eleve, Matiere, Note

CLASSES = ["7e année A", "7e année B", "8e année A", "9e année A"]
MATIERES = [
    ("Mathématiques", 4), ("Français", 4), ("Créole", 2), ("Anglais", 2),
    ("Sciences expérimentales", 3), ("Sciences sociales", 2), ("Éducation physique", 1),
]
ELEVES = [
    ("Jean-Baptiste", "Widlene", "F"), ("Pierre", "Rodney", "M"), ("Louis", "Stephanie", "F"),
    ("Joseph", "Mackenson", "M"), ("Charles", "Naomie", "F"), ("Dorvil", "Jephté", "M"),
    ("Saintil", "Kerlande", "F"), ("Étienne", "Wilner", "M"), ("Laguerre", "Daphnée", "F"),
    ("Cadet", "Peterson", "M"), ("Michel", "Roseline", "F"), ("Toussaint", "Evens", "M"),
    ("Desir", "Fabiola", "F"), ("Altidor", "Samuel", "M"), ("Noël", "Marie-Ange", "F"),
    ("Brutus", "Jonathan", "M"),
]


def main() -> None:
    Base.metadata.create_all(bind=engine)
    hasard = random.Random(2026)  # graine fixe : mêmes données à chaque exécution
    with SessionLocal() as db:
        if db.scalar(select(func.count()).select_from(Classe)):
            print("La base contient déjà des classes : rien à faire.")
            return
        classes = [Classe(nom=nom, annee_scolaire="2026-2027") for nom in CLASSES]
        matieres = [Matiere(nom=nom, coefficient=coef) for nom, coef in MATIERES]
        db.add_all(classes + matieres)
        db.flush()
        for i, (nom, prenom, sexe) in enumerate(ELEVES, start=1):
            eleve = Eleve(
                matricule=f"HOR-2026-{i:03d}",
                nom=nom,
                prenom=prenom,
                sexe=sexe,
                date_naissance=dt.date(2012 + i % 3, 1 + i % 12, 1 + (i * 3) % 28),
                classe_id=classes[i % len(classes)].id,
            )
            db.add(eleve)
            db.flush()
            for matiere in matieres:
                if hasard.random() < 0.9:  # quelques notes manquantes
                    db.add(Note(
                        eleve_id=eleve.id,
                        matiere_id=matiere.id,
                        valeur=round(hasard.uniform(42, 96), 1),
                        date=dt.date(2026, 11, 1 + hasard.randint(0, 25)),
                    ))
        db.commit()
        print(f"Données de démonstration créées : {len(ELEVES)} élèves, {len(CLASSES)} classes, {len(MATIERES)} matières.")


if __name__ == "__main__":
    main()
