import { useEffect, useState } from 'react';
import Modal from '../components/Modal';

export default function EntrepriseModal({ entreprise, onClose, onSubmit }) {
  const [form, setForm] = useState({
    nom: entreprise?.nom || '',
    adresse: entreprise?.adresse || '',
    telephone: entreprise?.telephone || '',
  });

  useEffect(() => {
    setForm({
      nom: entreprise?.nom || '',
      adresse: entreprise?.adresse || '',
      telephone: entreprise?.telephone || '',
    });
  }, [entreprise]);

  return (
    <Modal title={`${entreprise ? 'Modifier' : 'Nouvelle'} Entreprise`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ id: entreprise?.id ?? null, data: form });
        }}
      >
        <div className="form-group">
          <label className="form-label">Nom de l entreprise</label>
          <input className="form-input" value={form.nom} onChange={(e) => setForm((p) => ({ ...p, nom: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label className="form-label">Adresse</label>
          <input className="form-input" value={form.adresse} onChange={(e) => setForm((p) => ({ ...p, adresse: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Telephone</label>
          <input className="form-input" value={form.telephone} onChange={(e) => setForm((p) => ({ ...p, telephone: e.target.value }))} />
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" type="submit">{entreprise ? 'Modifier' : 'Creer'}</button>
        </div>
      </form>
    </Modal>
  );
}
