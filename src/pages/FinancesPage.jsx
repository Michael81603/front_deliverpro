import { formatMoney, normalizeTransactionType } from '../api';
import StatCard from '../components/StatCard';

export default function FinancesPage({ stats, transactions, entreprises }) {
  return (
    <div>
      <div className="stats-grid stats-grid-3">
        <StatCard color="green" icon="fa-sack-dollar" label="Revenus" value={formatMoney(stats.revenues)} />
        <StatCard color="red" icon="fa-money-bill-wave" label="Depenses" value={formatMoney(stats.depenses)} />
        <StatCard color={stats.benefice >= 0 ? 'green' : 'red'} icon="fa-chart-line" label="Benefice Net" value={formatMoney(stats.benefice)} />
      </div>

      <div className="table-container">
        <div className="table-header">
          <div className="table-title">Journal des Transactions</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Type</th>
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
                <td colSpan={6} className="empty-cell">Aucune transaction.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
