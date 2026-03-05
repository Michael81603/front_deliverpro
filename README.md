# DeliverPro React

Refonte du projet en React JS (Vite) avec modules:

- Auth admin JWT
- Dashboard
- Commandes
- Utilisateurs
- Entreprises
- Finances
- Objectifs/Budget
- Export PDF
- Remise a zero BDD

## Installation

```bash
npm install
npm run dev
```

## Configuration API (dev)

Variables optionnelles dans `.env.local`:

```bash
VITE_API_ORIGIN=http://127.0.0.1:8000
VITE_DEV_PROXY=true
```

- `VITE_DEV_PROXY=true` (defaut): les appels `/api/*` passent par le proxy Vite.
- `VITE_DEV_PROXY=false`: le frontend appelle l'API directement (utile si le proxy Vite ne peut pas sortir sur internet).

## Build

```bash
npm run build
npm run preview
```

API cible (dev): `http://127.0.0.1:8000`
