import { formatMoney, getStatsForEntreprise } from '../api';

export default function EntreprisesPage({ entreprises, db, onOpenStats, onEdit, onDelete }) {
  return (
    <div className="cards-grid">
      {entreprises.map((ent) => {
        const stats = getStatsForEntreprise(db, ent.id);
        return (
          <div key={ent.id} className="card">
            <div className="entreprise-header">
              <div>
                <div className="card-title">{ent.nom}</div>
                <div className="small-text">{ent.adresse || '-'}</div>
              </div>
              <div className="actions-row">
                <button className="btn btn-secondary btn-sm btn-icon" type="button" onClick={() => onEdit(ent)} aria-label={`Modifier l entreprise ${ent.nom}`} title="Modifier">
                  <i className="fa-solid fa-pen-to-square ui-fa" />
                </button>
                <button className="btn btn-danger btn-sm btn-icon" type="button" onClick={() => onDelete(ent.id)} aria-label={`Supprimer l entreprise ${ent.nom}`} title="Supprimer">
                  <i className="fa-solid fa-trash ui-fa" />
                </button>
              </div>
            </div>

            <div className="mini-grid">
              <div>
                <div className="small-text">Revenu</div>
                <div className="money-green">{formatMoney(stats.rev)}</div>
              </div>
              <div>
                <div className="small-text">Benefice</div>
                <div className={stats.benefice >= 0 ? 'money-green' : 'money-red'}>{formatMoney(stats.benefice)}</div>
              </div>
            </div>

            <div className="between-row">
              <span className="small-text">{stats.nb} transactions</span>
              <span className="small-text">{ent.telephone || '-'}</span>
            </div>

            <button className="btn btn-secondary btn-sm" type="button" onClick={() => onOpenStats(ent)}>
              Voir dashboard
            </button>
          </div>
        );
      })}
      {!entreprises.length ? <div className="empty-state">Aucune entreprise disponible.</div> : null}
    </div>
  );
}
