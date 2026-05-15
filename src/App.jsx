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
  normalizeTransactionType,
  normalizeEmail,
  isValidEmail,
  mapEntreprise,
  normalizeId,
  getDataKeysForPage,
  loadRemoteData,
  loadTransactionsByRange,
  getStats,
  toNumber,
  buildEntreprisePayload,
  buildUserPayload,
} from './api';
import LoginScreen from './components/LoginScreen';
import ToastList from './components/ToastList';
import LoadingOverlay from './components/LoadingOverlay';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import EntreprisesPage from './pages/EntreprisesPage';
import FinancesPage from './pages/FinancesPage';
import ObjectifsPage from './pages/ObjectifsPage';
import ExportPage from './pages/ExportPage';
import UserModal from './modals/UserModal';
import EntrepriseModal from './modals/EntrepriseModal';
import EntrepriseStatsModal from './modals/EntrepriseStatsModal';
import TransactionModal from './modals/TransactionModal';
import ObjectifModal from './modals/ObjectifModal';
import ResetDatabaseModal from './modals/ResetDatabaseModal';
import ChangePasswordModal from './modals/ChangePasswordModal';

const ADMIN_NAV_ITEMS = [
  { section: 'Pilotage' },
  { id: 'dashboard', label: 'Dashboard Finance', icon: 'fa-chart-pie' },
  { section: 'Societe' },
  { id: 'entreprises', label: 'Entreprises', icon: 'fa-building' },
  { id: 'users', label: 'Utilisateurs', icon: 'fa-users' },
  { section: 'Finance' },
  { id: 'finances', label: 'Transactions', icon: 'fa-sack-dollar' },
  { id: 'objectifs', label: 'Objectifs & Budget', icon: 'fa-bullseye' },
  { id: 'export', label: 'Export PDF', icon: 'fa-file-pdf' },
];

function getInitialExportFilters() {
  const today = new Date().toISOString().split('T')[0];
  return { deb: `${today.slice(0, 7)}-01`, fin: today, entId: '', type: 'transactions' };
}

function getInitialFinanceFilters() {
  const today = new Date().toISOString().split('T')[0];
  return { mode: 'mois', date: today, mois: today.slice(0, 7) };
}

