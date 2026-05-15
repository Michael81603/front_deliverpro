import { formatMoney, normalizeTransactionType, toNumber } from '../api';

const CATEGORY_LABELS = {
  vente: 'Vente',
  prestation: 'Prestation',
  salaire: 'Salaire',
  loyer: 'Loyer',
  fournitures: 'Fournitures',
  transport: 'Transport',
  utilitaires: 'Utilitaires',
  maintenance: 'Maintenance',
  marketing: 'Marketing',
  autre: 'Autre',
};

function formatDate(value) {
  if (!value) return '-';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

function getProgression(item) {
  const progression = item.progression || {};
  const total = toNumber(progression.total);
  const objectif = toNumber(progression.objectif || item.montant);
  const pourcentage = objectif > 0 ? toNumber(progression.pourcentage || (total / objectif) * 100) : 0;
  const depasse = Boolean(progression.depasse || (item.type === 'depense' && total > objectif));
  return {
    total,
    objectif,
    pourcentage,
    depasse,
    reste: toNumber(progression.reste || (objectif - total)),
    statut: progression.statut || '',
    periodeDebut: progression.periodeDebut || item.dateDebut,
    periodeFin: progression.periodeFin || item.dateFin,
  };
}

function ObjectiveItem({ item, onEdit, onDelete }) {
  const isBudget = normalizeTransactionType(item.type) === 'depense';
  const progression = getProgression(item);
  const progressWidth = Math.min(Math.max(progression.pourcentage, 0), 100);
  const isBad = isBudget && progression.depasse;
  const iconClass = isBudget ? 'fa-shield-halved' : 'fa-arrow-trend-up';
  const amountClass = isBudget ? (isBad ? 'money-red' : 'money-yellow') : 'money-green';
  const primaryLabel = isBudget ? 'Plafond budget' : 'Objectif cible';
  const actualLabel = isBudget ? 'Utilise' : 'Realise';
  const progressClass = isBudget ? (isBad ? 'progress-red' : 'progress-yellow') : 'progress-green';
  const panelClass = isBudget ? (isBad ? 'objective-panel-danger' : 'objective-panel-budget') : 'objective-panel-income';
  const iconTone = isBudget ? (isBad ? 'objective-icon-danger' : 'objective-icon-budget') : 'objective-icon-income';

  return (
    <div className={`objective-panel ${panelClass}`}>
      <div className="objective-panel-header">
        <div className="objective-title-row">
          <div className={`objective-icon ${iconTone}`}>
            <i className={`fa-solid ${iconClass} ui-fa`} />
          </div>
          <div>
            <div className="card-title">{item.label || (isBudget ? 'Budget depenses' : 'Objectif revenu')}</div>
            <div className="small-text">
              {formatDate(progression.periodeDebut)} - {formatDate(progression.periodeFin)}
            </div>
            {isBudget ? (
              <div className="objective-category">
                {item.categorie ? CATEGORY_LABELS[item.categorie] || item.categorie : 'Toutes categories'}
              </div>
            ) : (
              <div className="objective-category">
                {item.entrepriseNom || 'Toutes entreprises'}
              </div>
            )}
          </div>
        </div>
        <div className="actions-row">
          <button className="btn btn-secondary btn-sm" type="button" onClick={() => onEdit(item)}>
            Modifier
          </button>
          <button className="btn btn-danger btn-sm" type="button" onClick={() => onDelete(item)}>
            Supprimer
          </button>
        </div>
      </div>

      <div className="objective-primary-label">{primaryLabel}</div>
      <div className={`objective-main-value ${amountClass}`}>{formatMoney(progression.objectif)}</div>
      <div className="objective-meta-grid">
        <div>
          <span>{actualLabel}</span>
          <strong>{formatMoney(progression.total)}</strong>
        </div>
        <div>
          <span>{isBudget && isBad ? 'Depassement' : 'Reste'}</span>
          <strong>{formatMoney(Math.abs(progression.reste))}</strong>
        </div>
      </div>

      <div className="objective-progress-row">
        <div className="progress-bar objective-progress">
          <div className={`progress-fill ${progressClass}`} style={{ width: `${progressWidth}%` }} />
        </div>
        <div className="between-row">
          <div className="small-text">{progression.pourcentage.toFixed(0)}%</div>
          <div className="small-text">{isBudget ? 'budget utilise' : 'objectif atteint'}</div>
        </div>
      </div>
    </div>
  );
}

export default function ObjectifsPage({ objectifs, onAddRevenue, onAddExpense, onEdit, onDelete }) {
  const sorted = [...objectifs].sort((a, b) => String(b.dateFin || '').localeCompare(String(a.dateFin || '')));
  const revenus = sorted.filter((item) => normalizeTransactionType(item.type) === 'revenu');
  const budgets = sorted.filter((item) => normalizeTransactionType(item.type) === 'depense');
  const budgetAlerts = budgets.filter((item) => getProgression(item).depasse);

  return (
    <div className="objectives-page">
      {budgetAlerts.length ? (
        <div className="budget-alert-card">
          <div className="budget-alert-icon">
            <i className="fa-solid fa-triangle-exclamation ui-fa" />
          </div>
          <div className="budget-alert-body">
            <div className="budget-alert-title">{budgetAlerts.length} budget depasse</div>
            <div className="budget-alert-text">
              Verifie les budgets en rouge et ajuste la periode ou le plafond si besoin.
            </div>
          </div>
          <div className="budget-alert-amount">{budgetAlerts.length}</div>
        </div>
      ) : null}

      <div className="objectives-section-header">
        <div>
          <div className="section-title">Objectifs revenus</div>
          <div className="small-text">Plusieurs objectifs avec des dates precises.</div>
        </div>
        <button className="btn btn-success btn-sm" type="button" onClick={onAddRevenue}>
          <i className="fa-solid fa-plus ui-fa" /> Ajouter objectif
        </button>
      </div>

      <div className="objectives-grid">
        {revenus.map((item) => (
          <ObjectiveItem key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} />
        ))}
        {!revenus.length ? <div className="empty-state">Aucun objectif revenu.</div> : null}
      </div>

      <div className="objectives-section-header">
        <div>
          <div className="section-title">Budgets depenses</div>
          <div className="small-text">Chaque budget surveille ses depenses sur sa propre periode.</div>
        </div>
        <button className="btn btn-danger btn-sm" type="button" onClick={onAddExpense}>
          <i className="fa-solid fa-plus ui-fa" /> Ajouter budget
        </button>
      </div>

      <div className="objectives-grid">
        {budgets.map((item) => (
          <ObjectiveItem key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} />
        ))}
        {!budgets.length ? <div className="empty-state">Aucun budget depenses.</div> : null}
      </div>
    </div>
  );
}
