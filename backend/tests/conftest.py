"""Configuration des tests : base SQLite en mémoire, aucune connexion à PostgreSQL."""
import os
import secrets

# Ces variables doivent exister AVANT l'import de l'application.
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = secrets.token_hex(32)
os.environ["ADMIN_EMAIL"] = "admin@test.ht"
ADMIN_PASSWORD = secrets.token_urlsafe(12)
os.environ["ADMIN_PASSWORD"] = ADMIN_PASSWORD

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Base  # noqa: E402


@pytest.fixture()
def client():
    """Client de test avec une base vide et l'administrateur créé au démarrage."""
    Base.metadata.drop_all(bind=engine)
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def auth(client):
    """En-têtes Authorization d'un administrateur connecté."""
    r = client.post("/auth/login", json={"email": "admin@test.ht", "mot_de_passe": ADMIN_PASSWORD})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