function getMonthEnd(monthValue) {
  const [year, month] = String(monthValue || '').split('-').map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return '';
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

function getFinanceDateRange(filters) {
  const today = new Date().toISOString().split('T')[0];
  if (filters.mode === 'jour') {
    const selectedDate = filters.date || today;
    return { dateDebut: selectedDate, dateFin: selectedDate };
  }
  const selectedMonth = filters.mois || today.slice(0, 7);
  return {
    dateDebut: `${selectedMonth}-01`,
    dateFin: getMonthEnd(selectedMonth),
  };
}

function getStatusMessage(status, pageTitle) {
  if (status === 401) return `Session expiree pour ${pageTitle}. Reconnecte-toi.`;
  if (status === 403) return `Acces refuse pour ${pageTitle}.`;
  if (status >= 500) return `Erreur serveur (${status}) sur ${pageTitle}.`;
  if (status > 0) return `Erreur HTTP ${status} sur ${pageTitle}.`;
  return `Erreur reseau sur ${pageTitle}.`;
}

function getDefaultPageForRole() {
  return 'dashboard';
}

function isPageAllowedForRole(page) {
  return ['dashboard', 'users', 'entreprises', 'finances', 'objectifs', 'export'].includes(page);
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
  const [modal, setModal] = useState(null);
  const [exportFilters, setExportFilters] = useState(getInitialExportFilters);
  const [financeFilters, setFinanceFilters] = useState(getInitialFinanceFilters);
  const [dashboardPeriod, setDashboardPeriod] = useState('mois');
  const [adminDashboard, setAdminDashboard] = useState(null);
  const [entrepriseDashboard, setEntrepriseDashboard] = useState(null);
  const [desktopConfig, setDesktopConfig] = useState(null);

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
    setPageError(null);
    setModal(null);
    setAdminDashboard(null);
    setEntrepriseDashboard(null);
  }, [setAuthState]);

  useEffect(() => {
    let active = true;
    if (typeof window === 'undefined' || typeof window.desktopAPI?.getConfig !== 'function') return undefined;
    window.desktopAPI.getConfig()
      .then((config) => {
        if (active) setDesktopConfig(config || null);
      })
      .catch(() => {
        if (active) setDesktopConfig(null);
      });
    return () => { active = false; };
  }, []);

  const logout = useCallback(async ({ remote = true } = {}) => {
    if (remote && auth.access) {
      try {
        await request('/api/auth/logout/', { method: 'POST', body: auth.refresh ? { refresh: auth.refresh } : {}, retry: false });
      } catch {
        // Ignore logout errors.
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

  const loadFinanceData = useCallback(async () => {
    const { dateDebut, dateFin } = getFinanceDateRange(financeFilters);
    const [transactions, datasets] = await Promise.all([
      loadTransactionsByRange(request, { dateDebut, dateFin }),
      loadRemoteData(['entreprises'], request),
    ]);
    setDb((prev) => ({
      ...prev,
      ...datasets,
      transactions,
    }));
  }, [financeFilters, request]);

  const loadAdminDashboard = useCallback(async (period = dashboardPeriod) => {
    const payload = await request(`/api/dashboard/?periode=${encodeURIComponent(period)}`);
    setAdminDashboard(payload || null);
  }, [dashboardPeriod, request]);

  const refreshCurrentPage = useCallback(async ({ withLoading = true } = {}) => {
    if (!currentUser) return;
    const page = currentPage;
    if (withLoading) startLoading(`Chargement ${PAGE_TITLES[page] || page}...`);
    setPageError(null);
    try {
      if (page === 'dashboard') {
        await loadAdminDashboard(dashboardPeriod);
      } else if (page === 'finances') {
        await loadFinanceData();
      } else {
        await loadPageData(page);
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
    loadFinanceData,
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
    if (!isPageAllowedForRole(currentPage)) {
      setCurrentPage(getDefaultPageForRole(currentUser.role));
    }
  }, [currentPage, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    refreshCurrentPage({ withLoading: true });
  }, [currentUser, currentPage, dashboardPeriod, financeFilters, refreshCurrentPage]);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [currentPage]);

  useEffect(() => {
    if (!isSidebarOpen) return undefined;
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
    if (modal?.type !== 'entreprise-stats' || !modal.entreprise?.id) {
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
  }, [dashboardPeriod, modal?.entreprise?.id, modal?.type, request]);

  useEffect(() => {
    if (!currentUser || !auth.access || typeof WebSocket === 'undefined') return undefined;
    let socket = null;
    let reconnectTimer = null;
    let refreshTimer = null;
    let closedManually = false;

    const softRefresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (currentPage === 'dashboard') {
          loadAdminDashboard(dashboardPeriod).catch(() => {});
        } else {
          if (currentPage === 'finances') {
            loadFinanceData().catch(() => {});
          } else {
            loadPageData(currentPage).catch(() => {});
          }
        }
        if (modal?.type === 'entreprise-stats' && modal?.entreprise?.id) {
          request(`/api/entreprises/${modal.entreprise.id}/dashboard/?periode=${encodeURIComponent(dashboardPeriod)}`)
            .then((payload) => setEntrepriseDashboard(payload || null))
            .catch(() => {});
        }
      }, 350);
    };

    const connect = () => {
      socket = new WebSocket(buildWsUrl(desktopConfig?.apiOrigin || API_BASE_URL, auth.access));
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data || '{}');
          if (payload?.event && payload.event !== 'ws.connected') softRefresh();
        } catch {
          // Ignore malformed websocket payload.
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
    desktopConfig?.apiOrigin,
    loadAdminDashboard,
    loadFinanceData,
    loadPageData,
    modal?.entreprise?.id,
    modal?.type,
    request,
  ]);

  const stats = useMemo(() => getStats(db), [db]);
  const usersSorted = useMemo(() => {
    const users = [...db.users];
    users.sort((a, b) => (a.nom || a.email || '').localeCompare((b.nom || b.email || ''), 'fr', { sensitivity: 'base' }));
    return users;
  }, [db.users]);
  const transactionsSorted = useMemo(() => [...db.transactions].sort((a, b) => String(b.date).localeCompare(String(a.date))), [db.transactions]);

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

  const saveUser = useCallback(async (data) => {
    const payload = { ...data, email: normalizeEmail(data.email), role: 'admin' };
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

  const changePassword = useCallback(async ({ oldPassword, newPassword, confirmPassword }) => {
    if (!oldPassword || !newPassword || !confirmPassword) return showToast('Tous les champs sont requis', 'error');
    if (newPassword.length < 6) return showToast('Le nouveau mot de passe doit contenir au moins 6 caracteres', 'error');
    if (newPassword !== confirmPassword) return showToast('Les deux nouveaux mots de passe ne correspondent pas', 'error');

    await runWithLoading('Changement du mot de passe...', async () => {
      try {
        await request('/api/auth/change-password/', {
          method: 'POST',
          body: {
            old_password: oldPassword,
            new_password: newPassword,
          },
        });
        setModal(null);
        showToast('Mot de passe modifie', 'success');
      } catch (error) {
        showToast(error?.message || 'Impossible de changer le mot de passe', 'error');
      }
    });
  }, [request, runWithLoading, showToast]);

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
        await loadPageData('entreprises');
      } catch (error) {
        await handleApiError(error, 'entreprises');
      }
    });
  }, [handleApiError, loadPageData, request, runWithLoading, showToast]);

  const saveTransaction = useCallback(async (data) => {
    const payload = {
      type: normalizeTransactionType(data.type, 'depense'),
      categorie: data.categorie || 'autre',
      montant: toNumber(data.montant),
      label: (data.label || '').trim(),
      description: (data.description || '').trim(),
      entreprise: normalizeId(data.entrepriseId),
      date: data.date,
    };
    if (!payload.entreprise) return showToast('Selectionne une entreprise', 'error');
    if (!payload.label || payload.montant <= 0) return showToast('Champs requis', 'error');
    await runWithLoading(payload.type === 'revenu' ? 'Ajout revenu...' : 'Ajout depense...', async () => {
      try {
        await request('/api/transactions/', { method: 'POST', body: payload });
        setModal(null);
        showToast(payload.type === 'revenu' ? 'Revenu enregistre' : 'Depense enregistree', 'success');
        await loadFinanceData();
        setCurrentPage('finances');
      } catch (error) {
        await handleApiError(error, 'finances');
      }
    });
  }, [handleApiError, loadFinanceData, request, runWithLoading, showToast]);

  const saveObjectif = useCallback(async ({ id, type, categorie, entrepriseId, montant, label, dateDebut, dateFin, seuilAlerte, notificationEmail }) => {
    const amount = toNumber(montant);
    const objectifType = normalizeTransactionType(type, 'revenu');
    if (amount <= 0) return showToast('Montant invalide', 'error');
    if (!dateDebut || !dateFin) return showToast('Dates obligatoires', 'error');
    if (dateFin < dateDebut) return showToast('La date fin doit etre apres la date debut', 'error');
    const payload = {
      montant: amount,
      type: objectifType,
      categorie: objectifType === 'depense' ? (categorie || null) : null,
      entreprise: objectifType === 'revenu' ? (normalizeId(entrepriseId) || null) : null,
      label: String(label || '').trim() || (objectifType === 'revenu' ? 'Objectif revenu' : 'Budget depenses'),
      date_debut: dateDebut,
      date_fin: dateFin,
      periode: 'personnalise',
      seuil_alerte: Math.min(Math.max(Math.round(toNumber(seuilAlerte || 80)), 1), 100),
      notification_email: Boolean(notificationEmail),
    };
    await runWithLoading('Mise a jour objectif...', async () => {
      try {
        if (id) await request(`/api/objectifs/${id}/`, { method: 'PATCH', body: payload });
        else await request('/api/objectifs/', { method: 'POST', body: payload });
        setModal(null);
        showToast('Objectif mis a jour', 'success');
        await loadPageData('objectifs');
        setCurrentPage('objectifs');
      } catch (error) {
        await handleApiError(error, 'objectifs');
      }
    });
  }, [handleApiError, loadPageData, request, runWithLoading, showToast]);

  const deleteObjectif = useCallback(async (objectif) => {
    if (!objectif?.id) return;
    if (!window.confirm(`Supprimer ${objectif.label || 'cet objectif'} ?`)) return;
    await runWithLoading('Suppression objectif...', async () => {
      try {
        await request(`/api/objectifs/${objectif.id}/`, { method: 'DELETE' });
        showToast('Objectif supprime', 'success');
        await loadPageData('objectifs');
      } catch (error) {
        await handleApiError(error, 'objectifs');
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
            type: exportFilters.type || 'transactions',
            signature_nom: currentUser?.nom || '',
          },
        });

        const downloadName = `DeliverPro_finance_${dateDebut}_${dateFin}.pdf`;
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
          ['transactions', 'objectifs', 'entreprises', 'users'],
          request
        );

        const results = [];
        results.push(await deleteMany(datasets.transactions, (id) => `/api/transactions/${id}/`));
        results.push(await deleteMany(datasets.objectifs, (id) => `/api/objectifs/${id}/`));
        results.push(await deleteMany(datasets.entreprises, (id) => `/api/entreprises/${id}/`));

        const usersToDelete = (datasets.users || []).filter(
          (user) => String(user.id) !== String(currentUser?.id)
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
        setCurrentPage('dashboard');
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
    request,
    runWithLoading,
    showToast,
  ]);

  const objectiveModalRevenue = useCallback(() => {
    setModal({ type: 'objectif', objectifType: 'revenu', objectif: null });
  }, []);

  const objectiveModalExpense = useCallback(() => {
    setModal({ type: 'objectif', objectifType: 'depense', objectif: null });
  }, []);

  const editObjectif = useCallback((objectif) => {
    setModal({ type: 'objectif', objectifType: normalizeTransactionType(objectif?.type, 'revenu'), objectif });
  }, []);

  const renderPage = () => {
    if (currentPage === 'dashboard') {
      return (
        <DashboardPage
          db={db}
          stats={stats}
          dashboardData={adminDashboard}
          period={dashboardPeriod}
          onPeriodChange={setDashboardPeriod}
          onNavigate={setCurrentPage}
          onOpenEntreprise={(entreprise) => setModal({ type: 'entreprise-stats', entreprise })}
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
      return (
        <FinancesPage
          stats={stats}
          transactions={transactionsSorted}
          entreprises={db.entreprises}
          filters={financeFilters}
          onFiltersChange={setFinanceFilters}
        />
      );
    }
    if (currentPage === 'objectifs') {
      return (
        <ObjectifsPage
          objectifs={db.objectifs}
          onAddRevenue={objectiveModalRevenue}
          onAddExpense={objectiveModalExpense}
          onEdit={editObjectif}
          onDelete={deleteObjectif}
        />
      );
    }
    if (currentPage === 'export') {
      return (
        <ExportPage
          filters={exportFilters}
          entreprises={db.entreprises}
          onChange={setExportFilters}
          onGenerate={generatePdf}
          onReset={() => setModal({ type: 'reset-db' })}
        />
      );
    }
    return <div className="empty-state">Page non disponible.</div>;
  };

  const pageTitle = PAGE_TITLES[currentPage] || currentPage;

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
        <LoginScreen
          loginForm={loginForm}
          onChange={setLoginForm}
          onSubmit={handleLoginSubmit}
          apiOrigin={desktopConfig?.apiOrigin || API_BASE_URL}
        />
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
            <div className="brand-role">FINANCE</div>
          </div>
          <nav className="sidebar-nav">
            {ADMIN_NAV_ITEMS.map((item) => {
              if (item.section) {
                return (
                  <div key={`section-${item.section}`} className="nav-section">
                    {item.section}
                  </div>
                );
              }
              const isActive = currentPage === item.id;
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
                <div className="user-role">Administrateur</div>
              </div>
              <button
                className="btn-user-action"
                type="button"
                onClick={() => {
                  setIsSidebarOpen(false);
                  setModal({ type: 'change-password' });
                }}
                aria-label="Changer le mot de passe"
                title="Changer le mot de passe"
              >
                <i className="fa-solid fa-key ui-fa" />
              </button>
              <button
                className="btn-user-action"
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

              {currentPage === 'users' ? (
                <button className="btn btn-primary btn-sm" type="button" onClick={() => setModal({ type: 'user' })}>
                  <i className="fa-solid fa-plus ui-fa" /> Nouvel utilisateur
                </button>
              ) : null}

              {currentPage === 'entreprises' ? (
                <button className="btn btn-primary btn-sm" type="button" onClick={() => setModal({ type: 'entreprise', entreprise: null })}>
                  <i className="fa-solid fa-plus ui-fa" /> Nouvelle entreprise
                </button>
              ) : null}

              {currentPage === 'finances' ? (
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
          entreprises={db.entreprises}
          onClose={() => setModal(null)}
          onSubmit={saveObjectif}
        />
      ) : null}

      {modal?.type === 'reset-db' ? (
        <ResetDatabaseModal onClose={() => setModal(null)} onConfirm={confirmResetDatabase} />
      ) : null}

      {modal?.type === 'change-password' ? (
        <ChangePasswordModal onClose={() => setModal(null)} onSubmit={changePassword} />
      ) : null}

      <LoadingOverlay open={loadingCount > 0} label={loadingLabel} />
      <ToastList toasts={toasts} />
    </div>
  );
}
