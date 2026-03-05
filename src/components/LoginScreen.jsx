export default function LoginScreen({ loginForm, onChange, onSubmit }) {
  return (
    <div id="loginScreen">
      <div className="login-card">
        <div className="login-logo">
          <i className="fa-solid fa-truck-fast ui-fa" /> DeliverPro
        </div>
        <div className="login-sub">Systeme de Gestion Livraison & Finance</div>
        <div className="login-tabs">
          <div className="login-tab active">
            <i className="fa-solid fa-user ui-fa" /> Admin
          </div>
        </div>
        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="loginEmail">Email</label>
            <input
              id="loginEmail"
              className="form-input"
              type="email"
              value={loginForm.email}
              onChange={(e) => onChange((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="admin@deliverpro.com"
              autoComplete="email"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="loginPwd">Mot de passe</label>
            <input
              id="loginPwd"
              className="form-input"
              type="password"
              value={loginForm.password}
              onChange={(e) => onChange((prev) => ({ ...prev, password: e.target.value }))}
              placeholder="********"
              autoComplete="current-password"
              required
            />
          </div>
          <button className="btn-login" type="submit">Se connecter</button>
        </form>
        <div className="login-hint">
          Desktop: <span>connexion admin uniquement</span>
          <br />
          Livreur: <span>utiliser l application mobile</span>
        </div>
      </div>
    </div>
  );
}
