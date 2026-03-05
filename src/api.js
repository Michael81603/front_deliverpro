const DEFAULT_API_BASE_URL = 'https://gestion-complet.onrender.com';
export const API_BASE_URL = (import.meta.env?.VITE_API_ORIGIN || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
export const TOKEN_ACCESS_KEY = 'deliverpro_access_token';
export const TOKEN_REFRESH_KEY = 'deliverpro_refresh_token';
export const CURRENCY_LABEL = 'MGA';
const IS_BROWSER = typeof window !== 'undefined';
const HAS_DESKTOP_BRIDGE = IS_BROWSER && typeof window.desktopAPI?.request === 'function';
const SHOULD_USE_VITE_PROXY =
  IS_BROWSER &&
  !HAS_DESKTOP_BRIDGE &&
  import.meta.env?.DEV === true &&
  (import.meta.env?.VITE_DEV_PROXY || 'true').toLowerCase() !== 'false';
const REQUEST_TIMEOUT_MS = Number(import.meta.env?.VITE_API_TIMEOUT_MS || 20000);

export const PAGE_TITLES = {
  dashboard: 'Dashboard Global',
  commandes: 'Gestion des Commandes',
  entreprises: 'Gestion des Entreprises',
  finances: 'Gestion Financiere',
  objectifs: 'Objectifs & Budget',
  users: 'Gestion des Utilisateurs',
  export: 'Export PDF',
  'livreur-dashboard': 'Mon Dashboard',
  'livreur-commandes': 'Mes Commandes',
  'livreur-history': 'Historique Paiements',
};

export function createEmptyDB() {
  return {
    users: [],
    entreprises: [],
    commandes: [],
    transactions: [],
    objectifs: [],
  };
}

export function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function normalizeEmail(value) {
  return (value || '').toString().trim().replace(/\s+/g, '').toLowerCase();
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(value));
}

export function normalizeRole(value, fallback = 'livreur') {
  const raw = (value || '').toString().trim().toLowerCase();
  if (!raw) return fallback;
  if (raw === '1') return 'admin';
  if (raw === '2') return 'livreur';
  if (['admin', 'administrateur', 'administrator', 'manager', 'staff'].includes(raw)) return 'admin';
  if (['livreur', 'courier', 'delivery', 'driver'].includes(raw)) return 'livreur';
  return raw;
}

export function normalizeTransactionType(value, fallback = 'depense') {
  const raw = (value || '').toString().trim().toLowerCase();
  if (!raw) return fallback;
  if (['revenu', 'income', 'credit', 'gain', 'recette'].includes(raw)) return 'revenu';
  if (['depense', 'dépense', 'expense', 'debit', 'charge', 'cout', 'coût'].includes(raw)) return 'depense';
  return fallback;
}

export function normalizeStatus(value) {
  const raw = (value || '').toString().trim().toLowerCase();
  if (raw === 'livrã©e') return 'livrée';
  if (raw === 'payã©e') return 'payée';
  if (raw === 'livree') return 'livrée';
  if (raw === 'payee') return 'payée';
  if (raw === 'en_attente') return 'en attente';
  if (raw === 'en_cours') return 'en cours';
  return raw || 'en attente';
}

export function toApiStatus(value) {
  return normalizeStatus(value);
}

export function normalizeList(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];

  const preferredKeys = ['results', 'users', 'data', 'items', 'livreurs', 'drivers', 'couriers'];
  const collected = [];

  for (const key of preferredKeys) {
    const value = payload[key];
    if (Array.isArray(value)) collected.push(...value);
  }

  if (collected.length === 0) {
    for (const value of Object.values(payload)) {
      if (Array.isArray(value)) {
        collected.push(...value);
        continue;
      }
      if (!value || typeof value !== 'object') continue;
      for (const nestedKey of preferredKeys) {
        const nested = value[nestedKey];
        if (Array.isArray(nested)) collected.push(...nested);
      }
      if (collected.length) continue;
      for (const nested of Object.values(value)) {
        if (Array.isArray(nested)) collected.push(...nested);
      }
    }
  }

  if (!collected.length) return [];
  const objectItems = collected.filter((item) => item && typeof item === 'object');
  return objectItems.length ? objectItems : collected;
}

