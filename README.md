# DeliverPro React

Ce dossier contient le frontend React/Vite principal et le wrapper desktop Linux Electron dans `desktop/`. L'ancien wrapper Electron et l'application HTML/CSS/JS ont été déplacés dans `legacy_electron/` pour clarifier l'architecture.

Refonte du projet en React JS (Vite) avec modules:

- Auth admin JWT
- Dashboard financier
- Utilisateurs
- Entreprises
- Transactions financieres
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
VITE_API_TIMEOUT_MS=20000
```

- `VITE_DEV_PROXY=true` (defaut): les appels `/api/*` passent par le proxy Vite.
- `VITE_DEV_PROXY=false`: le frontend appelle l'API directement (utile si le proxy Vite ne peut pas sortir sur internet).
- `VITE_API_ORIGIN` est une origine backend sans suffixe `/api`.

## Build

```bash
npm run build
npm run preview
```

API cible (dev): `http://127.0.0.1:8000`

## Desktop Linux

Le desktop Linux utilise Electron et charge le build React.
Par defaut, l'application desktop cible le backend Django local `http://127.0.0.1:8000`.

```bash
npm install
npm run desktop
```

Dans un autre terminal, lance le backend avant d'utiliser les fonctionnalites:

```bash
cd ../gestion_complet
python manage.py runserver 127.0.0.1:8000
```

Pour generer des paquets Linux:

```bash
npm run desktop:linux
```

Les artefacts sont generes dans `release/` (`AppImage` et `.deb`). Pour cibler un backend local ou une autre API au lancement:

```bash
DELIVERPRO_API_ORIGIN=http://127.0.0.1:8000 npm run desktop
```

Pour lancer l'AppImage avec une API precise:

```bash
DELIVERPRO_API_ORIGIN=http://127.0.0.1:8000 ./release/DeliverPro\ Finance-2.0.0.AppImage
```
