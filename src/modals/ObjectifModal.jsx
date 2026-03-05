import { useEffect, useState } from 'react';
import Modal from '../components/Modal';

export default function ObjectifModal({ objectif, objectifType, onClose, onSubmit }) {
  const [montant, setMontant] = useState(objectif?.montant || '');

  useEffect(() => {
    setMontant(objectif?.montant || '');
  }, [objectif]);

  return (
    <Modal title={`Modifier Objectif ${objectifType === 'revenu' ? 'Revenu' : 'Depenses'}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ id: objectif?.id ?? null, type: objectifType, montant });
        }}
      >
        <div className="form-group">
          <label className="form-label">Montant cible (MGA)</label>
          <input className="form-input" type="number" min="0.01" step="0.01" value={montant} onChange={(e) => setMontant(e.target.value)} required />
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" type="submit">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}
