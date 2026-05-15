import { useEffect, useState } from 'react';
import Modal from '../components/Modal';

const CATEGORIES = [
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

export default function TransactionModal({ transactionType, entreprises, onClose, onSubmit }) {
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    type: transactionType === 'revenu' ? 'revenu' : 'depense',
    categorie: transactionType === 'revenu' ? 'vente' : 'autre',
    label: '',
    montant: '',
    entrepriseId: String(entreprises[0]?.id ?? ''),
    description: '',
    date: today,
  });

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      type: transactionType === 'revenu' ? 'revenu' : 'depense',
      categorie: transactionType === 'revenu' ? 'vente' : prev.categorie || 'autre',
      entrepriseId: prev.entrepriseId || String(entreprises[0]?.id ?? ''),
    }));
  }, [entreprises, transactionType]);

  return (
    <Modal title={`Ajouter un ${form.type === 'revenu' ? 'Revenu' : 'Depense'}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(form);
        }}
      >
        <div className="form-group">
          <label className="form-label">Libelle</label>
          <input className="form-input" value={form.label} onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label className="form-label">Montant (MGA)</label>
          <input className="form-input" type="number" min="0.01" step="0.01" value={form.montant} onChange={(e) => setForm((p) => ({ ...p, montant: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label className="form-label">Categorie</label>
          <select className="form-input" value={form.categorie} onChange={(e) => setForm((p) => ({ ...p, categorie: e.target.value }))}>
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.label}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Entreprise</label>
          <select className="form-input" value={form.entrepriseId} onChange={(e) => setForm((p) => ({ ...p, entrepriseId: e.target.value }))} required>
            <option value="" disabled>Selectionner une entreprise</option>
            {entreprises.map((ent) => (
              <option key={ent.id} value={String(ent.id)}>{ent.nom}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-input" rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Date</label>
          <input className="form-input" type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} required />
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" type="submit">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}
