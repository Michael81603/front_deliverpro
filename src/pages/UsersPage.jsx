import { normalizeRole } from '../api';

export default function UsersPage({ users, currentUser, onDelete, onToggleActive }) {
  return (
    <div className="table-container">
      <div className="table-header">
        <div className="table-title">Gestion des Utilisateurs</div>
      </div>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Nom</th>
            <th>Email</th>
            <th>Role</th>
            <th>Telephone</th>
            <th>Statut</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const isCurrent = currentUser && String(currentUser.id) === String(user.id);
            const role = normalizeRole(user.role);
            return (
              <tr key={`${user.id}-${user.email}`}>
                <td>#{user.id ?? '-'}</td>
                <td>{user.nom || '-'}</td>
                <td>{user.email || '-'}</td>
                <td>
                  <span className={`badge ${role === 'admin' ? 'badge-delivered' : 'badge-progress'}`}>
                    {role === 'admin' ? 'Admin' : 'Livreur'}
                  </span>
                </td>
                <td>{user.telephone || '-'}</td>
                <td>
                  <span className={`badge ${user.actif !== false ? 'badge-delivered' : 'badge-pending'}`}>
                    {user.actif !== false ? 'Actif' : 'Inactif'}
                  </span>
                </td>
                <td>
                  {isCurrent ? (
                    <span className="small-text">Compte connecte</span>
                  ) : (
                    <div className="actions-row">
                      <button
                        className={`btn btn-sm ${user.actif !== false ? 'btn-secondary' : 'btn-success'}`}
                        type="button"
                        onClick={() => onToggleActive(user)}
                      >
                        {user.actif !== false ? 'Desactiver' : 'Activer'}
                      </button>
                      <button
                        className="btn btn-danger btn-sm btn-icon"
                        type="button"
                        onClick={() => onDelete(user)}
                        aria-label={`Supprimer l utilisateur ${user.nom || user.email || user.id}`}
                        title="Supprimer"
                      >
                        <i className="fa-solid fa-trash ui-fa" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
          {!users.length ? (
            <tr>
              <td colSpan={7} className="empty-cell">Aucun utilisateur disponible.</td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
