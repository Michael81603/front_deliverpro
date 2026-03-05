import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  API_BASE_URL,
  PAGE_TITLES,
  createEmptyDB,
  getStoredAuth,
  persistAuth,
  apiRequest,
  resolveCurrentUser,
  normalizeRole,
  normalizeStatus,
  normalizeTransactionType,
  normalizeEmail,
  isValidEmail,
  mapUser,
  mapCommande,
  mapTransaction,
  normalizeList,
  normalizeId,
  getDataKeysForPage,
  loadRemoteData,
  getStats,
  toNumber,
  buildCommandePayload,
  buildEntreprisePayload,
  buildUserPayload,
} from './api';
import LoginScreen from './components/LoginScreen';
import ToastList from './components/ToastList';
import LoadingOverlay from './components/LoadingOverlay';
import DashboardPage from './pages/DashboardPage';
import CommandesPage from './pages/CommandesPage';
import UsersPage from './pages/UsersPage';
import EntreprisesPage from './pages/EntreprisesPage';
import FinancesPage from './pages/FinancesPage';
import ObjectifsPage from './pages/ObjectifsPage';
import ExportPage from './pages/ExportPage';
import LivreurDashboardPage from './pages/LivreurDashboardPage';
import LivreurCommandesPage from './pages/LivreurCommandesPage';
import LivreurHistoryPage from './pages/LivreurHistoryPage';
import CommandeModal from './modals/CommandeModal';
import UserModal from './modals/UserModal';
import EntrepriseModal from './modals/EntrepriseModal';
import EntrepriseStatsModal from './modals/EntrepriseStatsModal';
import TransactionModal from './modals/TransactionModal';
import ObjectifModal from './modals/ObjectifModal';
import ResetDatabaseModal from './modals/ResetDatabaseModal';

const ADMIN_NAV_ITEMS = [
  { section: 'Principal' },
  { id: 'dashboard', label: 'Dashboard Global', icon: 'fa-chart-pie' },
  { id: 'commandes', label: 'Commandes', icon: 'fa-box' },
  { section: 'Gestion' },
  { id: 'users', label: 'Utilisateurs', icon: 'fa-users' },
  { id: 'entreprises', label: 'Entreprises', icon: 'fa-building' },
  { section: 'Finance' },
  { id: 'finances', label: 'Finances', icon: 'fa-sack-dollar' },
  { id: 'objectifs', label: 'Objectifs & Budget', icon: 'fa-bullseye' },
  { id: 'export', label: 'Export PDF', icon: 'fa-file-pdf' },
];

const LIVREUR_NAV_ITEMS = [
  { section: 'Livreur' },
  { id: 'livreur-dashboard', label: 'Mon Dashboard', icon: 'fa-chart-line' },
  { id: 'livreur-commandes', label: 'Mes Commandes', icon: 'fa-truck-fast' },
  { id: 'livreur-history', label: 'Historique Paiements', icon: 'fa-sack-dollar' },
];

function getInitialExportFilters() {
  const today = new Date().toISOString().split('T')[0];
  return { deb: `${today.slice(0, 7)}-01`, fin: today, entId: '', livId: '', type: 'commandes' };
}

function getStatusMessage(status, pageTitle) {
  if (status === 401) return `Session expiree pour ${pageTitle}. Reconnecte-toi.`;
  if (status === 403) return `Acces refuse pour ${pageTitle}.`;
  if (status >= 500) return `Erreur serveur (${status}) sur ${pageTitle}.`;
  if (status > 0) return `Erreur HTTP ${status} sur ${pageTitle}.`;
  return `Erreur reseau sur ${pageTitle}.`;
}

function getDefaultPageForRole(role) {
  return normalizeRole(role, 'admin') === 'admin' ? 'dashboard' : 'livreur-dashboard';
}

function isPageAllowedForRole(role, page) {
  const normalizedRole = normalizeRole(role, 'admin');
  if (normalizedRole === 'admin') {
    return ['dashboard', 'commandes', 'users', 'entreprises', 'finances', 'objectifs', 'export'].includes(page);
  }
  return ['livreur-dashboard', 'livreur-commandes', 'livreur-history'].includes(page);
}

