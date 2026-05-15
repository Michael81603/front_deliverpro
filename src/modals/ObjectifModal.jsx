import { useEffect, useState } from 'react';
import Modal from '../components/Modal';

const EXPENSE_CATEGORIES = [
  { id: '', label: 'Toutes les categories' },
  { id: 'vente', label: 'Vente' },
  { id: 'prestation', label: 'Prestation' },
  { id: 'salaire', label: 'Salaire' },
  { id: 'loyer', label: 'Loyer' },
  { id: 'fournitures', label: 'Fournitures' },
  { id: 'transport', label: 'Transport' },
  { id: 'utilitaires', label: 'Utilitaires' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'autre', label: 'Autre' },
];

export default function ObjectifModal({ objectif, objectifType, entreprises = [], onClose, onSubmit }) {
  const today = new Date().toISOString().split('T')[0];
  const monthStart = `${today.slice(0, 7)}-01`;
  const [form, setForm] = useState({
    label: '',
    categorie: '',
    entrepriseId: '',
    montant: '',
    dateDebut: monthStart,
    dateFin: today,
    seuilAlerte: 80,
    notificationEmail: true,
  });

  useEffect(() => {
    setForm({
      label: objectif?.label || (objectifType === 'revenu' ? 'Objectif revenu' : 'Budget depenses'),
      categorie: objectifType === 'depense' ? (objectif?.categorie || '') : '',
      entrepriseId: objectifType === 'revenu' ? String(objectif?.entrepriseId || '') : '',
      montant: objectif?.montant || '',
      dateDebut: objectif?.dateDebut || objectif?.progression?.periodeDebut || monthStart,
      dateFin: objectif?.dateFin || objectif?.progression?.periodeFin || today,
      seuilAlerte: objectif?.seuilAlerte || objectif?.progression?.seuilAlerte || 80,
      notificationEmail: objectif?.notificationEmail ?? true,
    });
  }, [objectif, objectifType, monthStart, today]);

  const typeLabel = objectifType === 'revenu' ? 'Objectif' : 'Budget';

  return (
    <Modal title={`${objectif ? 'Modifier' : 'Ajouter'} ${typeLabel}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ id: objectif?.id ?? null, type: objectifType, ...form });
        }}
      >
        <div className="form-group">
          <label className="form-label">Nom</label>
          <input
            className="form-input"
            value={form.label}
            onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">Montant cible (MGA)</label>
          <input
            className="form-input"
            type="number"
            min="0.01"
            step="0.01"
            value={form.montant}
            onChange={(e) => setForm((prev) => ({ ...prev, montant: e.target.value }))}
            required
          />
        </div>
        {objectifType === 'depense' ? (
          <div className="form-group">
            <label className="form-label">Categorie du budget</label>
            <select
              className="form-input"
              value={form.categorie}
              onChange={(e) => setForm((prev) => ({ ...prev, categorie: e.target.value }))}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat.id || 'all'} value={cat.id}>{cat.label}</option>
              ))}
            </select>
          </div>
        ) : null}
        {objectifType === 'revenu' ? (
          <div className="form-group">
            <label className="form-label">Portee de l objectif</label>
            <select
              className="form-input"
              value={form.entrepriseId}
              onChange={(e) => setForm((prev) => ({ ...prev, entrepriseId: e.target.value }))}
            >
              <option value="">Toutes les entreprises</option>
              {entreprises.map((ent) => (
                <option key={ent.id} value={String(ent.id)}>{ent.nom}</option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Date debut</label>
            <input
              className="form-input"
              type="date"
              value={form.dateDebut}
              onChange={(e) => setForm((prev) => ({ ...prev, dateDebut: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date fin</label>
            <input
              className="form-input"
              type="date"
              value={form.dateFin}
              onChange={(e) => setForm((prev) => ({ ...prev, dateFin: e.target.value }))}
              required
            />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Seuil d alerte (%)</label>
          <input
            className="form-input"
            type="number"
            min="1"
            max="100"
            value={form.seuilAlerte}
            onChange={(e) => setForm((prev) => ({ ...prev, seuilAlerte: e.target.value }))}
            required
          />
        </div>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.notificationEmail}
            onChange={(e) => setForm((prev) => ({ ...prev, notificationEmail: e.target.checked }))}
          />
          <span>Envoyer un email en cas d alerte budget</span>
        </label>
        <div className="small-text form-help">
          La progression sera calculee avec les transactions de la periode
          {objectifType === 'depense' ? ' et de la categorie choisie' : ' selon la portee choisie'}.
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" type="submit">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}