export function normalizeId(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'object') {
    return normalizeId(value.id ?? value.pk ?? null);
  }

  const raw = String(value).trim();
  if (!raw) return null;
  if (/^-?\d+$/.test(raw)) return Number(raw);
  return raw;
}

function asObject(raw) {
  return raw && typeof raw === 'object' ? raw : {};
}

export function normalizeLookupValue(value) {
  return (value || '').toString().trim().toLowerCase();
}

function pickId(value) {
  return normalizeId(value);
}

export function mapUser(raw = {}) {
  const root = asObject(raw);
  const source = root.user && typeof root.user === 'object' ? root.user : root;
  const inferredAdmin = source.is_staff === true || source.is_superuser === true || source.admin === true;
  const inferredLivreur = source.is_livreur === true || source.is_driver === true || source.delivery === true;
  const fallbackRole = inferredAdmin ? 'admin' : 'livreur';
  const roleValue =
    source.role ??
    source.user_role ??
    source.type ??
    source.role_id ??
    source.user_type ??
    source?.profile?.role ??
    (inferredLivreur ? 'livreur' : '');

  return {
    id: normalizeId(source.id ?? source.user_id ?? source.pk ?? null),
    nom: source.nom || source.name || source.username || '',
    email: source.email || '',
    role: normalizeRole(roleValue, fallbackRole),
    actif: source.actif !== false && source.is_active !== false,
    telephone: source.telephone || source.phone || '',
  };
}

export function mapEntreprise(raw = {}) {
  const source = asObject(raw);
  return {
    id: normalizeId(source.id),
    nom: source.nom || '',
    adresse: source.adresse || '',
    telephone: source.telephone || '',
    dateCreation: source.date_creation || source.dateCreation || '',
  };
}

export function mapCommande(raw = {}) {
  const source = asObject(raw);
  return {
    id: normalizeId(source.id),
    entrepriseId: pickId(source.entreprise_id ?? source.entrepriseId ?? source.entreprise),
    entrepriseNom: source.entreprise_nom || source.entrepriseNom || source.entreprise_name || '',
    livreurId: pickId(source.livreur_id ?? source.livreurId ?? source.livreur),
    livreurNom: source.livreur_nom || source.livreurNom || source.livreur_name || '',
    clientNom: source.client_nom || source.clientNom || '',
    adresse: source.adresse || '',
    telephone: source.telephone || '',
    prix: toNumber(source.prix),
    coutLivraison: toNumber(source.cout_livraison ?? source.coutLivraison),
    depense: toNumber(source.depense),
    statut: normalizeStatus(source.statut),
    date: (source.date || new Date().toISOString().split('T')[0]).toString().slice(0, 10),
    datePaiement: source.date_paiement || source.datePaiement || null,
  };
}

export function mapTransaction(raw = {}) {
  const source = asObject(raw);
  return {
    id: normalizeId(source.id),
    type: normalizeTransactionType(source.type),
    montant: toNumber(source.montant),
    label: source.label || '',
    commandeId: pickId(source.commande_id ?? source.commandeId ?? source.commande),
    entrepriseId: pickId(source.entreprise_id ?? source.entrepriseId ?? source.entreprise),
    entrepriseNom: source.entreprise_nom || source.entrepriseNom || source.entreprise_name || '',
    userNom: source.user_nom || source.userNom || source.user_name || '',
    date: (source.date || new Date().toISOString().split('T')[0]).toString().slice(0, 10),
  };
}

export function mapObjectif(raw = {}) {
  const source = asObject(raw);
  return {
    id: normalizeId(source.id),
    montant: toNumber(source.montant),
    periode: source.periode || 'mensuel',
    type: normalizeTransactionType(source.type, 'revenu'),
    label: source.label || `Objectif ${source.type || ''}`.trim(),
  };
}

export function safeMapList(list = [], mapper) {
  const output = [];
  for (const item of list) {
    try {
      const mapped = mapper(item);
      if (mapped && typeof mapped === 'object') output.push(mapped);
    } catch {
      // Ignore malformed item.
    }
  }
  return output;
}

