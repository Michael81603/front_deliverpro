import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { formatMoney, getStatsForEntreprise, toNumber } from '../api';

export default function EntrepriseStatsModal({ entreprise, db, dashboard = null, onClose }) {
  if (!entreprise) return null;

  const localStats = getStatsForEntreprise(db, entreprise.id);
  const revenus = toNumber(dashboard?.totaux_periode?.revenus ?? dashboard?.stats?.revenus ?? localStats.rev);
  const depenses = toNumber(dashboard?.totaux_periode?.depenses ?? dashboard?.stats?.depenses ?? localStats.dep);
  const benefice = toNumber(dashboard?.totaux_periode?.benefice ?? dashboard?.stats?.benefice ?? (revenus - depenses));

  const commandes = Array.isArray(dashboard?.commandes_recentes)
    ? dashboard.commandes_recentes.map((item) => ({
        id: item.id,
        clientNom: item.client_nom || item.clientNom || '-',
        prix: toNumber(item.prix),
        statut: item.statut || '',
      }))
    : (db.commandes || []).filter((c) => String(c.entrepriseId) === String(entreprise.id));

  const periode = dashboard?.periode || null;

  return (
    <Modal title={`Dashboard - ${entreprise.nom}`} onClose={onClose}>
      <div className="form-grid stats-modal-grid">
        <div className="card-sm center-card">
          <div className="small-text">REVENU</div>
          <div className="money-green">{formatMoney(revenus)}</div>
        </div>
        <div className="card-sm center-card">
          <div className="small-text">DEPENSES</div>
          <div className="money-red">{formatMoney(depenses)}</div>
        </div>
        <div className="card-sm center-card">
          <div className="small-text">BENEFICE</div>
          <div className={benefice >= 0 ? 'money-green' : 'money-red'}>{formatMoney(benefice)}</div>
        </div>
      </div>
      {periode ? <div className="small-text modal-list-title">Periode: {periode}</div> : null}
      <div className="small-text modal-list-title">{commandes.length} commandes au total</div>
      <div className="modal-list">
        {commandes.slice(0, 10).map((commande) => (
          <div key={commande.id} className="between-row list-row">
            <span>{commande.clientNom}</span>
            <div className="actions-row">
              <span className="money-green">{formatMoney(commande.prix)}</span>
              <StatusBadge status={commande.statut} />
            </div>
          </div>
        ))}
      </div>
      <div className="modal-footer">
        <button className="btn btn-secondary" type="button" onClick={onClose}>Fermer</button>
      </div>
    </Modal>
  );
}
