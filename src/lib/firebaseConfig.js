// Конфигурация веб-приложения Firebase для проекта asyla-date-saloon
// При необходимости можно переопределить через переменные окружения VITE_FIREBASE_*
export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDsoe7mirVBg1s6xj7dhh6tAMFsywowDBA',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'asyla-date-saloon.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'asyla-date-saloon',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'asyla-date-saloon.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '396497245817',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:396497245817:web:f4b08c95b93176721fe6a8',
};

export const isFirebaseConfigured = Boolean(
  FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.authDomain &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.appId
);