export function dedupeUsers(users = []) {
  const seen = new Set();
  const output = [];
  for (const user of users) {
    const idKey = user?.id != null ? `id:${String(user.id)}` : '';
    const emailValue = normalizeEmail(user?.email || '');
    const emailKey = emailValue ? `email:${emailValue}` : '';
    const key = idKey || emailKey;
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    output.push(user);
  }
  return output;
}

export function getStoredAuth() {
  return {
    access: localStorage.getItem(TOKEN_ACCESS_KEY) || '',
    refresh: localStorage.getItem(TOKEN_REFRESH_KEY) || '',
  };
}

export function persistAuth(auth) {
  if (auth?.access) localStorage.setItem(TOKEN_ACCESS_KEY, auth.access);
  else localStorage.removeItem(TOKEN_ACCESS_KEY);

  if (auth?.refresh) localStorage.setItem(TOKEN_REFRESH_KEY, auth.refresh);
  else localStorage.removeItem(TOKEN_REFRESH_KEY);
}

export class ApiHttpError extends Error {
  constructor(message, status, path, payload) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
    this.path = path;
    this.payload = payload;
  }
}

export function extractErrorMessage(payload, fallback = 'Requete API echouee') {
  if (!payload) return fallback;
  if (typeof payload === 'string') {
    const text = payload.trim();
    if (!text) return fallback;
    if (/^\s*<!doctype html/i.test(text) || /^\s*<html[\s>]/i.test(text)) {
      return 'Reponse HTML inattendue du serveur.';
    }
    if (text.length > 400) return `${text.slice(0, 400)}...`;
    return text;
  }
  if (payload.detail) return payload.detail;
  if (payload.non_field_errors && payload.non_field_errors.length) return payload.non_field_errors[0];
  const firstKey = Object.keys(payload)[0];
  if (!firstKey) return fallback;
  const firstValue = payload[firstKey];
  if (Array.isArray(firstValue) && firstValue.length) {
    const candidate = String(firstValue[0] || '').trim();
    if (!candidate) return fallback;
    if (/^\s*<!doctype html/i.test(candidate) || /^\s*<html[\s>]/i.test(candidate)) {
      return 'Reponse HTML inattendue du serveur.';
    }
    return candidate.length > 400 ? `${candidate.slice(0, 400)}...` : candidate;
  }
  if (typeof firstValue === 'string') {
    const candidate = firstValue.trim();
    if (!candidate) return fallback;
    if (/^\s*<!doctype html/i.test(candidate) || /^\s*<html[\s>]/i.test(candidate)) {
      return 'Reponse HTML inattendue du serveur.';
    }
    return candidate.length > 400 ? `${candidate.slice(0, 400)}...` : candidate;
  }
  return fallback;
}

export async function transportRequest({ url, method = 'GET', headers = {}, body, responseType = 'json' }) {
  let requestUrl = url;
  if (SHOULD_USE_VITE_PROXY && typeof requestUrl === 'string' && /^https?:\/\//i.test(requestUrl)) {
    try {
      const parsed = new URL(requestUrl);
      const apiBase = new URL(API_BASE_URL);
      if (parsed.hostname === apiBase.hostname) {
        requestUrl = `${parsed.pathname}${parsed.search}`;
      }
    } catch {
      // Keep original URL on parse issues.
    }
  }

  const withTimeout = async (promise) => {
    if (!Number.isFinite(REQUEST_TIMEOUT_MS) || REQUEST_TIMEOUT_MS <= 0) {
      return promise;
    }
    let timeoutId = null;
    try {
      return await Promise.race([
        promise,
        new Promise((_, reject) => {
          timeoutId = window.setTimeout(
            () => reject(new Error(`Request timeout after ${REQUEST_TIMEOUT_MS}ms`)),
            REQUEST_TIMEOUT_MS
          );
        }),
      ]);
    } finally {
      if (timeoutId) window.clearTimeout(timeoutId);
    }
  };

  if (HAS_DESKTOP_BRIDGE && responseType !== 'blob') {
    return withTimeout(window.desktopAPI.request({ url: requestUrl, method, headers, body }));
  }
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let abortTimer = null;
  if (controller && Number.isFinite(REQUEST_TIMEOUT_MS) && REQUEST_TIMEOUT_MS > 0) {
    abortTimer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  }

  let response;
  try {
    response = await fetch(requestUrl, { method, headers, body, signal: controller?.signal });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error(`Request timeout after ${REQUEST_TIMEOUT_MS}ms`);
    }
    throw error;
  } finally {
    if (abortTimer) window.clearTimeout(abortTimer);
  }

  if (responseType === 'blob') {
    const data = await response.blob();
    return { ok: response.ok, status: response.status, data, text: '' };
  }
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { ok: response.ok, status: response.status, data, text };
}

