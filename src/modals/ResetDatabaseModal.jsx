import { useState } from 'react';
import Modal from '../components/Modal';

export default function ResetDatabaseModal({ onClose, onConfirm }) {
  const [confirmText, setConfirmText] = useState('');

  return (
    <Modal title="Remise a zero Base de donnees" onClose={onClose}>
      <div className="alert alert-warning">
        <i className="fa-solid fa-triangle-exclamation ui-fa" /> Action irreversible
      </div>
      <div className="small-text">
        Cette action supprime commandes, transactions, objectifs, entreprises et utilisateurs non-admin.
      </div>
      <div className="form-group">
        <label className="form-label">Tape RESET pour confirmer</label>
        <input className="form-input" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="RESET" />
      </div>
      <div className="modal-footer">
        <button className="btn btn-secondary" type="button" onClick={onClose}>Annuler</button>
        <button
          className="btn btn-danger"
          type="button"
          disabled={confirmText.trim().toUpperCase() !== 'RESET'}
          onClick={() => {
            if (confirmText.trim().toUpperCase() !== 'RESET') return;
            onConfirm();
          }}
        >
          Confirmer la remise a zero
        </button>
      </div>
    </Modal>
  );
}
