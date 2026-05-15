import Modal from '../components/Modal';
import { formatMoney, getStatsForEntreprise, normalizeTransactionType, toNumber } from '../api';

export default function EntrepriseStatsModal({ entreprise, db, dashboard = null, onClose }) {
  if (!entreprise) return null;

  const localStats = getStatsForEntreprise(db, entreprise.id);
  const revenus = toNumber(dashboard?.totaux_periode?.revenus ?? dashboard?.stats?.revenus ?? localStats.rev);
  const depenses = toNumber(dashboard?.totaux_periode?.depenses ?? dashboard?.stats?.depenses ?? localStats.dep);
  const benefice = toNumber(dashboard?.totaux_periode?.benefice ?? dashboard?.stats?.benefice ?? (revenus - depenses));
  const periode = dashboard?.periode || null;
  const transactions = Array.isArray(dashboard?.transactions_recentes)
    ? dashboard.transactions_recentes.map((txn) => ({
        id: txn.id,
        type: txn.type,
        label: txn.label,
        montant: txn.montant,
      }))
    : (db.transactions || [])
        .filter((txn) => String(txn.entrepriseId) === String(entreprise.id))
        .slice(0, 10);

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
      <div className="small-text modal-list-title">{transactions.length} transactions recentes</div>
      <div className="modal-list">
        {transactions.map((txn) => {
          const isRevenue = normalizeTransactionType(txn.type) === 'revenu';
          return (
            <div key={txn.id} className="between-row list-row">
              <span>{txn.label || '-'}</span>
              <div className="actions-row">
                <span className={isRevenue ? 'money-green' : 'money-red'}>{formatMoney(txn.montant)}</span>
                <span className={`badge ${isRevenue ? 'badge-delivered' : 'badge-pending'}`}>
                  {isRevenue ? 'Revenu' : 'Depense'}
                </span>
              </div>
            </div>
          );
        })}
        {!transactions.length ? <div className="empty-cell">Aucune transaction.</div> : null}
      </div>
      <div className="modal-footer">
        <button className="btn btn-secondary" type="button" onClick={onClose}>Fermer</button>
      </div>
    </Modal>
  );
}
