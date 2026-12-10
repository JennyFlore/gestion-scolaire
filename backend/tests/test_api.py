"""Tests de l'API : authentification, CRUD, validation et relevé de notes."""
from .conftest import ADMIN_PASSWORD


def creer_classe(client, auth, nom="7e année A"):
    r = client.post("/classes", json={"nom": nom, "annee_scolaire": "2026-2027"}, headers=auth)
    assert r.status_code == 201, r.text
    return r.json()


def creer_eleve(client, auth, classe_id, matricule="HOR-001", nom="Pierre", prenom="Rodney"):
    r = client.post(
        "/eleves",
        json={"matricule": matricule, "nom": nom, "prenom": prenom,
              "date_naissance": "2012-05-14", "sexe": "M", "classe_id": classe_id},
        headers=auth,
    )
    assert r.status_code == 201, r.text
    return r.json()


def creer_matiere(client, auth, nom, coefficient):
    r = client.post("/matieres", json={"nom": nom, "coefficient": coefficient}, headers=auth)
    assert r.status_code == 201, r.text
    return r.json()


# ---------- Authentification ----------
def test_login_valide_renvoie_un_jeton(client):
    r = client.post("/auth/login", json={"email": "admin@test.ht", "mot_de_passe": ADMIN_PASSWORD})
    assert r.status_code == 200
    assert r.json()["token_type"] == "bearer"
    assert r.json()["access_token"]


def test_login_mauvais_mot_de_passe(client):
    r = client.post("/auth/login", json={"email": "admin@test.ht", "mot_de_passe": "incorrect"})
    assert r.status_code == 401


def test_routes_protegees_sans_jeton(client):
    for chemin in ("/stats", "/classes", "/eleves", "/matieres", "/notes"):
        assert client.get(chemin).status_code == 401, chemin


def test_jeton_invalide_refuse(client):
    r = client.get("/classes", headers={"Authorization": "Bearer pas-un-vrai-jeton"})
    assert r.status_code == 401


# ---------- CRUD ----------
def test_crud_classe(client, auth):
    classe = creer_classe(client, auth)
    assert client.get(f"/classes/{classe['id']}", headers=auth).json()["nom"] == "7e année A"

    r = client.put(f"/classes/{classe['id']}", json={"nom": "7e année B", "annee_scolaire": "2026-2027"}, headers=auth)
    assert r.status_code == 200 and r.json()["nom"] == "7e année B"

    assert client.delete(f"/classes/{classe['id']}", headers=auth).status_code == 204
    assert client.get(f"/classes/{classe['id']}", headers=auth).status_code == 404


def test_nom_de_classe_unique(client, auth):
    creer_classe(client, auth)
    r = client.post("/classes", json={"nom": "7e année A", "annee_scolaire": "2026-2027"}, headers=auth)
    assert r.status_code == 400


def test_classe_non_vide_ne_se_supprime_pas(client, auth):
    classe = creer_classe(client, auth)
    creer_eleve(client, auth, classe["id"])
    assert client.delete(f"/classes/{classe['id']}", headers=auth).status_code == 400


def test_matricule_unique(client, auth):
    classe = creer_classe(client, auth)
    creer_eleve(client, auth, classe["id"], matricule="HOR-001")
    r = client.post(
        "/eleves",
        json={"matricule": "HOR-001", "nom": "Autre", "prenom": "Eleve",
              "date_naissance": "2012-01-01", "sexe": "F", "classe_id": classe["id"]},
        headers=auth,
    )
    assert r.status_code == 400


def test_eleve_sexe_invalide_donne_422(client, auth):
    classe = creer_classe(client, auth)
    r = client.post(
        "/eleves",
        json={"matricule": "X1", "nom": "A", "prenom": "B",
              "date_naissance": "2012-01-01", "sexe": "Z", "classe_id": classe["id"]},
        headers=auth,
    )
    assert r.status_code == 422


def test_filtre_par_classe_recherche_et_pagination(client, auth):
    a = creer_classe(client, auth, "7e année A")
    b = creer_classe(client, auth, "8e année A")
    creer_eleve(client, auth, a["id"], "M1", "Pierre", "Rodney")
    creer_eleve(client, auth, a["id"], "M2", "Louis", "Stephanie")
    creer_eleve(client, auth, b["id"], "M3", "Joseph", "Mackenson")

    r = client.get(f"/eleves?classe_id={a['id']}", headers=auth)
    assert len(r.json()) == 2 and r.headers["X-Total-Count"] == "2"

    r = client.get("/eleves?q=joseph", headers=auth)
    assert [e["matricule"] for e in r.json()] == ["M3"]

    r = client.get("/eleves?limit=2&page=2", headers=auth)
    assert len(r.json()) == 1 and r.headers["X-Total-Count"] == "3"


