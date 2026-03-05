import { formatMoney } from '../api';

export default function ObjectifsPage({ stats, revObj, depObj, revPct, depPct, depAlert, onEditRevenue, onEditExpense }) {
  return (
    <div>
      {depAlert ? (
        <div className="alert alert-warning">
          <i className="fa-solid fa-triangle-exclamation ui-fa" />
          Alerte Budget : les depenses ({formatMoney(stats.depenses)}) ont depasse le budget ({formatMoney(depObj?.montant)}).
        </div>
      ) : null}
      <div className="cards-grid cards-grid-2">
        <div className="objective-card">
          <div className="between-row">
            <div>
              <div className="card-title">Objectif Revenu Mensuel</div>
              <div className="small-text">Cible : {revObj ? formatMoney(revObj.montant) : 'Non defini'}</div>
            </div>
            <button className="btn btn-secondary btn-sm" type="button" onClick={onEditRevenue}>
              Modifier
            </button>
          </div>
          <div className="objectif-value money-green">{formatMoney(stats.revenues)}</div>
          <div className="progress-bar">
            <div className="progress-fill progress-green" style={{ width: `${revPct}%` }} />
          </div>
          <div className="small-text">{revPct.toFixed(0)}% de l objectif atteint</div>
        </div>

        <div className="card">
          <div className="between-row">
            <div>
              <div className="card-title">Budget Depenses Max</div>
              <div className="small-text">Plafond : {depObj ? formatMoney(depObj.montant) : 'Non defini'}</div>
            </div>
            <button className="btn btn-secondary btn-sm" type="button" onClick={onEditExpense}>
              Modifier
            </button>
          </div>
          <div className={`objectif-value ${depAlert ? 'money-red' : 'money-yellow'}`}>{formatMoney(stats.depenses)}</div>
          <div className="progress-bar">
            <div className={`progress-fill ${depAlert ? 'progress-red' : 'progress-yellow'}`} style={{ width: `${depPct}%` }} />
          </div>
          <div className="small-text">{depPct.toFixed(0)}% du budget utilise</div>
        </div>
      </div>
    </div>
  );
}
