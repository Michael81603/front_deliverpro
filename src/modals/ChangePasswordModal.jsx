import { useState } from 'react';
import Modal from '../components/Modal';

export default function ChangePasswordModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  return (
    <Modal title="Changer le mot de passe" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(form);
        }}
      >
        <div className="form-group">
          <label className="form-label">Mot de passe actuel</label>
          <input
            className="form-input"
            type="password"
            value={form.oldPassword}
            onChange={(e) => setForm((prev) => ({ ...prev, oldPassword: e.target.value }))}
            autoComplete="current-password"
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">Nouveau mot de passe</label>
          <input
            className="form-input"
            type="password"
            minLength={6}
            value={form.newPassword}
            onChange={(e) => setForm((prev) => ({ ...prev, newPassword: e.target.value }))}
            autoComplete="new-password"
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">Confirmer le nouveau mot de passe</label>
          <input
            className="form-input"
            type="password"
            minLength={6}
            value={form.confirmPassword}
            onChange={(e) => setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
            autoComplete="new-password"
            required
          />
        </div>
        <div className="small-text form-help">
          Le changement s applique au compte admin connecte.
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" type="submit">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}
