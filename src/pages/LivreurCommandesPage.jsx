import { formatMoney, normalizeStatus } from '../api';
import StatusBadge from '../components/StatusBadge';

const FILTERS = ['en attente', 'en cours', 'livree', 'payee'];

export default function LivreurCommandesPage({
  commandes,
  search,
  filter,
  onSearch,
  onFilter,
  onStart,
  onDeliver,
  onPay,
}) {
  return (
    <div>
      <div className="filter-bar">
        <input
          className="search-input"
          placeholder="Rechercher commande..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          aria-label="Rechercher mes commandes"
        />
        <button className={`btn btn-secondary btn-sm ${!filter ? 'active-btn' : ''}`} onClick={() => onFilter('')} type="button">Tout</button>
        {FILTERS.map((item) => (
          <button
            key={item}
            className={`btn btn-secondary btn-sm ${normalizeStatus(filter) === normalizeStatus(item) ? 'active-btn' : ''}`}
            onClick={() => onFilter(item)}
            type="button"
          >
            {normalizeStatus(item)}
          </button>
        ))}
      </div>

      <div className="table-container">
        <div className="table-header">
          <div className="table-title">Mes Commandes ({commandes.length})</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Client</th>
              <th>Entreprise</th>
              <th>Montant</th>
              <th>Statut</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {commandes.map((commande) => {
              const status = normalizeStatus(commande.statut);
              const canStart = status === 'en attente';
              const canDeliver = status === 'en cours';
              const canPay = status === normalizeStatus('livree');
              return (
                <tr key={commande.id}>
                  <td>#{commande.id}</td>
                  <td>
                    <strong>{commande.clientNom || '-'}</strong>
                    <br />
                    <span className="small-text">{commande.telephone || '-'}</span>
                  </td>
                  <td>{commande.entrepriseNom || '-'}</td>
                  <td className="money-green">{formatMoney(commande.prix)}</td>
                  <td><StatusBadge status={commande.statut} /></td>
                  <td>{commande.date}</td>
                  <td>
                    <div className="actions-row">
                      {canStart ? (
                        <button className="btn btn-secondary btn-sm" type="button" onClick={() => onStart(commande)}>Demarrer</button>
                      ) : null}
                      {canDeliver ? (
                        <button className="btn btn-primary btn-sm" type="button" onClick={() => onDeliver(commande)}>Livree</button>
                      ) : null}
                      {canPay ? (
                        <button className="btn btn-success btn-sm" type="button" onClick={() => onPay(commande)}>Payee</button>
                      ) : null}
                      {!canStart && !canDeliver && !canPay ? <span className="small-text">Terminee</span> : null}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!commandes.length ? (
              <tr>
                <td colSpan={7} className="empty-cell">Aucune commande assignee.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
