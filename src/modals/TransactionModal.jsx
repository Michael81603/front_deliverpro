import { useEffect, useState } from 'react';
import Modal from '../components/Modal';

export default function TransactionModal({ transactionType, entreprises, onClose, onSubmit }) {
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    type: transactionType === 'revenu' ? 'revenu' : 'depense',
    label: '',
    montant: '',
    entrepriseId: '',
    date: today,
  });

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      type: transactionType === 'revenu' ? 'revenu' : 'depense',
    }));
  }, [transactionType]);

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
          <label className="form-label">Entreprise (optionnel)</label>
          <select className="form-input" value={form.entrepriseId} onChange={(e) => setForm((p) => ({ ...p, entrepriseId: e.target.value }))}>
            <option value="">General</option>
            {entreprises.map((ent) => (
              <option key={ent.id} value={String(ent.id)}>{ent.nom}</option>
            ))}
          </select>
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
