# DeliverPro Legacy Electron UI

Ce dossier contient l'ancien wrapper Electron et l'interface de gestion chargée depuis `DeliveryManager.html`.

Il s'agit d'une version legacy qui utilise un rendu HTML/CSS/JS autonome et une passerelle Electron.

Les fichiers déplacés ici sont :
- `DeliveryManager.html`
- `main.js`
- `preload.js`

## Notes

- Le frontend principal actuellement maintenu est le projet React dans `src/`.
- Cette structure sépare clairement le frontend moderne du code legacy.
