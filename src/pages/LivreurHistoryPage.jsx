import { formatMoney, normalizeTransactionType } from '../api';

export default function LivreurHistoryPage({ transactions }) {
  return (
    <div className="table-container">
      <div className="table-header">
        <div className="table-title">Historique des Revenus</div>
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
                <td>{txn.entrepriseNom || '-'}</td>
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
              <td colSpan={6} className="empty-cell">Aucun paiement enregistre.</td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
