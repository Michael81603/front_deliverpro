import { formatMoney, toNumber } from '../api';
import StatCard from '../components/StatCard';
import LineChart from '../components/LineChart';
import StatusBadge from '../components/StatusBadge';

export default function LivreurDashboardPage({ dashboard, commandes = [], onNavigateCommandes }) {
  const totalCommandes = Number(dashboard?.total_commandes || commandes.length || 0);
  const enCours = Number(dashboard?.en_cours || 0);
  const enAttente = Number(dashboard?.en_attente || 0);
  const livrees = Number(dashboard?.livrees || 0) + Number(dashboard?.payees || 0);
  const totalPaiements = toNumber(dashboard?.total_paiements);
  const recent = [...commandes].slice(0, 6);

  return (
    <div>
      <div className="stats-grid stats-grid-3">
        <StatCard color="blue" icon="fa-box" label="Mes Commandes" value={totalCommandes} sub={`${enAttente} en attente`} />
        <StatCard color="purple" icon="fa-truck-fast" label="En Cours" value={enCours} sub={`${livrees} livrees/payees`} />
        <StatCard color="green" icon="fa-sack-dollar" label="Paiements encaisses" value={formatMoney(totalPaiements)} />
      </div>

      <div className="cards-grid cards-grid-2">
        <div className="card">
          <div className="card-title">Revenus (30 jours)</div>
          <LineChart data={dashboard?.revenus_par_jour || []} color="#22c55e" />
        </div>
        <div className="card">
          <div className="between-row">
            <div className="card-title">Dernieres commandes</div>
            <button className="btn btn-primary btn-sm" type="button" onClick={onNavigateCommandes}>Voir tout</button>
          </div>
          <div className="modal-list">
            {recent.map((commande) => (
              <div key={commande.id} className="between-row list-row">
                <div>
                  <strong>{commande.clientNom || '-'}</strong>
                  <div className="small-text">{commande.entrepriseNom || '-'}</div>
                </div>
                <StatusBadge status={commande.statut} />
              </div>
            ))}
            {!recent.length ? <div className="empty-cell">Aucune commande assignee.</div> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
