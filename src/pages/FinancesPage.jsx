import { formatMoney, normalizeTransactionType } from '../api';
import StatCard from '../components/StatCard';

function getPeriodLabel(filters) {
  if (filters.mode === 'jour') return `Jour selectionne : ${filters.date}`;
  return `Mois selectionne : ${filters.mois}`;
}

export default function FinancesPage({ stats, transactions, entreprises, filters, onFiltersChange }) {
  return (
    <div>
      <div className="stats-grid stats-grid-3">
        <StatCard color="green" icon="fa-sack-dollar" label="Revenus" value={formatMoney(stats.revenues)} />
        <StatCard color="red" icon="fa-money-bill-wave" label="Depenses" value={formatMoney(stats.depenses)} />
        <StatCard color={stats.benefice >= 0 ? 'green' : 'red'} icon="fa-chart-line" label="Benefice Net" value={formatMoney(stats.benefice)} />
      </div>

      <div className="table-container table-container-scroll finance-transactions-table">
        <div className="table-header">
          <div>
            <div className="table-title">Journal des Transactions</div>
            <div className="small-text">{getPeriodLabel(filters)}</div>
          </div>
          <div className="finance-filter-bar">
            <div className="mode-toggle" aria-label="Filtre periode transactions">
              <button
                className={filters.mode === 'jour' ? 'active' : ''}
                type="button"
                onClick={() => onFiltersChange((prev) => ({ ...prev, mode: 'jour' }))}
              >
                Jour
              </button>
              <button
                className={filters.mode === 'mois' ? 'active' : ''}
                type="button"
                onClick={() => onFiltersChange((prev) => ({ ...prev, mode: 'mois' }))}
              >
                Mois
              </button>
            </div>
            {filters.mode === 'jour' ? (
              <input
                className="form-input finance-date-input"
                type="date"
                value={filters.date}
                onChange={(e) => onFiltersChange((prev) => ({ ...prev, date: e.target.value }))}
              />
            ) : (
              <input
                className="form-input finance-date-input"
                type="month"
                value={filters.mois}
                onChange={(e) => onFiltersChange((prev) => ({ ...prev, mois: e.target.value }))}
              />
            )}
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Type</th>
              <th>Categorie</th>
              <th>Libelle</th>
              <th>Entreprise</th>
              <th>Montant</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((txn) => {
              const ent = entreprises.find((e) => String(e.id) === String(txn.entrepriseId));
              const isRevenue = normalizeTransactionType(txn.type) === 'revenu';
              return (
                <tr key={txn.id}>
                  <td>#{txn.id}</td>
                  <td>
                    <span className={`badge ${isRevenue ? 'badge-delivered' : 'badge-pending'}`}>
                      {isRevenue ? 'Revenu' : 'Depense'}
                    </span>
                  </td>
                  <td>{txn.categorie || 'autre'}</td>
                  <td>{txn.label || '-'}</td>
                  <td>{ent?.nom || 'General'}</td>
                  <td className={isRevenue ? 'money-green' : 'money-red'}>
                    {isRevenue ? '+' : '-'}
                    {formatMoney(txn.montant)}
                  </td>
                  <td>{txn.date}</td>
                </tr>
              );
            })}
            {!transactions.length ? (
              <tr>
                <td colSpan={7} className="empty-cell">Aucune transaction.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