async function refreshAccessToken(authState, setAuth) {
  if (!authState?.refresh) return null;

  const response = await transportRequest({
    url: `${API_BASE_URL}/api/auth/refresh/`,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ refresh: authState.refresh }),
  });

  if (!response.ok) return null;
  const nextAccess = response.data?.access || response.data?.token || response.data?.access_token || '';
  if (!nextAccess) return null;

  const nextAuth = { ...authState, access: nextAccess };
  setAuth(nextAuth);
  return nextAuth;
}

export async function apiRequest(
  path,
  { method = 'GET', body = null, auth = true, retry = true, authState, setAuth, responseType = 'json' } = {}
) {
  const headers = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (auth && authState?.access) headers.Authorization = `Bearer ${authState.access}`;

  const targetUrl = /^https?:\/\//i.test(path) ? path : `${API_BASE_URL}${path}`;
  const response = await transportRequest({
    url: targetUrl,
    method,
    headers,
    body: body === null ? undefined : JSON.stringify(body),
    responseType,
  });

  if (response.status === 401 && auth && retry && authState?.refresh) {
    const refreshedAuth = await refreshAccessToken(authState, setAuth);
    if (refreshedAuth) {
      return apiRequest(path, {
        method,
        body,
        auth,
        retry: false,
        authState: refreshedAuth,
        setAuth,
        responseType,
      });
    }
  }

  if (!response.ok) {
    if (responseType === 'blob') {
      let payload = null;
      try {
        const text = await response.data.text();
        payload = text ? JSON.parse(text) : null;
      } catch {
        payload = null;
      }
      throw new ApiHttpError(extractErrorMessage(payload), response.status, path, payload);
    }
    throw new ApiHttpError(extractErrorMessage(response.data), response.status, path, response.data);
  }

  return response.data;
}

export function getDataKeysForPage(page) {
  const byPage = {
    dashboard: [],
    commandes: ['commandes', 'entreprises', 'users'],
    entreprises: ['entreprises', 'commandes', 'transactions'],
    finances: ['transactions', 'entreprises'],
    objectifs: ['objectifs', 'transactions'],
    users: ['users'],
    export: ['entreprises', 'users', 'commandes', 'transactions'],
    'livreur-dashboard': ['commandes'],
    'livreur-commandes': ['commandes'],
    'livreur-history': [],
  };
  return byPage[page] || ['entreprises', 'commandes', 'transactions'];
}

function normalizeApiUrl(value) {
  if (!value || typeof value !== 'string') return null;

  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      const apiBase = new URL(API_BASE_URL);
      if (parsed.hostname === apiBase.hostname) return parsed.toString();
      if (parsed.pathname.startsWith('/api/')) return `${API_BASE_URL}${parsed.pathname}${parsed.search}`;
      return parsed.toString();
    } catch {
      return null;
    }
  }

  if (value.startsWith('/')) return value;
  try {
    return new URL(value, API_BASE_URL).toString();
  } catch {
    return null;
  }
}

