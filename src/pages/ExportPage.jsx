export default function ExportPage({ filters, entreprises, livreurs, onChange, onGenerate, onReset }) {
  return (
    <div className="card card-export">
      <div className="card-title">
        <i className="fa-solid fa-file-pdf ui-fa" /> Export PDF des Transactions
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="exportDeb">Date debut</label>
        <input
          id="exportDeb"
          className="form-input"
          type="date"
          value={filters.deb}
          onChange={(e) => onChange((prev) => ({ ...prev, deb: e.target.value }))}
          required
        />
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="exportFin">Date fin</label>
        <input
          id="exportFin"
          className="form-input"
          type="date"
          value={filters.fin}
          onChange={(e) => onChange((prev) => ({ ...prev, fin: e.target.value }))}
          required
        />
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="exportEnt">Filtrer par Entreprise</label>
        <select
          id="exportEnt"
          className="form-input"
          value={filters.entId}
          onChange={(e) => onChange((prev) => ({ ...prev, entId: e.target.value }))}
        >
          <option value="">Toutes les entreprises</option>
          {entreprises.map((ent) => (
            <option key={ent.id} value={String(ent.id)}>
              {ent.nom}
            </option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="exportLiv">Filtrer par Livreur</label>
        <select
          id="exportLiv"
          className="form-input"
          value={filters.livId}
          onChange={(e) => onChange((prev) => ({ ...prev, livId: e.target.value }))}
        >
          <option value="">Tous les livreurs</option>
          {livreurs.map((liv) => (
            <option key={liv.id} value={String(liv.id)}>
              {liv.nom}
            </option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="exportType">Type de contenu</label>
        <select
          id="exportType"
          className="form-input"
          value={filters.type}
          onChange={(e) => onChange((prev) => ({ ...prev, type: e.target.value }))}
        >
          <option value="commandes">Commandes</option>
          <option value="transactions">Transactions</option>
          <option value="complet">Rapport Complet</option>
        </select>
      </div>
      <div className="divider" />
      <button className="btn btn-primary full-btn" type="button" onClick={onGenerate}>
        <i className="fa-solid fa-download ui-fa" /> Generer le PDF
      </button>
      <button className="btn btn-danger full-btn" type="button" onClick={onReset}>
        <i className="fa-solid fa-trash ui-fa" /> Remise a zero (BDD)
      </button>
      <div className="small-text">
        Supprime commandes, transactions, objectifs, entreprises et utilisateurs non-admin.
      </div>
    </div>
  );
}