def test_stats(client, auth):
    classe = creer_classe(client, auth)
    creer_eleve(client, auth, classe["id"])
    creer_matiere(client, auth, "Mathématiques", 3)
    assert client.get("/stats", headers=auth).json() == {"nb_eleves": 1, "nb_classes": 1, "nb_matieres": 1}


# ---------- Notes ----------
def test_note_hors_limites_donne_422(client, auth):
    classe = creer_classe(client, auth)
    eleve = creer_eleve(client, auth, classe["id"])
    matiere = creer_matiere(client, auth, "Mathématiques", 3)
    for valeur in (-1, 100.5):
        r = client.post(
            "/notes", json={"eleve_id": eleve["id"], "matiere_id": matiere["id"], "valeur": valeur}, headers=auth
        )
        assert r.status_code == 422


def test_une_seule_note_par_eleve_et_matiere(client, auth):
    classe = creer_classe(client, auth)
    eleve = creer_eleve(client, auth, classe["id"])
    matiere = creer_matiere(client, auth, "Mathématiques", 3)
    corps = {"eleve_id": eleve["id"], "matiere_id": matiere["id"], "valeur": 70}
    assert client.post("/notes", json=corps, headers=auth).status_code == 201
    assert client.post("/notes", json=corps, headers=auth).status_code == 400


def test_modifier_et_supprimer_une_note(client, auth):
    classe = creer_classe(client, auth)
    eleve = creer_eleve(client, auth, classe["id"])
    matiere = creer_matiere(client, auth, "Mathématiques", 3)
    note = client.post(
        "/notes", json={"eleve_id": eleve["id"], "matiere_id": matiere["id"], "valeur": 70}, headers=auth
    ).json()
    r = client.put(
        f"/notes/{note['id']}",
        json={"eleve_id": eleve["id"], "matiere_id": matiere["id"], "valeur": 85}, headers=auth,
    )
    assert r.status_code == 200 and r.json()["valeur"] == 85
    assert client.delete(f"/notes/{note['id']}", headers=auth).status_code == 204
    assert client.get(f"/notes?eleve_id={eleve['id']}", headers=auth).json() == []


# ---------- Relevé de notes ----------
def test_releve_moyenne_ponderee(client, auth):
    classe = creer_classe(client, auth)
    eleve = creer_eleve(client, auth, classe["id"])
    maths = creer_matiere(client, auth, "Mathématiques", 3)
    sport = creer_matiere(client, auth, "Éducation physique", 1)
    for matiere, valeur in ((maths, 80), (sport, 60)):
        client.post("/notes", json={"eleve_id": eleve["id"], "matiere_id": matiere["id"], "valeur": valeur}, headers=auth)

    r = client.get(f"/eleves/{eleve['id']}/releve", headers=auth)
    assert r.status_code == 200
    donnees = r.json()
    assert len(donnees["lignes"]) == 2
    # (80 x 3 + 60 x 1) / (3 + 1) = 75
    assert donnees["moyenne"] == 75.0


def test_releve_sans_note(client, auth):
    classe = creer_classe(client, auth)
    eleve = creer_eleve(client, auth, classe["id"])
    donnees = client.get(f"/eleves/{eleve['id']}/releve", headers=auth).json()
    assert donnees["lignes"] == [] and donnees["moyenne"] is None


def test_supprimer_un_eleve_supprime_ses_notes(client, auth):
    classe = creer_classe(client, auth)
    eleve = creer_eleve(client, auth, classe["id"])
    matiere = creer_matiere(client, auth, "Mathématiques", 3)
    client.post("/notes", json={"eleve_id": eleve["id"], "matiere_id": matiere["id"], "valeur": 70}, headers=auth)
    assert client.delete(f"/eleves/{eleve['id']}", headers=auth).status_code == 204
    assert client.get("/notes", headers=auth).json() == []
    # la matière peut maintenant être supprimée
    assert client.delete(f"/matieres/{matiere['id']}", headers=auth).status_code == 204
