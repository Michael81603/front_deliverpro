import { formatMoney, normalizeTransactionType, toNumber } from '../api';
import StatCard from '../components/StatCard';
import LineChart from '../components/LineChart';
import BarChart from '../components/BarChart';
import DonutChart from '../components/DonutChart';

const PERIODS = [
  { id: 'jour', label: 'Jour' },
  { id: 'semaine', label: 'Semaine' },
  { id: 'mois', label: 'Mois' },
  { id: 'annee', label: 'Annee' },
];

function mapRecentTransaction(item = {}) {
  return {
    id: item.id,
    type: normalizeTransactionType(item.type),
    categorie: item.categorie || 'autre',
    label: item.label || '-',
    entrepriseNom: item.entreprise_nom || item.entrepriseNom || '-',
    montant: toNumber(item.montant),
    date: item.date || '-',
  };
}

export default function DashboardPage({
  db,
  stats,
  dashboardData,
  period,
  onPeriodChange,
  onOpenEntreprise,
}) {
  const entreprises = db.entreprises || [];
  const revenuesTotal = toNumber(dashboardData?.revenus_total ?? stats.revenues);
  const depensesTotal = toNumber(dashboardData?.depenses_total ?? stats.depenses);
  const beneficeNet = toNumber(dashboardData?.benefice_net ?? stats.benefice);
  const nbTransactions = Number(dashboardData?.nb_transactions ?? stats.nbTransactions ?? 0);
  const marge = toNumber(dashboardData?.marge_nette_percent);
  const revenuMoyen = toNumber(dashboardData?.revenu_moyen);

  const transactionsParEntreprise = (dashboardData?.transactions_par_entreprise || []).map((item) => ({
    label: item.entreprise__nom || item.nom || '-',
    value: toNumber(item.revenus || 0) - toNumber(item.depenses || 0),
  }));

  const depensesParCategorie = (dashboardData?.depenses_par_categorie || []).map((item) => ({
    label: item.categorie || '-',
    value: toNumber(item.total),
  }));

  const entreprisesStats = (dashboardData?.entreprises_stats || []).map((item) => {
    const ent = entreprises.find((e) => String(e.id) === String(item.id));
    return {
      id: item.id,
      nom: item.nom || ent?.nom || '-',
      adresse: ent?.adresse || '-',
      revenu: toNumber(item.revenus),
      depenses: toNumber(item.depenses),
      benefice: toNumber(item.benefice),
      nbTransactions: Number(item.nb_transactions || 0),
    };
  });
  const entrepriseCards = entreprisesStats.length
    ? entreprisesStats
    : entreprises.map((ent) => ({
        id: ent.id,
        nom: ent.nom || '-',
        adresse: ent.adresse || '-',
        revenu: 0,
        depenses: 0,
        benefice: 0,
        nbTransactions: 0,
      }));

  const recentTransactions = (dashboardData?.transactions_recentes || [])
    .map(mapRecentTransaction)
    .slice(0, 8);

  return (
    <div>
      <div className="filter-bar">
        {PERIODS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`btn btn-secondary btn-sm ${period === item.id ? 'active-btn' : ''}`}
            onClick={() => onPeriodChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="stats-grid">
        <StatCard color="green" icon="fa-sack-dollar" label="Revenus" value={formatMoney(revenuesTotal)} sub="Encaissements" />
        <StatCard color="red" icon="fa-money-bill-wave" label="Depenses" value={formatMoney(depensesTotal)} sub="Charges" />
        <StatCard color={beneficeNet >= 0 ? 'green' : 'red'} icon="fa-chart-line" label="Benefice Net" value={formatMoney(beneficeNet)} sub={`${marge.toFixed(1)}% marge nette`} />
        <StatCard color="blue" icon="fa-receipt" label="Transactions" value={nbTransactions} sub={`Revenu moyen ${formatMoney(revenuMoyen)}`} />
      </div>

      <div className="cards-grid charts-grid dashboard-evolution-charts">
        <div className="card">
          <div className="card-title">Evolution Revenus</div>
          <LineChart data={dashboardData?.revenus_par_jour || []} color="#22c55e" />
        </div>
        <div className="card">
          <div className="card-title">Evolution Depenses</div>
          <LineChart data={dashboardData?.depenses_par_jour || []} color="#ef4444" />
        </div>
      </div>

      <div className="cards-grid charts-grid dashboard-aligned-charts">
        <div className="card">
          <div className="card-title">Repartition Revenus / Depenses</div>
          <DonutChart revenue={revenuesTotal} expense={depensesTotal} />
        </div>
        <div className="card chart-card">
          <div className="card-title">Resultat par Entreprise</div>
          <BarChart items={transactionsParEntreprise} />
        </div>
        <div className="card chart-card">
          <div className="card-title">Depenses par Categorie</div>
          <BarChart items={depensesParCategorie} />
        </div>
      </div>

      <div className="cards-grid">
        {entrepriseCards.map((ent) => (
          <button key={ent.id} type="button" className="card entreprise-summary-card" onClick={() => onOpenEntreprise(ent)}>
            <div className="card-title">{ent.nom}</div>
            <div className="small-text">{ent.adresse || '-'}</div>
            <div className="mini-grid">
              <div>
                <div className="small-text">Revenu</div>
                <div className="money-green">{formatMoney(ent.revenu)}</div>
              </div>
              <div>
                <div className="small-text">Benefice</div>
                <div className={ent.benefice >= 0 ? 'money-green' : 'money-red'}>{formatMoney(ent.benefice)}</div>
              </div>
            </div>
            <div className="small-text">{ent.nbTransactions} transactions</div>
          </button>
        ))}
      </div>

      <div className="table-container table-container-scroll dashboard-transactions-table">
        <div className="table-header">
          <div className="table-title">Dernieres Transactions</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Libelle</th>
              <th>Entreprise</th>
              <th>Categorie</th>
              <th>Montant</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {recentTransactions.map((txn) => {
              const isRevenue = txn.type === 'revenu';
              return (
                <tr key={txn.id}>
                  <td>
                    <span className={`badge ${isRevenue ? 'badge-delivered' : 'badge-pending'}`}>
                      {isRevenue ? 'Revenu' : 'Depense'}
                    </span>
                  </td>
                  <td><strong>{txn.label}</strong></td>
                  <td>{txn.entrepriseNom}</td>
                  <td>{txn.categorie}</td>
                  <td className={isRevenue ? 'money-green' : 'money-red'}>{formatMoney(txn.montant)}</td>
                  <td>{txn.date}</td>
                </tr>
              );
            })}
            {!recentTransactions.length ? (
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
