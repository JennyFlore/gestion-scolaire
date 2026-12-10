# Gestion scolaire : Collège Horizon

Application web de gestion scolaire (LOG3550, ISTEAH, automne 2026) : classes, élèves, matières, saisie des notes et relevé avec moyenne pondérée.
Backend **FastAPI** + PostgreSQL, frontend **Next.js** + Tailwind CSS.

## Membres de l'équipe
| Nom | Matricule | Responsabilité |
|---|---|---|
| Jenny Flore CHERFILS | CHEJ94522000 | Backend, base de données, tests |
| Jean-Vanex NOEL | noej22051993 | Frontend |

## Identifiants de l'administrateur de test
- Courriel : `admin@horizon.ht`
- Mot de passe : `Admin2026!`

Ce compte est créé automatiquement au premier démarrage du backend, à partir de `ADMIN_EMAIL` et `ADMIN_PASSWORD` dans `backend/.env`.

## Prérequis
Python 3.11 ou plus, Node.js 20 ou plus, PostgreSQL 14 ou plus (ou Docker).

## Lancer le backend (port 8000)
```bash
# 1. Créer la base PostgreSQL (une seule fois)
createdb -U postgres gestion_scolaire        # ou via pgAdmin

# 2. Environnement Python
cd backend
python -m venv .venv
source .venv/bin/activate                    # Windows : .venv\Scripts\activate
pip install -r requirements.txt

# 3. Configuration
cp .env.example .env                         # Windows : copy .env.example .env
# Ouvrir .env : remplacer CHANGE_ME dans DATABASE_URL (mot de passe PostgreSQL)
# et générer SECRET_KEY :
python -c "import secrets; print(secrets.token_hex(32))"

# 4. Démarrer (les tables et l'administrateur sont créés automatiquement)
uvicorn app.main:app --reload
```
Documentation Swagger : <http://localhost:8000/docs>

Données de démonstration (facultatif) : `python -m app.seed_demo`

## Lancer le frontend (port 3000)
_À compléter par le membre du frontend._
```bash
cd frontend
cp .env.example .env.local     # NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
```
Ouvrir <http://localhost:3000> et se connecter avec l'administrateur de test.

## Tests
```bash
cd backend
python -m pytest -q
```
Les tests utilisent une base SQLite en mémoire : PostgreSQL n'est pas nécessaire.

## Avec Docker (bonus)
```bash
cp .env.example .env           # remplir les CHANGE_ME
docker compose up --build
```
Lance PostgreSQL et l'API (<http://localhost:8000/docs>). Le service `frontend` s'active dans `docker-compose.yml` une fois `frontend/Dockerfile` créé.

## Structure du dépôt
```
gestion-scolaire/
|-- backend/        API FastAPI (app/, tests/, requirements.txt, .env.example)
|-- frontend/       Application Next.js
|-- docs/           Contrat de l'API
|-- .github/workflows/ci.yml   Tests automatiques (GitHub Actions)
|-- docker-compose.yml
`-- README.md
```

## Sécurité
Mots de passe hachés avec bcrypt, authentification par jeton JWT, toutes les routes protégées sauf `/auth/login`. Aucun secret dans le dépôt : les fichiers `.env` sont ignorés par Git, seuls les `.env.example` sont versionnés.
