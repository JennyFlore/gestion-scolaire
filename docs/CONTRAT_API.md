# Contrat de l'API (à lire par le membre du frontend)

Base : `NEXT_PUBLIC_API_URL` (par défaut `http://localhost:8000`). Documentation interactive : `/docs`.
Toutes les routes, sauf `POST /auth/login`, exigent l'en-tête `Authorization: Bearer <jeton>`.
Sans jeton valide : **401**. Les données en entrée et en sortie sont en JSON.

## Codes et erreurs
| Code | Sens | Forme de l'erreur |
|---|---|---|
| 200 / 201 / 204 | succès (204 = suppression, corps vide) | |
| 400 | règle métier : doublon, classe non vide, note déjà saisie… | `{"detail": "message lisible"}` |
| 401 | jeton absent, invalide ou expiré (ou mauvais identifiants au login) | `{"detail": "..."}` |
| 404 | ressource introuvable | `{"detail": "Élève introuvable"}` |
| 422 | champ invalide | `{"detail": [{"loc": ["body","valeur"], "msg": "...", "type": "..."}]}` |

## Routes
| Méthode | Route | Corps (entrée) | Réponse |
|---|---|---|---|
| POST | `/auth/login` | `{email, mot_de_passe}` | `{access_token, token_type}` |
| GET | `/stats` | | `{nb_eleves, nb_classes, nb_matieres}` |
| GET, POST | `/classes` | `{nom, annee_scolaire}` | `{id, nom, annee_scolaire, nb_eleves}` |
| GET, PUT, DELETE | `/classes/{id}` | idem | idem |
| GET | `/eleves?classe_id=&q=&page=1&limit=20` | | liste ; total dans l'en-tête **`X-Total-Count`** |
| POST | `/eleves` | `{matricule, nom, prenom, date_naissance (AAAA-MM-JJ), sexe ("M"/"F"), classe_id}` | `{id, matricule, nom, prenom, date_naissance, sexe, classe_id, classe_nom}` |
| GET, PUT, DELETE | `/eleves/{id}` | idem | idem |
| GET | `/eleves/{id}/releve` | | `{eleve, lignes:[{note_id, matiere_id, matiere, coefficient, valeur, date}], moyenne}` (`moyenne` = `null` sans notes) |
| GET, POST | `/matieres` | `{nom, coefficient}` (coefficient > 0) | `{id, nom, coefficient}` |
| GET, PUT, DELETE | `/matieres/{id}` | idem | idem |
| GET | `/notes?eleve_id=` | | `[{id, eleve_id, matiere_id, valeur, date, eleve_nom, matiere_nom, coefficient}]` |
| POST | `/notes` | `{eleve_id, matiere_id, valeur (0 à 100), date (facultatif)}` | note |
| PUT, DELETE | `/notes/{id}` | idem | note / 204 |

## Règles à connaître côté interface
- `q` cherche dans le nom, le prénom et le matricule ; `limit` va jusqu'à 500 (utile pour remplir une liste déroulante d'élèves).
- Une **seule note par élève et par matière** : un doublon renvoie 400 (« modifiez-la plutôt »).
- Supprimer une classe qui contient des élèves, ou une matière qui a des notes, renvoie 400 avec un message à afficher tel quel.
- Supprimer un élève supprime aussi ses notes.
- Pour que le navigateur puisse lire `X-Total-Count`, l'API l'expose déjà via CORS ; l'origine du frontend doit être dans `CORS_ORIGINS` (par défaut `http://localhost:3000`).

## Données de démonstration
`cd backend && python -m app.seed_demo` crée 4 classes, 7 matières, 16 élèves et leurs notes. Administrateur : voir `backend/.env.example`.

## Modèle de `frontend/Dockerfile` (bonus Docker)
```dockerfile
FROM node:22-alpine
WORKDIR /app
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```
