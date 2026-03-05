import { formatMoney, toNumber } from '../api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LineChart from '../components/LineChart';
import BarChart from '../components/BarChart';
import DonutChart from '../components/DonutChart';

const PERIODS = [
  { id: 'jour', label: 'Jour' },
  { id: 'semaine', label: 'Semaine' },
  { id: 'mois', label: 'Mois' },
  { id: 'annee', label: 'Annee' },
];

export default function DashboardPage({
  db,
  stats,
  dashboardData,
  recentCommandes,
  period,
  onPeriodChange,
  onNavigate,
  onOpenEntreprise,
}) {
  const entreprises = db.entreprises || [];
  const latestCommandes = (recentCommandes?.length ? recentCommandes : [...db.commandes].slice(-5).reverse()).slice(0, 5);
  const revenuesTotal = toNumber(dashboardData?.revenus_total ?? stats.revenues);
  const depensesTotal = toNumber(dashboardData?.depenses_total ?? stats.depenses);
  const beneficeNet = toNumber(dashboardData?.benefice_net ?? stats.benefice);
  const nbCommandes = Number(dashboardData?.nb_commandes ?? stats.nbCommandes);
  const nbLivrees = Number(dashboardData?.nb_livrees || 0) + Number(dashboardData?.nb_payees || 0);
  const commandesParEntreprise = (dashboardData?.commandes_par_entreprise || []).map((item) => ({
    label: item.entreprise__nom || item.nom || '-',
    value: Number(item.total || 0),
  }));
  const entreprisesStats = (dashboardData?.entreprises_stats || []).map((item) => {
    const ent = entreprises.find((e) => String(e.id) === String(item.id));
    return {
      id: item.id,
      nom: item.nom || ent?.nom || '-',
      adresse: ent?.adresse || '-',
      revenu: toNumber(item.revenus),
      benefice: toNumber(item.benefice),
      nbCommandes: Number(item.nb_commandes || 0),
    };
  });
  const entrepriseCards = entreprisesStats.length
    ? entreprisesStats
    : entreprises.map((ent) => ({
        id: ent.id,
        nom: ent.nom || '-',
        adresse: ent.adresse || '-',
        revenu: 0,
        benefice: 0,
        nbCommandes: 0,
      }));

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
        <StatCard color="green" icon="fa-sack-dollar" label="Revenus Totaux" value={formatMoney(revenuesTotal)} sub="Toutes transactions" />
        <StatCard color="red" icon="fa-money-bill-wave" label="Depenses Totales" value={formatMoney(depensesTotal)} sub="Couts + salaires" />
        <StatCard color="blue" icon="fa-box" label="Commandes" value={nbCommandes} sub={`${nbLivrees || stats.nbLivrees} livrees/payees`} />
        <StatCard color={beneficeNet >= 0 ? 'green' : 'red'} icon="fa-chart-line" label="Benefice Net" value={formatMoney(beneficeNet)} sub="Revenu - Depenses" />
      </div>

      <div className="cards-grid charts-grid">
        <div className="card">
          <div className="card-title">Evolution Revenus (temps reel)</div>
          <LineChart data={dashboardData?.revenus_par_jour || []} color="#22c55e" />
        </div>
        <div className="card">
          <div className="card-title">Evolution Depenses</div>
          <LineChart data={dashboardData?.depenses_par_jour || []} color="#ef4444" />
        </div>
        <div className="card">
          <div className="card-title">Repartition Revenus / Depenses</div>
          <DonutChart revenue={revenuesTotal} expense={depensesTotal} />
        </div>
      </div>

      <div className="card chart-card">
        <div className="card-title">Histogramme Commandes par Entreprise</div>
        <BarChart items={commandesParEntreprise} />
      </div>

      <div className="cards-grid">
        {entrepriseCards.map((ent) => {
          return (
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
              <div className="small-text">{ent.nbCommandes} commandes</div>
            </button>
          );
        })}
      </div>

      <div className="table-container">
        <div className="table-header">
          <div className="table-title">Dernieres Commandes</div>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('commandes')} type="button">
            Voir tout
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Client</th>
              <th>Entreprise</th>
              <th>Montant</th>
              <th>Statut</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {latestCommandes.map((commande) => {
              const ent = entreprises.find((e) => String(e.id) === String(commande.entrepriseId));
              return (
                <tr key={commande.id}>
                  <td><strong>{commande.clientNom}</strong></td>
                  <td>{commande.entrepriseNom || ent?.nom || '-'}</td>
                  <td className="money-green">{formatMoney(commande.prix)}</td>
                  <td><StatusBadge status={commande.statut} /></td>
                  <td>{commande.date}</td>
                </tr>
              );
            })}
            {!latestCommandes.length ? (
              <tr>
                <td colSpan={5} className="empty-cell">Aucune commande.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
