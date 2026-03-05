import { formatMoney, normalizeStatus } from '../api';
import StatusBadge from '../components/StatusBadge';

const STATUTS = ['en attente', 'en cours', 'livrée', 'payée'];

export default function CommandesPage({
  commandes,
  entreprises,
  users,
  filter,
  search,
  onFilter,
  onSearch,
  onEdit,
  onDelete,
}) {
  return (
    <div>
      <div className="filter-bar">
        <input
          className="search-input"
          placeholder="Rechercher commande..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          aria-label="Rechercher une commande"
        />
        <button className={`btn btn-secondary btn-sm ${!filter ? 'active-btn' : ''}`} onClick={() => onFilter('')} type="button">Tout</button>
        {STATUTS.map((s) => (
          <button
            key={s}
            className={`btn btn-secondary btn-sm ${normalizeStatus(filter) === normalizeStatus(s) ? 'active-btn' : ''}`}
            onClick={() => onFilter(s)}
            type="button"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="table-container">
        <div className="table-header">
          <div className="table-title">Commandes ({commandes.length})</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Client</th>
              <th>Entreprise</th>
              <th>Livreur</th>
              <th>Montant</th>
              <th>Livraison</th>
              <th>Statut</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {commandes.map((commande) => {
              const ent = entreprises.find((e) => String(e.id) === String(commande.entrepriseId));
              const liv = users.find((u) => String(u.id) === String(commande.livreurId));
              return (
                <tr key={commande.id}>
                  <td>#{commande.id}</td>
                  <td>
                    <strong>{commande.clientNom}</strong>
                    <br />
                    <span className="small-text">{commande.telephone || '-'}</span>
                  </td>
                  <td>{ent?.nom || '-'}</td>
                  <td>{liv?.nom || 'Non assigne'}</td>
                  <td className="money-green">{formatMoney(commande.prix)}</td>
                  <td>{formatMoney(commande.coutLivraison)}</td>
                  <td><StatusBadge status={commande.statut} /></td>
                  <td>{commande.date}</td>
                  <td>
                    <div className="actions-row">
                      <button className="btn btn-secondary btn-sm btn-icon" type="button" onClick={() => onEdit(commande)} aria-label={`Modifier la commande ${commande.id}`} title="Modifier">
                        <i className="fa-solid fa-pen-to-square ui-fa" />
                      </button>
                      <button className="btn btn-danger btn-sm btn-icon" type="button" onClick={() => onDelete(commande.id)} aria-label={`Supprimer la commande ${commande.id}`} title="Supprimer">
                        <i className="fa-solid fa-trash ui-fa" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!commandes.length ? (
              <tr>
                <td colSpan={9} className="empty-cell">Aucune commande.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
