// Конфигурация веб-приложения Firebase для проекта asyla-date-saloon-db74d (phoenix.pvl@gmail.com)
// При необходимости можно переопределить через переменные окружения VITE_FIREBASE_*
export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDzqxgao0y_RfgMjteoQIZgVzpDX5Z_B3k',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'asyla-date-saloon-db74d.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'asyla-date-saloon-db74d',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'asyla-date-saloon-db74d.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1010263287136',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1010263287136:web:9d7bb04684a5bd6ca5aa05',
};

export const isFirebaseConfigured = Boolean(
  FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.authDomain &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.appId
);