function buildPagePath(pathOrUrl, pageNumber) {
  try {
    const isAbsolute = /^https?:\/\//i.test(pathOrUrl);
    const url = isAbsolute ? new URL(pathOrUrl) : new URL(pathOrUrl, API_BASE_URL);
    url.searchParams.set('page', String(pageNumber));
    return isAbsolute ? url.toString() : `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

function getNextPagePath(payload) {
  if (!payload || typeof payload !== 'object') return null;

  const candidates = [
    payload.next,
    payload.next_page_url,
    payload.next_url,
    payload.nextPageUrl,
    payload.nextPageURL,
    payload.next_page,
    payload.nextPage,
    payload?.links?.next_url,
    payload?.links?.next?.href,
    payload?.links?.next,
    payload?.pagination?.links?.next,
    payload?.pagination?.nextPage,
    payload?.pagination?.next_page,
    payload?.pagination?.next,
    payload?.pagination?.next_url,
    payload?.meta?.links?.next,
    payload?.meta?.nextPage,
    payload?.meta?.next_page,
    payload?.meta?.next,
  ];

  for (const nextRaw of candidates) {
    const normalized = normalizeApiUrl(nextRaw);
    if (normalized) return normalized;
  }

  return null;
}

function buildChunkFingerprint(chunk) {
  if (!Array.isArray(chunk) || !chunk.length) return '';
  const normalized = chunk.slice(0, 20).map((item) => {
    if (!item || typeof item !== 'object') return String(item);
    const id = item.id ?? item.pk;
    if (id != null) return `id:${String(id)}`;
    try {
      return `obj:${JSON.stringify(item).slice(0, 120)}`;
    } catch {
      return 'obj:[unserializable]';
    }
  });
  return normalized.join('|');
}

export async function fetchCollection(path, requestFn, maxPages = 80) {
  const items = [];
  let nextPath = path;
  const visited = new Set();
  const fallbackFingerprints = new Set();

  for (let page = 0; page < maxPages && nextPath; page += 1) {
    const requestPath = normalizeApiUrl(nextPath) || nextPath;
    const targetUrl = /^https?:\/\//i.test(requestPath) ? requestPath : `${API_BASE_URL}${requestPath}`;
    if (visited.has(targetUrl)) break;
    visited.add(targetUrl);

    const payload = await requestFn(requestPath);
    const chunk = normalizeList(payload);
    const chunkFingerprint = buildChunkFingerprint(chunk);
    if (chunk.length) items.push(...chunk);

    const explicitNext = getNextPagePath(payload);
    if (explicitNext) {
      nextPath = explicitNext;
      continue;
    }

    const totalCount = Number(
      payload?.count ??
        payload?.total ??
        payload?.total_count ??
        payload?.totalCount ??
        payload?.pagination?.count ??
        payload?.pagination?.total ??
        payload?.pagination?.total_count ??
        payload?.pagination?.totalCount ??
        payload?.meta?.count ??
        payload?.meta?.total ??
        payload?.meta?.total_count ??
        payload?.meta?.totalCount ??
        Number.NaN
    );

    const totalPages = Number(
      payload?.total_pages ??
        payload?.totalPages ??
        payload?.last_page ??
        payload?.lastPage ??
        payload?.pages ??
        payload?.pagination?.total_pages ??
        payload?.pagination?.totalPages ??
        payload?.pagination?.last_page ??
        payload?.pagination?.lastPage ??
        payload?.pagination?.pages ??
        payload?.meta?.total_pages ??
        payload?.meta?.totalPages ??
        payload?.meta?.last_page ??
        payload?.meta?.lastPage ??
        payload?.meta?.pages ??
        Number.NaN
    );

    const currentPage = Number(
      payload?.page ??
        payload?.current_page ??
        payload?.currentPage ??
        payload?.pagination?.page ??
        payload?.pagination?.current_page ??
        payload?.pagination?.currentPage ??
        payload?.meta?.page ??
        payload?.meta?.current_page ??
        payload?.meta?.currentPage ??
        (() => {
          try {
            const parsed = new URL(targetUrl);
            return Number(parsed.searchParams.get('page') || 1);
          } catch {
            return 1;
          }
        })()
    );

    const hasNextFlag =
      (
        payload?.has_next ??
        payload?.hasNext ??
        payload?.pagination?.has_next ??
        payload?.pagination?.hasNext ??
        payload?.meta?.has_next ??
        payload?.meta?.hasNext ??
        false
      ) === true;

    const nextPageNumber = Number(
      payload?.next_page ??
        payload?.nextPage ??
        payload?.pagination?.next_page ??
        payload?.pagination?.nextPage ??
        payload?.meta?.next_page ??
        payload?.meta?.nextPage ??
        Number.NaN
    );

    const hasPaginationMetadata =
      Number.isFinite(totalCount) ||
      Number.isFinite(totalPages) ||
      Number.isFinite(nextPageNumber) ||
      hasNextFlag;

    let manualPageNumber = null;
    if (Number.isFinite(nextPageNumber) && Number.isFinite(currentPage) && nextPageNumber > currentPage) {
      manualPageNumber = nextPageNumber;
    } else if (hasNextFlag && Number.isFinite(currentPage)) {
      manualPageNumber = currentPage + 1;
    } else if (Number.isFinite(totalPages) && Number.isFinite(currentPage) && currentPage < totalPages) {
      manualPageNumber = currentPage + 1;
    } else if (Number.isFinite(totalCount) && chunk.length > 0 && items.length < totalCount) {
      manualPageNumber = Number.isFinite(currentPage) ? currentPage + 1 : page + 2;
    }

    if (manualPageNumber != null) {
      const manualNext = buildPagePath(requestPath, manualPageNumber);
      if (manualNext) {
        nextPath = manualNext;
        continue;
      }
    }

    if (!hasPaginationMetadata && chunk.length > 0) {
      // Some APIs omit pagination metadata; guard against infinite loops when `page` is ignored.
      if (chunkFingerprint && fallbackFingerprints.has(chunkFingerprint)) break;
      if (chunkFingerprint) fallbackFingerprints.add(chunkFingerprint);

      const fallbackPageNumber = Number.isFinite(currentPage) ? currentPage + 1 : page + 2;
      const fallbackNext = buildPagePath(requestPath, fallbackPageNumber);
      if (fallbackNext && fallbackNext !== requestPath) {
        nextPath = fallbackNext;
        continue;
      }
    }

    break;
  }

  return items;
}

async function fetchAdditionalLivreurs(requestFn) {
  const candidatePaths = [
    '/api/users/?role=livreur',
    '/api/users/?type=livreur',
    '/api/livreurs/',
    '/api/drivers/',
    '/api/couriers/',
  ];

  for (const path of candidatePaths) {
    try {
      const payload = await fetchCollection(path, requestFn, 20);
      const mapped = safeMapList(payload, mapUser).filter((u) => normalizeRole(u.role) === 'livreur');
      if (mapped.length) return mapped;
    } catch {
      // Ignore fallback path failure.
    }
  }
  return [];
}

const DATASET_CONFIG = {
  users: { path: '/api/users/', mapper: mapUser },
  entreprises: { path: '/api/entreprises/', mapper: mapEntreprise },
  commandes: { path: '/api/commandes/', mapper: mapCommande },
  transactions: { path: '/api/transactions/', mapper: mapTransaction },
  objectifs: { path: '/api/objectifs/', mapper: mapObjectif },
};

export async function loadRemoteData(keys, requestFn) {
  const wantedKeys = [...new Set((keys || []).filter((k) => DATASET_CONFIG[k]))];
  if (!wantedKeys.length) return {};

  const result = await Promise.all(
    wantedKeys.map(async (key) => {
      const config = DATASET_CONFIG[key];
      const payload = await fetchCollection(config.path, requestFn);
      let mapped = safeMapList(payload, config.mapper);

      if (key === 'users') {
        mapped = dedupeUsers(mapped);
        const hasLivreur = mapped.some((u) => normalizeRole(u.role) === 'livreur');
        if (!hasLivreur) {
          const extraLivreurs = await fetchAdditionalLivreurs(requestFn);
          if (extraLivreurs.length) mapped = dedupeUsers([...mapped, ...extraLivreurs]);
        }
      }

      return [key, mapped];
    })
  );

  return Object.fromEntries(result);
}

export function buildCommandePayload(data) {
  return {
    entreprise: data.entrepriseId,
    livreur: data.livreurId ?? null,
    client_nom: data.clientNom,
    adresse: data.adresse,
    telephone: data.telephone,
    prix: toNumber(data.prix),
    cout_livraison: toNumber(data.coutLivraison),
    depense: toNumber(data.depense),
    statut: toApiStatus(data.statut),
    date: data.date,
  };
}

export function buildEntreprisePayload(data) {
  return {
    nom: (data.nom || '').trim(),
    adresse: (data.adresse || '').trim(),
    telephone: (data.telephone || '').trim(),
  };
}

export function buildUserPayload(data) {
  return {
    nom: (data.nom || '').trim(),
    email: normalizeEmail(data.email),
    password: data.password || '',
    telephone: (data.telephone || '').trim(),
    role: normalizeRole(data.role || 'livreur'),
    actif: data.actif !== false,
  };
}

function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4 !== 0) base64 += '=';
    const json = atob(base64);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function buildFallbackUser(authState, loginPayload = null, emailHint = '') {
  const payloadUser = loginPayload?.user || loginPayload?.data?.user || null;
  const claims = decodeJwtPayload(authState?.access) || {};
  const idFromClaims = claims.user_id ?? claims.id ?? claims.sub ?? null;
  const numericId = Number(idFromClaims);

  const fallback = mapUser({
    id: payloadUser?.id ?? payloadUser?.user_id ?? (Number.isFinite(numericId) ? numericId : idFromClaims),
    nom: payloadUser?.nom || payloadUser?.name || claims.nom || claims.name || claims.username || emailHint.split('@')[0] || 'Utilisateur',
    email: payloadUser?.email || claims.email || emailHint || '',
    role: payloadUser?.role || claims.role || 'livreur',
    actif: payloadUser?.actif !== false,
    telephone: payloadUser?.telephone || claims.telephone || '',
  });

  if (!fallback.email && !fallback.id) return null;
  return fallback;
}

export async function resolveCurrentUser(requestFn, authState, loginPayload = null, emailHint = '') {
  try {
    const me = await requestFn('/api/auth/me/', { retry: true });
    return mapUser(me);
  } catch (error) {
    const fallback = buildFallbackUser(authState, loginPayload, emailHint);
    if (fallback) return fallback;
    throw error;
  }
}

export function statusBadgeClass(status) {
  const normalized = normalizeStatus(status);
  if (normalized === 'en attente') return 'badge-pending';
  if (normalized === 'en cours') return 'badge-progress';
  if (normalized === 'livrée') return 'badge-delivered';
  if (normalized === 'payée') return 'badge-paid';
  return 'badge-pending';
}

export function getStats(db) {
  const revenues = (db.transactions || [])
    .filter((t) => normalizeTransactionType(t.type) === 'revenu')
    .reduce((sum, t) => sum + toNumber(t.montant), 0);
  const depenses = (db.transactions || [])
    .filter((t) => normalizeTransactionType(t.type) === 'depense')
    .reduce((sum, t) => sum + toNumber(t.montant), 0);
  const commandes = db.commandes || [];
  const livrees = commandes.filter((c) => ['livrée', 'payée'].includes(normalizeStatus(c.statut))).length;
  const enAttente = commandes.filter((c) => normalizeStatus(c.statut) === 'en attente').length;

  return {
    revenues,
    depenses,
    benefice: revenues - depenses,
    nbCommandes: commandes.length,
    nbLivrees: livrees,
    nbEnAttente: enAttente,
  };
}

export function getStatsForEntreprise(db, entrepriseId) {
  const eidKey = String(entrepriseId);
  const commandes = (db.commandes || []).filter((c) => String(c.entrepriseId) === eidKey);
  const txns = (db.transactions || []).filter((t) => String(t.entrepriseId) === eidKey);
  const rev = txns
    .filter((t) => normalizeTransactionType(t.type) === 'revenu')
    .reduce((sum, t) => sum + toNumber(t.montant), 0);
  const dep = txns
    .filter((t) => normalizeTransactionType(t.type) === 'depense')
    .reduce((sum, t) => sum + toNumber(t.montant), 0);
  return { rev, dep, benefice: rev - dep, nb: commandes.length };
}

export function formatMoney(value) {
  const amount = toNumber(value);
  return `${amount.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${CURRENCY_LABEL}`;
}
