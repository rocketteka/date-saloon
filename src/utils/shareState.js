const STORAGE_KEY = 'tet_a_tet_couple_state_v1';
const ACCOUNTS_KEY = 'tet_a_tet_accounts_v1';
const ACTIVE_EMAIL_KEY = 'tet_a_tet_active_email_v1';

export const DEFAULT_CONFIG = {
  partner1Name: 'Я',
  partner2Name: 'Ты',
  city: '',
  secretMessage:
    'Этот конверт даёт право на одно свидание мечты в любой день — просто скажи когда, и я всё организую ✨',
  secretBonus: 'Купон: ужин, цветы и вечер без забот',
};

export function isValidGmail(email) {
  if (!email) return false;
  return /^[a-zA-Z0-9._%+-]+@(gmail|googlemail)\.com$/i.test(email.trim());
}

export function normalizeEmail(email) {
  return (email || '').trim().toLowerCase();
}

export function getStoredAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveAccountRecord(account) {
  try {
    const accounts = getStoredAccounts();
    const key = normalizeEmail(account.email);
    accounts[key] = { ...account, email: key };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveEmail() {
  try {
    return localStorage.getItem(ACTIVE_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function setActiveEmail(email) {
  try {
    if (email) {
      localStorage.setItem(ACTIVE_EMAIL_KEY, normalizeEmail(email));
    } else {
      localStorage.removeItem(ACTIVE_EMAIL_KEY);
    }
  } catch {
    // Ignore
  }
}

export function encodeSharePayload(payload) {
  try {
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeSharePayload(hashStr) {
  try {
    if (!hashStr) return null;
    const match = hashStr.match(/s=([A-Za-z0-9\-_]+)/);
    if (!match) return null;
    let b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function loadLocalState(email = '') {
  try {
    const key = email ? `${STORAGE_KEY}_${normalizeEmail(email)}` : STORAGE_KEY;
    const raw = localStorage.getItem(key) || (email ? localStorage.getItem(STORAGE_KEY) : null);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveLocalState(state, email = '') {
  try {
    const key = email ? `${STORAGE_KEY}_${normalizeEmail(email)}` : STORAGE_KEY;
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
