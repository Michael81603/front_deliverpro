import { useState } from 'react';
import Modal from '../components/Modal';

export default function UserModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({
    nom: '',
    email: '',
    password: '',
    telephone: '',
    role: 'livreur',
    actif: true,
  });

  return (
    <Modal title="Nouvel Utilisateur" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(form);
        }}
      >
        <div className="form-group">
          <label className="form-label">Nom</label>
          <input className="form-input" value={form.nom} onChange={(e) => setForm((p) => ({ ...p, nom: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-input" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} autoComplete="email" required />
        </div>
        <div className="form-group">
          <label className="form-label">Mot de passe</label>
          <input className="form-input" type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} autoComplete="new-password" required />
        </div>
        <div className="form-group">
          <label className="form-label">Telephone</label>
          <input className="form-input" value={form.telephone} onChange={(e) => setForm((p) => ({ ...p, telephone: e.target.value }))} />
        </div>
        <div className="form-grid">
          <div>
            <label className="form-label">Role</label>
            <select className="form-input" value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}>
              <option value="livreur">Livreur</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label className="form-label">Statut</label>
            <select className="form-input" value={form.actif ? 'true' : 'false'} onChange={(e) => setForm((p) => ({ ...p, actif: e.target.value === 'true' }))}>
              <option value="true">Actif</option>
              <option value="false">Inactif</option>
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" type="submit">Creer</button>
        </div>
      </form>
    </Modal>
  );
}
