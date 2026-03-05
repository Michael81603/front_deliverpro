import { useEffect, useState } from 'react';
import Modal from '../components/Modal';

const STATUTS = ['en attente', 'en cours', 'livrée', 'payée'];

export default function CommandeModal({ commande, entreprises, livreurs, onClose, onSubmit }) {
  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    entrepriseId: String(commande?.entrepriseId ?? entreprises[0]?.id ?? ''),
    clientNom: commande?.clientNom || '',
    telephone: commande?.telephone || '',
    adresse: commande?.adresse || '',
    prix: commande?.prix ?? '',
    coutLivraison: commande?.coutLivraison ?? '',
    depense: commande?.depense ?? 0,
    livreurId: String(commande?.livreurId ?? livreurs[0]?.id ?? ''),
    statut: commande?.statut || 'en attente',
    date: commande?.date || today,
  });

  useEffect(() => {
    setForm({
      entrepriseId: String(commande?.entrepriseId ?? entreprises[0]?.id ?? ''),
      clientNom: commande?.clientNom || '',
      telephone: commande?.telephone || '',
      adresse: commande?.adresse || '',
      prix: commande?.prix ?? '',
      coutLivraison: commande?.coutLivraison ?? '',
      depense: commande?.depense ?? 0,
      livreurId: String(commande?.livreurId ?? livreurs[0]?.id ?? ''),
      statut: commande?.statut || 'en attente',
      date: commande?.date || today,
    });
  }, [commande, entreprises, livreurs, today]);

  const hasLivreurs = livreurs.length > 0;
  const hasActiveLivreurs = livreurs.some((livreur) => livreur.actif !== false);

  return (
    <Modal title={`${commande ? 'Modifier' : 'Nouvelle'} Commande`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ id: commande?.id ?? null, data: form });
        }}
      >
        <div className="form-grid">
          <div className="form-full">
            <label className="form-label">Entreprise</label>
            <select
              className="form-input"
              value={form.entrepriseId}
              onChange={(e) => setForm((prev) => ({ ...prev, entrepriseId: e.target.value }))}
              required
            >
              {!entreprises.length ? <option value="">Aucune entreprise disponible</option> : null}
              {entreprises.map((ent) => (
                <option key={ent.id} value={String(ent.id)}>
                  {ent.nom}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Nom Client</label>
            <input className="form-input" value={form.clientNom} onChange={(e) => setForm((p) => ({ ...p, clientNom: e.target.value }))} required />
          </div>
          <div>
            <label className="form-label">Telephone</label>
            <input className="form-input" value={form.telephone} onChange={(e) => setForm((p) => ({ ...p, telephone: e.target.value }))} />
          </div>
          <div className="form-full">
            <label className="form-label">Adresse de livraison</label>
            <input className="form-input" value={form.adresse} onChange={(e) => setForm((p) => ({ ...p, adresse: e.target.value }))} />
          </div>
          <div>
            <label className="form-label">Prix Commande (MGA)</label>
            <input className="form-input" type="number" min="0.01" step="0.01" value={form.prix} onChange={(e) => setForm((p) => ({ ...p, prix: e.target.value }))} required />
          </div>
          <div>
            <label className="form-label">Cout Livraison (MGA)</label>
            <input className="form-input" type="number" min="0" step="0.01" value={form.coutLivraison} onChange={(e) => setForm((p) => ({ ...p, coutLivraison: e.target.value }))} />
          </div>
          <div>
            <label className="form-label">Depense liee (MGA)</label>
            <input className="form-input" type="number" min="0" step="0.01" value={form.depense} onChange={(e) => setForm((p) => ({ ...p, depense: e.target.value }))} />
          </div>
          <div>
            <label className="form-label">Livreur (obligatoire)</label>
            <select
              className="form-input"
              value={form.livreurId}
              onChange={(e) => setForm((p) => ({ ...p, livreurId: e.target.value }))}
              disabled={!hasLivreurs}
              required
            >
              {!hasLivreurs ? <option value="">Aucun livreur disponible</option> : null}
              {livreurs.map((livreur) => (
                <option key={livreur.id} value={String(livreur.id)}>
                  {livreur.nom}
                  {livreur.actif === false ? ' (inactif)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Statut</label>
            <select className="form-input" value={form.statut} onChange={(e) => setForm((p) => ({ ...p, statut: e.target.value }))}>
              {STATUTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Date</label>
            <input className="form-input" type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} required />
          </div>
        </div>
        {!hasLivreurs ? (
          <div className="alert alert-warning">
            <i className="fa-solid fa-triangle-exclamation ui-fa" />
            Aucun livreur enregistre.
          </div>
        ) : null}
        {hasLivreurs && !hasActiveLivreurs ? (
          <div className="alert alert-warning">
            <i className="fa-solid fa-triangle-exclamation ui-fa" />
            Aucun livreur actif disponible. Les livreurs enregistres sont affiches.
          </div>
        ) : null}
        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" type="submit" disabled={!hasLivreurs}>{commande ? 'Modifier' : 'Creer'}</button>
        </div>
      </form>
    </Modal>
  );
}