function buildWsUrl(apiBase, accessToken) {
  const parsed = new URL(apiBase);
  const protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${parsed.host}/ws/updates/?token=${encodeURIComponent(accessToken)}`;
}

export default function App() {
  const [auth, setAuth] = useState(() => getStoredAuth());
  const [ready, setReady] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [db, setDb] = useState(createEmptyDB);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loadingCount, setLoadingCount] = useState(0);
  const [loadingLabel, setLoadingLabel] = useState('Chargement...');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [toasts, setToasts] = useState([]);
  const [pageError, setPageError] = useState(null);
  const [cmdFilter, setCmdFilter] = useState('');
  const [cmdSearch, setCmdSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [exportFilters, setExportFilters] = useState(getInitialExportFilters);
  const [dashboardPeriod, setDashboardPeriod] = useState('mois');
  const [adminDashboard, setAdminDashboard] = useState(null);
  const [dashboardRecentCommandes, setDashboardRecentCommandes] = useState([]);
  const [livreurDashboard, setLivreurDashboard] = useState(null);
  const [livreurHistory, setLivreurHistory] = useState([]);
  const [entrepriseDashboard, setEntrepriseDashboard] = useState(null);

  const setAuthState = useCallback((nextAuth) => {
    persistAuth(nextAuth);
    setAuth(nextAuth);
  }, []);

  const request = useCallback(
    (path, options = {}) => apiRequest(path, { ...options, authState: auth, setAuth: setAuthState }),
    [auth, setAuthState]
  );

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((item) => item.id !== id)), 3500);
  }, []);

  const startLoading = useCallback((label = 'Chargement...') => {
    setLoadingLabel(label);
    setLoadingCount((count) => count + 1);
  }, []);

  const stopLoading = useCallback(() => {
    setLoadingCount((count) => (count > 0 ? count - 1 : 0));
  }, []);

  const forceStopLoading = useCallback(() => {
    setLoadingCount(0);
  }, []);

  const clearSession = useCallback(() => {
    setAuthState({ access: '', refresh: '' });
    setCurrentUser(null);
    setDb(createEmptyDB());
    setCurrentPage('dashboard');
    setCmdFilter('');
    setCmdSearch('');
    setPageError(null);
    setModal(null);
    setAdminDashboard(null);
    setDashboardRecentCommandes([]);
    setLivreurDashboard(null);
    setLivreurHistory([]);
    setEntrepriseDashboard(null);
  }, [setAuthState]);

  const logout = useCallback(async ({ remote = true } = {}) => {
    if (remote && auth.access) {
      try {
        await request('/api/auth/logout/', { method: 'POST', body: auth.refresh ? { refresh: auth.refresh } : {}, retry: false });
      } catch {
        // ignore logout errors
      }
    }
    clearSession();
  }, [auth.access, auth.refresh, clearSession, request]);

  const handleApiError = useCallback(async (error, page = currentPage) => {
    const status = Number(error?.status || 0);
    const pageTitle = PAGE_TITLES[page] || page || 'Page';
    const msg = getStatusMessage(status, pageTitle);
    forceStopLoading();
    if (status === 401) {
      showToast(msg, 'error');
      await logout({ remote: false });
      return;
    }
    setPageError({ page, status, message: msg, details: error?.message || 'Aucune information supplementaire.' });
    showToast(`${msg}${error?.message ? ` ${error.message}` : ''}`, 'error');
  }, [currentPage, forceStopLoading, logout, showToast]);

  const loadPageData = useCallback(async (page) => {
    const keys = getDataKeysForPage(page);
    if (!keys.length) return;
    const datasets = await loadRemoteData(keys, request);
    setDb((prev) => {
      const merged = { ...prev, ...datasets };
      if (currentUser && Array.isArray(merged.users) && !merged.users.some((u) => String(u.id) === String(currentUser.id))) {
        merged.users = [...merged.users, currentUser];
      }
      return merged;
    });
  }, [currentUser, request]);

  const loadAdminDashboard = useCallback(async (period = dashboardPeriod) => {
    const payload = await request(`/api/dashboard/?periode=${encodeURIComponent(period)}`);
    setAdminDashboard(payload || null);
  }, [dashboardPeriod, request]);

  const loadDashboardPreview = useCallback(async () => {
    const payload = await request('/api/commandes/?ordering=-date,-created_at&page_size=5&limit=5');
    const preview = normalizeList(payload)
      .map(mapCommande)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      .slice(0, 5);
    setDashboardRecentCommandes(preview);
  }, [request]);

  const loadLivreurDashboard = useCallback(async () => {
    const payload = await request('/api/dashboard/livreur/');
    setLivreurDashboard(payload || null);
  }, [request]);

  const loadLivreurHistory = useCallback(async () => {
    const payload = await request('/api/transactions/my-history/');
    setLivreurHistory(normalizeList(payload).map(mapTransaction));
  }, [request]);

  const refreshCurrentPage = useCallback(async ({ withLoading = true } = {}) => {
    if (!currentUser) return;
    const role = normalizeRole(currentUser.role, 'admin');
    const page = currentPage;
    if (withLoading) startLoading(`Chargement ${PAGE_TITLES[page] || page}...`);
    setPageError(null);
    try {
      if (role === 'admin') {
        if (page === 'dashboard') {
          await loadAdminDashboard(dashboardPeriod);
          loadDashboardPreview().catch(() => {});
        } else {
          await loadPageData(page);
        }
      } else {
        if (page === 'livreur-history') await loadLivreurHistory();
        else await loadPageData(page);
        if (page === 'livreur-dashboard') await loadLivreurDashboard();
      }
    } catch (error) {
      await handleApiError(error, page);
    } finally {
      if (withLoading) stopLoading();
    }
  }, [
    currentPage,
    currentUser,
    dashboardPeriod,
    handleApiError,
    loadAdminDashboard,
    loadDashboardPreview,
    loadLivreurDashboard,
    loadLivreurHistory,
    loadPageData,
    startLoading,
    stopLoading,
  ]);

  const runWithLoading = useCallback(async (label, fn) => {
    startLoading(label);
    try {
      return await fn();
    } finally {
      stopLoading();
    }
  }, [startLoading, stopLoading]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      if (!auth.access && !auth.refresh) {
        setReady(true);
        return;
      }
      startLoading('Verification de session...');
      try {
        const initialRequest = (path, options = {}) => apiRequest(path, { ...options, authState: auth, setAuth: setAuthState });
        const user = await resolveCurrentUser(initialRequest, auth, null, '');
        user.role = normalizeRole(user.role, 'admin');
        if (!active) return;
        setCurrentUser(user);
        setCurrentPage(getDefaultPageForRole(user.role));
      } catch (error) {
        if (!active) return;
        setAuthState({ access: '', refresh: '' });
        showToast(error?.message || 'Session invalide', 'error');
      } finally {
        if (active) {
          setReady(true);
          stopLoading();
        }
      }
    }
    bootstrap();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const role = normalizeRole(currentUser.role, 'admin');
    if (!isPageAllowedForRole(role, currentPage)) {
      setCurrentPage(getDefaultPageForRole(role));
    }
  }, [currentPage, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    refreshCurrentPage({ withLoading: true });
  }, [currentUser, currentPage, dashboardPeriod, refreshCurrentPage]);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [currentPage]);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setIsSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSidebarOpen]);

  useEffect(() => {
    if (loadingCount <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setLoadingCount(0);
    }, 25000);
    return () => window.clearTimeout(timer);
  }, [loadingCount]);

  useEffect(() => {
    if (modal?.type !== 'entreprise-stats' || !modal.entreprise?.id || normalizeRole(currentUser?.role, 'admin') !== 'admin') {
      setEntrepriseDashboard(null);
      return;
    }
    let active = true;
    request(`/api/entreprises/${modal.entreprise.id}/dashboard/?periode=${encodeURIComponent(dashboardPeriod)}`)
      .then((payload) => {
        if (active) setEntrepriseDashboard(payload || null);
      })
      .catch(() => {
        if (active) setEntrepriseDashboard(null);
      });
    return () => { active = false; };
  }, [currentUser?.role, dashboardPeriod, modal?.entreprise?.id, modal?.type, request]);

  useEffect(() => {
    if (!currentUser || !auth.access || typeof WebSocket === 'undefined') return undefined;
    let socket = null;
    let reconnectTimer = null;
    let refreshTimer = null;
    let closedManually = false;
    const role = normalizeRole(currentUser.role, 'admin');

    const softRefresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (role === 'admin') {
          if (currentPage === 'dashboard') {
            loadAdminDashboard(dashboardPeriod).catch(() => {});
            loadDashboardPreview().catch(() => {});
          } else {
            loadPageData(currentPage).catch(() => {});
          }
          if (modal?.type === 'entreprise-stats' && modal?.entreprise?.id) {
            request(`/api/entreprises/${modal.entreprise.id}/dashboard/?periode=${encodeURIComponent(dashboardPeriod)}`)
              .then((payload) => setEntrepriseDashboard(payload || null))
              .catch(() => {});
          }
        } else {
          if (currentPage === 'livreur-history') loadLivreurHistory().catch(() => {});
          else loadPageData('livreur-commandes').catch(() => {});
          if (currentPage === 'livreur-dashboard') loadLivreurDashboard().catch(() => {});
        }
      }, 350);
    };

    const connect = () => {
      socket = new WebSocket(buildWsUrl(API_BASE_URL, auth.access));
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data || '{}');
          if (payload?.event && payload.event !== 'ws.connected') softRefresh();
        } catch {
          // ignore malformed websocket payload
        }
      };
      socket.onerror = () => {
        try { socket?.close(); } catch { /* noop */ }
      };
      socket.onclose = () => {
        if (closedManually) return;
        reconnectTimer = window.setTimeout(connect, 3000);
      };
    };

    connect();
    return () => {
      closedManually = true;
      window.clearTimeout(reconnectTimer);
      window.clearTimeout(refreshTimer);
      try { socket?.close(); } catch { /* noop */ }
    };
  }, [
    auth.access,
    currentPage,
    currentUser,
    dashboardPeriod,
    loadAdminDashboard,
    loadDashboardPreview,
    loadLivreurDashboard,
    loadLivreurHistory,
    loadPageData,
    modal?.entreprise?.id,
    modal?.type,
    request,
  ]);

  const stats = useMemo(() => getStats(db), [db]);
  const isAdmin = normalizeRole(currentUser?.role, 'admin') === 'admin';
  const navItems = isAdmin ? ADMIN_NAV_ITEMS : LIVREUR_NAV_ITEMS;

  const usersSorted = useMemo(() => {
    const users = [...db.users];
    users.sort((a, b) => {
      const aRank = normalizeRole(a.role) === 'admin' ? 0 : 1;
      const bRank = normalizeRole(b.role) === 'admin' ? 0 : 1;
      if (aRank !== bRank) return aRank - bRank;
      return (a.nom || a.email || '').localeCompare((b.nom || b.email || ''), 'fr', { sensitivity: 'base' });
    });
    return users;
  }, [db.users]);

  const livreursEnregistres = useMemo(
    () => usersSorted.filter((u) => normalizeRole(u.role, 'livreur') === 'livreur' && normalizeId(u.id) != null),
    [usersSorted]
  );

  const livreursActifs = useMemo(
    () => livreursEnregistres.filter((u) => u.actif !== false),
    [livreursEnregistres]
  );

  const livreursPourCommande = useMemo(
    () => (livreursActifs.length ? livreursActifs : livreursEnregistres),
    [livreursActifs, livreursEnregistres]
  );

  const commandesFiltered = useMemo(() => {
    let list = [...db.commandes];
    if (cmdFilter) list = list.filter((c) => normalizeStatus(c.statut) === normalizeStatus(cmdFilter));
    if (cmdSearch.trim()) {
      const q = cmdSearch.trim().toLowerCase();
      list = list.filter((item) =>
        [item.id, item.clientNom, item.telephone, item.adresse, item.statut, item.date, item.entrepriseNom, item.livreurNom]
          .join(' ')
          .toLowerCase()
          .includes(q));
    }
    return list;
  }, [cmdFilter, cmdSearch, db.commandes]);

  const transactionsSorted = useMemo(() => [...db.transactions].sort((a, b) => String(b.date).localeCompare(String(a.date))), [db.transactions]);
  const revObj = useMemo(() => db.objectifs.find((o) => normalizeTransactionType(o.type, 'revenu') === 'revenu'), [db.objectifs]);
  const depObj = useMemo(() => db.objectifs.find((o) => normalizeTransactionType(o.type, 'depense') === 'depense'), [db.objectifs]);
  const revPct = useMemo(() => (!revObj || toNumber(revObj.montant) <= 0 ? 0 : Math.min(100, (stats.revenues / toNumber(revObj.montant)) * 100)), [revObj, stats.revenues]);
  const depPct = useMemo(() => (!depObj || toNumber(depObj.montant) <= 0 ? 0 : Math.min(100, (stats.depenses / toNumber(depObj.montant)) * 100)), [depObj, stats.depenses]);
  const depAlert = !!depObj && stats.depenses > toNumber(depObj.montant);

  const handleLoginSubmit = useCallback(async (event) => {
    event.preventDefault();
    const email = loginForm.email.trim();
    const password = loginForm.password;
    if (!email || !password) {
      showToast('Email et mot de passe requis', 'error');
      return;
    }
    await runWithLoading('Connexion en cours...', async () => {
      try {
        const payload = await apiRequest('/api/auth/login/', {
          method: 'POST',
          body: { email, password },
          auth: false,
          retry: false,
          authState: auth,
          setAuth: setAuthState,
        });
        const nextAuth = {
          access: payload?.access || payload?.token || payload?.access_token || '',
          refresh: payload?.refresh || payload?.refresh_token || '',
        };
        if (!nextAuth.access) throw new Error('Token d acces manquant dans la reponse login');
        setAuthState(nextAuth);
        const loginRequest = (path, options = {}) => apiRequest(path, { ...options, authState: nextAuth, setAuth: setAuthState });
        const user = await resolveCurrentUser(loginRequest, nextAuth, payload, email);
        user.role = normalizeRole(user.role, 'admin');
        setCurrentUser(user);
        setCurrentPage(getDefaultPageForRole(user.role));
        setLoginForm({ email, password: '' });
        showToast(`Bienvenue, ${user.nom || 'utilisateur'} !`, 'success');
      } catch (error) {
        setAuthState({ access: '', refresh: '' });
        setCurrentUser(null);
        showToast(error?.message || 'Connexion impossible', 'error');
      }
    });
  }, [auth, loginForm.email, loginForm.password, runWithLoading, setAuthState, showToast]);

  const saveCommande = useCallback(async ({ id, data }) => {
    const payload = {
      ...data,
      entrepriseId: normalizeId(data.entrepriseId),
      livreurId: normalizeId(data.livreurId),
      clientNom: (data.clientNom || '').trim(),
      adresse: (data.adresse || '').trim(),
      telephone: (data.telephone || '').trim(),
      prix: toNumber(data.prix),
      coutLivraison: toNumber(data.coutLivraison),
      depense: toNumber(data.depense),
      statut: normalizeStatus(data.statut),
      date: data.date,
    };
    if (!payload.entrepriseId) return showToast('Selectionne une entreprise', 'error');
    if (!payload.clientNom || payload.prix <= 0) return showToast('Veuillez remplir les champs requis', 'error');
    if (!payload.livreurId) return showToast('Selectionne exactement 1 livreur pour la commande', 'error');
    if (!payload.date) return showToast('Date de commande requise', 'error');
    if (payload.coutLivraison < 0 || payload.depense < 0) return showToast('Les montants ne peuvent pas etre negatifs', 'error');

    const existingCommande = id ? db.commandes.find((item) => String(item.id) === String(id)) : null;
    const previousStatus = normalizeStatus(existingCommande?.statut);
    const nextStatus = normalizeStatus(payload.statut);
    const statusDelivered = normalizeStatus('livree');
    const statusPaid = normalizeStatus('payee');
    if (nextStatus === statusPaid && ![statusDelivered, statusPaid].includes(previousStatus)) {
      return showToast('Une commande doit etre livree avant de passer au statut payee', 'error');
    }

    await runWithLoading(id ? 'Mise a jour commande...' : 'Creation commande...', async () => {
      try {
        if (id) await request(`/api/commandes/${id}/`, { method: 'PATCH', body: buildCommandePayload(payload) });
        else await request('/api/commandes/', { method: 'POST', body: buildCommandePayload(payload) });
        setModal(null);
        showToast(id ? 'Commande modifiee avec succes' : 'Commande creee avec succes', 'success');
        await loadPageData('commandes');
        setCurrentPage('commandes');
      } catch (error) {
        await handleApiError(error, 'commandes');
      }
    });
  }, [db.commandes, handleApiError, loadPageData, request, runWithLoading, showToast]);

  const saveUser = useCallback(async (data) => {
    const payload = { ...data, email: normalizeEmail(data.email), role: normalizeRole(data.role || 'livreur') };
    if (!payload.nom || !payload.email || !payload.password) return showToast('Nom, email et mot de passe requis', 'error');
    if (!isValidEmail(payload.email)) return showToast('Email invalide. Exemple: nom@domaine.com', 'error');
    await runWithLoading('Creation utilisateur...', async () => {
      try {
        await request('/api/users/', { method: 'POST', body: buildUserPayload(payload) });
        setModal(null);
        showToast('Utilisateur cree', 'success');
        await loadPageData('users');
        setCurrentPage('users');
      } catch (error) {
        await handleApiError(error, 'users');
      }
    });
  }, [handleApiError, loadPageData, request, runWithLoading, showToast]);

  const saveEntreprise = useCallback(async ({ id, data }) => {
    const payload = buildEntreprisePayload(data);
    if (!payload.nom) return showToast('Nom requis', 'error');
    await runWithLoading(id ? 'Mise a jour entreprise...' : 'Creation entreprise...', async () => {
      try {
        const saved = id
          ? await request(`/api/entreprises/${id}/`, { method: 'PATCH', body: payload })
          : await request('/api/entreprises/', { method: 'POST', body: payload });

        const mappedEntreprise = mapEntreprise(saved || { id, ...payload });
        if (mappedEntreprise.id != null) {
          setDb((prev) => {
            const entreprises = Array.isArray(prev.entreprises) ? prev.entreprises : [];
            const idx = entreprises.findIndex((ent) => String(ent.id) === String(mappedEntreprise.id));
            if (idx >= 0) {
              const next = [...entreprises];
              next[idx] = { ...next[idx], ...mappedEntreprise };
              return { ...prev, entreprises: next };
            }
            return { ...prev, entreprises: [mappedEntreprise, ...entreprises] };
          });
        }

        setModal(null);
        showToast(id ? 'Entreprise modifiee' : 'Entreprise creee', 'success');
        setCurrentPage('entreprises');

        loadRemoteData(['entreprises'], request)
          .then((datasets) => {
            if (datasets?.entreprises) {
              setDb((prev) => ({ ...prev, entreprises: datasets.entreprises }));
            }
          })
          .catch(() => {
            // Do not surface a false blocking error when save already succeeded.
          });
      } catch (error) {
        if (Number(error?.status || 0) >= 500) {
          try {
            const datasets = await loadRemoteData(['entreprises'], request);
            const entreprises = datasets?.entreprises || [];
            const normalizedNom = String(payload.nom || '').trim().toLowerCase();
            const normalizedAdresse = String(payload.adresse || '').trim().toLowerCase();
            const normalizedTel = String(payload.telephone || '').trim().toLowerCase();

            const recovered = id
              ? entreprises.find((ent) => String(ent.id) === String(id))
              : entreprises.find((ent) => {
                  const nom = String(ent.nom || '').trim().toLowerCase();
                  const adresse = String(ent.adresse || '').trim().toLowerCase();
                  const telephone = String(ent.telephone || '').trim().toLowerCase();
                  return nom === normalizedNom && adresse === normalizedAdresse && telephone === normalizedTel;
                });

            if (recovered) {
              setDb((prev) => ({ ...prev, entreprises }));
              setModal(null);
              showToast(id ? 'Entreprise modifiee (confirmee)' : 'Entreprise creee (confirmee)', 'success');
              setCurrentPage('entreprises');
              return;
            }
          } catch {
            // keep default error handling below
          }
        }
        await handleApiError(error, 'entreprises');
      }
    });
  }, [handleApiError, request, runWithLoading, showToast]);

  const saveTransaction = useCallback(async (data) => {
    const payload = {
      type: normalizeTransactionType(data.type, 'depense'),
      montant: toNumber(data.montant),
      label: (data.label || '').trim(),
      entreprise: normalizeId(data.entrepriseId),
      date: data.date,
    };
    if (!payload.label || payload.montant <= 0) return showToast('Champs requis', 'error');
    await runWithLoading(payload.type === 'revenu' ? 'Ajout revenu...' : 'Ajout depense...', async () => {
      try {
        await request('/api/transactions/', { method: 'POST', body: payload });
        setModal(null);
        showToast(payload.type === 'revenu' ? 'Revenu enregistre' : 'Depense enregistree', 'success');
        await loadPageData('finances');
        setCurrentPage('finances');
      } catch (error) {
        await handleApiError(error, 'finances');
      }
    });
  }, [handleApiError, loadPageData, request, runWithLoading, showToast]);

  const saveObjectif = useCallback(async ({ id, type, montant }) => {
    const amount = toNumber(montant);
    if (amount <= 0) return showToast('Montant invalide', 'error');
    await runWithLoading('Mise a jour objectif...', async () => {
      try {
        if (id) await request(`/api/objectifs/${id}/`, { method: 'PATCH', body: { montant: amount } });
        else await request('/api/objectifs/', { method: 'POST', body: { montant: amount, type: normalizeTransactionType(type, 'revenu'), periode: 'mensuel', label: `Objectif ${type}` } });
        setModal(null);
        showToast('Objectif mis a jour', 'success');
        await loadPageData('objectifs');
        setCurrentPage('objectifs');
      } catch (error) {
        await handleApiError(error, 'objectifs');
      }
    });
  }, [handleApiError, loadPageData, request, runWithLoading, showToast]);

  const deleteCommande = useCallback(async (id) => {
    if (!window.confirm('Supprimer cette commande ?')) return;
    await runWithLoading('Suppression commande...', async () => {
      try {
        await request(`/api/commandes/${id}/`, { method: 'DELETE' });
        showToast('Commande supprimee', 'success');
        await loadPageData('commandes');
      } catch (error) {
        await handleApiError(error, 'commandes');
      }
    });
  }, [handleApiError, loadPageData, request, runWithLoading, showToast]);

  const deleteUser = useCallback(async (user) => {
    if (!user?.id) return;
    if (currentUser && String(currentUser.id) === String(user.id)) return showToast('Impossible de supprimer le compte connecte', 'error');
    if (!window.confirm(`Supprimer l'utilisateur ${user.nom || user.email || `#${user.id}`} ?`)) return;
    await runWithLoading('Suppression utilisateur...', async () => {
      try {
        await request(`/api/users/${user.id}/`, { method: 'DELETE' });
        showToast('Utilisateur supprime', 'success');
        await loadPageData('users');
      } catch (error) {
        await handleApiError(error, 'users');
      }
    });
  }, [currentUser, handleApiError, loadPageData, request, runWithLoading, showToast]);

  const toggleUserActive = useCallback(async (user) => {
    if (!user?.id) return;
    if (!window.confirm(`${user.actif !== false ? 'Desactiver' : 'Activer'} ${user.nom || user.email || `#${user.id}`} ?`)) return;
    await runWithLoading('Mise a jour statut utilisateur...', async () => {
      try {
        const payload = await request(`/api/users/${user.id}/toggle_actif/`, { method: 'POST' });
        const actif = payload?.actif !== false;
        showToast(`Utilisateur ${actif ? 'active' : 'desactive'}`, 'success');
        await loadPageData('users');
      } catch (error) {
        await handleApiError(error, 'users');
      }
    });
  }, [handleApiError, loadPageData, request, runWithLoading, showToast]);

  const deleteEntreprise = useCallback(async (id) => {
    if (!window.confirm('Supprimer cette entreprise ?')) return;
    await runWithLoading('Suppression entreprise...', async () => {
      try {
        await request(`/api/entreprises/${id}/`, { method: 'DELETE' });
        showToast('Entreprise supprimee', 'success');
        await loadPageData('entreprises');
      } catch (error) {
        await handleApiError(error, 'entreprises');
      }
    });
  }, [handleApiError, loadPageData, request, runWithLoading, showToast]);

  const generatePdf = useCallback(async () => {
    const dateDebut = exportFilters.deb;
    const dateFin = exportFilters.fin;
    if (!dateDebut || !dateFin) {
      showToast('Selectionne une date debut et une date fin', 'error');
      return;
    }
    if (dateDebut > dateFin) {
      showToast('La date debut doit etre inferieure ou egale a la date fin', 'error');
      return;
    }

    await runWithLoading('Generation du PDF...', async () => {
      try {
        const blob = await request('/api/export/pdf/', {
          method: 'POST',
          responseType: 'blob',
          body: {
            date_debut: dateDebut,
            date_fin: dateFin,
            entreprise_id: normalizeId(exportFilters.entId),
            livreur_id: normalizeId(exportFilters.livId),
            type: exportFilters.type || 'commandes',
            signature_nom: currentUser?.nom || '',
          },
        });

        const downloadName = `DeliverPro_${exportFilters.type || 'commandes'}_${dateDebut}_${dateFin}.pdf`;
        const blobUrl = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = blobUrl;
        anchor.download = downloadName;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.URL.revokeObjectURL(blobUrl);
        showToast('PDF genere avec succes', 'success');
      } catch (error) {
        await handleApiError(error, 'export');
      }
    });
  }, [
    currentUser?.nom,
    exportFilters.deb,
    exportFilters.entId,
    exportFilters.fin,
    exportFilters.livId,
    exportFilters.type,
    handleApiError,
    request,
    runWithLoading,
    showToast,
  ]);

  const confirmResetDatabase = useCallback(async () => {
    const deleteMany = async (items, buildPath) => {
      let deleted = 0;
      let failed = 0;
      for (const item of items || []) {
        const id = normalizeId(item?.id);
        if (id == null) continue;
        try {
          await request(buildPath(id), { method: 'DELETE' });
          deleted += 1;
        } catch {
          failed += 1;
        }
      }
      return { deleted, failed };
    };

    await runWithLoading('Remise a zero en cours...', async () => {
      try {
        const datasets = await loadRemoteData(
          ['commandes', 'transactions', 'objectifs', 'entreprises', 'users'],
          request
        );

        const results = [];
        results.push(await deleteMany(datasets.commandes, (id) => `/api/commandes/${id}/`));
        results.push(await deleteMany(datasets.transactions, (id) => `/api/transactions/${id}/`));
        results.push(await deleteMany(datasets.objectifs, (id) => `/api/objectifs/${id}/`));
        results.push(await deleteMany(datasets.entreprises, (id) => `/api/entreprises/${id}/`));

        const usersToDelete = (datasets.users || []).filter(
          (user) =>
            normalizeRole(user.role, 'livreur') !== 'admin' &&
            String(user.id) !== String(currentUser?.id)
        );
        results.push(await deleteMany(usersToDelete, (id) => `/api/users/${id}/`));

        const summary = results.reduce(
          (acc, item) => ({ deleted: acc.deleted + item.deleted, failed: acc.failed + item.failed }),
          { deleted: 0, failed: 0 }
        );

        setModal(null);
        if (summary.failed > 0) {
          showToast(
            `Remise partielle: ${summary.deleted} elements supprimes, ${summary.failed} erreurs.`,
            'error'
          );
        } else {
          showToast(`Remise a zero terminee (${summary.deleted} elements supprimes).`, 'success');
        }

        setDb(createEmptyDB());
        setDashboardRecentCommandes([]);
        setCurrentPage('dashboard');
        await loadPageData('export');
        await loadAdminDashboard(dashboardPeriod);
      } catch (error) {
        await handleApiError(error, 'export');
      }
    });
  }, [
    currentUser?.id,
    dashboardPeriod,
    handleApiError,
    loadAdminDashboard,
    loadPageData,
    request,
    runWithLoading,
    showToast,
  ]);

  const runLivreurAction = useCallback(
    async ({ commande, action, loadingLabel, successMessage }) => {
      if (!commande?.id) return;
      await runWithLoading(loadingLabel, async () => {
        try {
          await request(`/api/commandes/${commande.id}/${action}/`, { method: 'POST' });
          showToast(successMessage, 'success');
          await loadPageData('livreur-commandes');
          await loadLivreurDashboard();
          if (action === 'payer' || currentPage === 'livreur-history') {
            await loadLivreurHistory();
          }
        } catch (error) {
          await handleApiError(error, 'livreur-commandes');
        }
      });
    },
    [
      currentPage,
      handleApiError,
      loadLivreurDashboard,
      loadLivreurHistory,
      loadPageData,
      request,
      runWithLoading,
      showToast,
    ]
  );

  const startCommande = useCallback(
    async (commande) =>
      runLivreurAction({
        commande,
        action: 'demarrer',
        loadingLabel: 'Demarrage de la livraison...',
        successMessage: 'Commande demarree',
      }),
    [runLivreurAction]
  );

  const deliverCommande = useCallback(
    async (commande) =>
      runLivreurAction({
        commande,
        action: 'livrer',
        loadingLabel: 'Validation de la livraison...',
        successMessage: 'Commande marquee comme livree',
      }),
    [runLivreurAction]
  );

  const payCommande = useCallback(
    async (commande) => {
      if (!commande?.id) return;
      if (!window.confirm(`Confirmer le paiement de la commande #${commande.id} ?`)) return;
      await runLivreurAction({
        commande,
        action: 'payer',
        loadingLabel: 'Enregistrement du paiement...',
        successMessage: 'Paiement enregistre et revenu ajoute',
      });
    },
    [runLivreurAction]
  );

  const livreurs = useMemo(() => [...livreursEnregistres], [livreursEnregistres]);

  const livreurCommandesFiltered = useMemo(() => {
    let list = [...db.commandes];
    if (cmdFilter) list = list.filter((c) => normalizeStatus(c.statut) === normalizeStatus(cmdFilter));
    if (cmdSearch.trim()) {
      const q = cmdSearch.trim().toLowerCase();
      list = list.filter((item) =>
        [item.id, item.clientNom, item.telephone, item.adresse, item.statut, item.date, item.entrepriseNom]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }
    list.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return list;
  }, [cmdFilter, cmdSearch, db.commandes]);

  const objectiveModalRevenue = useCallback(() => {
    setModal({ type: 'objectif', objectifType: 'revenu', objectif: revObj || null });
  }, [revObj]);

  const objectiveModalExpense = useCallback(() => {
    setModal({ type: 'objectif', objectifType: 'depense', objectif: depObj || null });
  }, [depObj]);

  const renderPage = () => {
    if (isAdmin) {
      if (currentPage === 'dashboard') {
        return (
          <DashboardPage
            db={db}
            stats={stats}
            dashboardData={adminDashboard}
            recentCommandes={dashboardRecentCommandes}
            period={dashboardPeriod}
            onPeriodChange={setDashboardPeriod}
            onNavigate={setCurrentPage}
            onOpenEntreprise={(entreprise) => setModal({ type: 'entreprise-stats', entreprise })}
          />
        );
      }
      if (currentPage === 'commandes') {
        return (
          <CommandesPage
            commandes={commandesFiltered}
            entreprises={db.entreprises}
            users={db.users}
            filter={cmdFilter}
            search={cmdSearch}
            onFilter={setCmdFilter}
            onSearch={setCmdSearch}
            onEdit={(commande) => setModal({ type: 'commande', commande })}
            onDelete={deleteCommande}
          />
        );
      }
      if (currentPage === 'users') {
        return (
          <UsersPage
            users={usersSorted}
            currentUser={currentUser}
            onDelete={deleteUser}
            onToggleActive={toggleUserActive}
          />
        );
      }
      if (currentPage === 'entreprises') {
        return (
          <EntreprisesPage
            entreprises={db.entreprises}
            db={db}
            onOpenStats={(entreprise) => setModal({ type: 'entreprise-stats', entreprise })}
            onEdit={(entreprise) => setModal({ type: 'entreprise', entreprise })}
            onDelete={deleteEntreprise}
          />
        );
      }
      if (currentPage === 'finances') {
        return <FinancesPage stats={stats} transactions={transactionsSorted} entreprises={db.entreprises} />;
      }
      if (currentPage === 'objectifs') {
        return (
          <ObjectifsPage
            stats={stats}
            revObj={revObj}
            depObj={depObj}
            revPct={revPct}
            depPct={depPct}
            depAlert={depAlert}
            onEditRevenue={objectiveModalRevenue}
            onEditExpense={objectiveModalExpense}
          />
        );
      }
      if (currentPage === 'export') {
        return (
          <ExportPage
            filters={exportFilters}
            entreprises={db.entreprises}
            livreurs={livreurs}
            onChange={setExportFilters}
            onGenerate={generatePdf}
            onReset={() => setModal({ type: 'reset-db' })}
          />
        );
      }
    } else {
      if (currentPage === 'livreur-dashboard') {
        return (
          <LivreurDashboardPage
            dashboard={livreurDashboard}
            commandes={livreurCommandesFiltered}
            onNavigateCommandes={() => setCurrentPage('livreur-commandes')}
          />
        );
      }
      if (currentPage === 'livreur-commandes') {
        return (
          <LivreurCommandesPage
            commandes={livreurCommandesFiltered}
            search={cmdSearch}
            filter={cmdFilter}
            onSearch={setCmdSearch}
            onFilter={setCmdFilter}
            onStart={startCommande}
            onDeliver={deliverCommande}
            onPay={payCommande}
          />
        );
      }
      if (currentPage === 'livreur-history') {
        return <LivreurHistoryPage transactions={livreurHistory} />;
      }
    }
    return <div className="empty-state">Page non disponible.</div>;
  };

  const pageTitle = PAGE_TITLES[currentPage] || currentPage;
  const pendingCommandesCount = Number(adminDashboard?.nb_en_attente ?? stats.nbEnAttente ?? 0);
  const menuBadge = isAdmin
    ? { commandes: pendingCommandesCount > 0 ? pendingCommandesCount : null }
    : {
        'livreur-commandes': db.commandes.filter((c) =>
          ['en attente', 'en cours'].includes(normalizeStatus(c.statut))
        ).length || null,
      };

  if (!ready) {
    return (
      <>
        <LoadingOverlay open label={loadingLabel} />
        <ToastList toasts={toasts} />
      </>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginScreen loginForm={loginForm} onChange={setLoginForm} onSubmit={handleLoginSubmit} />
        <LoadingOverlay open={loadingCount > 0} label={loadingLabel} />
        <ToastList toasts={toasts} />
      </>
    );
  }

  return (
    <div id="app">
      <div className="layout">
        <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`} id="app-sidebar">
          <div className="sidebar-brand">
            <div className="brand-name">DeliverPro</div>
            <div className="brand-role">{isAdmin ? 'ADMIN' : 'LIVREUR'}</div>
          </div>
          <nav className="sidebar-nav">
            {navItems.map((item) => {
              if (item.section) {
                return (
                  <div key={`section-${item.section}`} className="nav-section">
                    {item.section}
                  </div>
                );
              }
              const isActive = currentPage === item.id;
              const badgeValue = menuBadge[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    setCurrentPage(item.id);
                    setPageError(null);
                    setIsSidebarOpen(false);
                  }}
                >
                  <i className={`fa-solid ${item.icon} ui-fa`} />
                  {item.label}
                  {badgeValue ? <span className="nav-badge">{badgeValue}</span> : null}
                </button>
              );
            })}
          </nav>
          <div className="sidebar-footer">
            <div className="user-card">
              <div className="user-avatar">
                {(currentUser.nom || currentUser.email || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="user-info">
                <div className="user-name">{currentUser.nom || currentUser.email}</div>
                <div className="user-role">{isAdmin ? 'Administrateur' : 'Livreur'}</div>
              </div>
              <button
                className="btn-logout"
                type="button"
                onClick={() => {
                  setIsSidebarOpen(false);
                  logout();
                }}
                aria-label="Se deconnecter"
                title="Se deconnecter"
              >
                <i className="fa-solid fa-right-from-bracket ui-fa" />
              </button>
            </div>
          </div>
        </aside>
        <button
          type="button"
          className={`sidebar-overlay ${isSidebarOpen ? 'open' : ''}`}
          onClick={() => setIsSidebarOpen(false)}
          aria-label="Fermer le menu lateral"
          aria-hidden={!isSidebarOpen}
          tabIndex={isSidebarOpen ? 0 : -1}
        />

        <main className="main">
          <header className="topbar">
            <div className="page-title">{pageTitle}</div>
            <div className="topbar-actions">
              <button
                className="btn btn-secondary btn-icon btn-menu"
                type="button"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                aria-label={isSidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                aria-expanded={isSidebarOpen}
                aria-controls="app-sidebar"
              >
                <i className={`fa-solid ${isSidebarOpen ? 'fa-xmark' : 'fa-bars'} ui-fa`} />
              </button>

              <button
                className="btn btn-secondary btn-sm"
                type="button"
                onClick={() => refreshCurrentPage({ withLoading: true })}
              >
                <i className="fa-solid fa-rotate ui-fa" /> Actualiser
              </button>

              {isAdmin && currentPage === 'commandes' ? (
                <button className="btn btn-primary btn-sm" type="button" onClick={() => setModal({ type: 'commande', commande: null })}>
                  <i className="fa-solid fa-plus ui-fa" /> Nouvelle commande
                </button>
              ) : null}

              {isAdmin && currentPage === 'users' ? (
                <button className="btn btn-primary btn-sm" type="button" onClick={() => setModal({ type: 'user' })}>
                  <i className="fa-solid fa-plus ui-fa" /> Nouvel utilisateur
                </button>
              ) : null}

              {isAdmin && currentPage === 'entreprises' ? (
                <button className="btn btn-primary btn-sm" type="button" onClick={() => setModal({ type: 'entreprise', entreprise: null })}>
                  <i className="fa-solid fa-plus ui-fa" /> Nouvelle entreprise
                </button>
              ) : null}

              {isAdmin && currentPage === 'finances' ? (
                <>
                  <button className="btn btn-success btn-sm" type="button" onClick={() => setModal({ type: 'transaction', transactionType: 'revenu' })}>
                    <i className="fa-solid fa-plus ui-fa" /> Revenu
                  </button>
                  <button className="btn btn-danger btn-sm" type="button" onClick={() => setModal({ type: 'transaction', transactionType: 'depense' })}>
                    <i className="fa-solid fa-plus ui-fa" /> Depense
                  </button>
                </>
              ) : null}
            </div>
          </header>

          <section className="content">
            {pageError ? (
              <div className="card card-error" style={{ marginBottom: 14 }}>
                <div className="card-title">Erreur</div>
                <div className="small-text">{pageError.message}</div>
                {pageError.details ? <div className="small-text">{pageError.details}</div> : null}
              </div>
            ) : null}
            <div key={currentPage} className="page-anim">
              {renderPage()}
            </div>
          </section>
        </main>
      </div>

      {modal?.type === 'commande' ? (
        <CommandeModal
          commande={modal.commande}
          entreprises={db.entreprises}
          livreurs={livreursPourCommande}
          onClose={() => setModal(null)}
          onSubmit={saveCommande}
        />
      ) : null}

      {modal?.type === 'user' ? (
        <UserModal onClose={() => setModal(null)} onSubmit={saveUser} />
      ) : null}

      {modal?.type === 'entreprise' ? (
        <EntrepriseModal
          entreprise={modal.entreprise}
          onClose={() => setModal(null)}
          onSubmit={saveEntreprise}
        />
      ) : null}

      {modal?.type === 'entreprise-stats' ? (
        <EntrepriseStatsModal
          entreprise={modal.entreprise}
          db={db}
          dashboard={entrepriseDashboard}
          onClose={() => setModal(null)}
        />
      ) : null}

      {modal?.type === 'transaction' ? (
        <TransactionModal
          transactionType={modal.transactionType}
          entreprises={db.entreprises}
          onClose={() => setModal(null)}
          onSubmit={saveTransaction}
        />
      ) : null}

      {modal?.type === 'objectif' ? (
        <ObjectifModal
          objectif={modal.objectif}
          objectifType={modal.objectifType}
          onClose={() => setModal(null)}
          onSubmit={saveObjectif}
        />
      ) : null}

      {modal?.type === 'reset-db' ? (
        <ResetDatabaseModal onClose={() => setModal(null)} onConfirm={confirmResetDatabase} />
      ) : null}

      <LoadingOverlay open={loadingCount > 0} label={loadingLabel} />
      <ToastList toasts={toasts} />
    </div>
  );
}
