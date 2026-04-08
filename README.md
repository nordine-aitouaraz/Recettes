# Cahier de Recettes API

API REST complète pour gérer des recettes de cuisine collaboratives: publication, consultation, commentaires, filtrage et documentation Swagger.

## Stack technique

- Node.js
- Express.js
- MongoDB + Mongoose
- JWT pour l'authentification
- Swagger (OpenAPI)

## Structure du projet

```text
cahier_de_recettes/
  src/
    config/
      database.js
      swagger.js
    controllers/
      auth.controller.js
      recipe.controller.js
      comment.controller.js
    middlewares/
      auth.middleware.js
      error.middleware.js
      validation.middleware.js
    models/
      User.js
      Recipe.js
      Comment.js
    routes/
      index.js
      auth.routes.js
      recipes.routes.js
      comments.routes.js
    utils/
      apiError.js
      asyncHandler.js
    app.js
    server.js
  .env.example
  .gitignore
  package.json
  README.md
```

## Installation

```bash
npm install
cp .env.example .env
```

## Variables d'environnement

```env
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/cahier_de_recettes
JWT_SECRET=replace_with_a_strong_secret
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

## Lancement

```bash
npm run dev
```

API disponible sur:

- Base URL: `http://localhost:4000/api`
- Swagger UI: `http://localhost:4000/api/docs`
- Health check: `GET /api/health`

## Endpoints principaux

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Recettes

- `GET /api/recipes`
- `GET /api/recipes/:id`
- `POST /api/recipes`
- `PUT /api/recipes/:id`
- `DELETE /api/recipes/:id`

### Commentaires

- `GET /api/recipes/:recipeId/comments`
- `POST /api/recipes/:recipeId/comments`
- `PUT /api/comments/:commentId`
- `DELETE /api/comments/:commentId`

## Filtres supportés sur les recettes

`GET /api/recipes` accepte les query params suivants:

- `q`: recherche texte plein
- `category`: catégorie
- `difficulty`: easy | medium | hard
- `author`: id auteur
- `tags`: liste CSV (ex: `dessert,vegan`)
- `maxTotalTime`: temps total max (prep + cuisson)
- `isPublished`: true | false
- `page`: pagination
- `limit`: taille de page

## Publication sur GitHub

1. Créer un repository vide nommé `cahier_de_recettes`.
2. Initialiser git localement puis pousser:

```bash
git init
git add .
git commit -m "feat: initial Cahier de Recettes API"
git branch -M main
git remote add origin https://github.com/<votre-username>/cahier_de_recettes.git
git push -u origin main
```
