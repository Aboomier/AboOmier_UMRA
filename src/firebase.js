import { initializeApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// القيم تُقرأ من ملف .env (انظر .env.example) — لا تضع القيم مباشرة هنا
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);
// Use short polling requests to avoid proxies/network paths that time out Firestore's streaming transport.
export const db = initializeFirestore(app, { experimentalForceLongPolling: true });
export const auth = getAuth(app);
