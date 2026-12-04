import { initializeApp } from "firebase/app";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

// Configuração do Firebase carregada exclusivamente via variáveis de ambiente (Create React App)
export const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

export let app = null;
export let auth = null;
export let db = null;
export let analytics = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);

  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn("Aviso ao configurar persistência do Firebase Auth:", err);
  });

  db = getFirestore(app);

  if (typeof window !== "undefined") {
    try {
      enableIndexedDbPersistence(db).catch((err) => {
        if (err.code === "failed-precondition") {
          console.warn("Cache offline: múltiplas abas abertas simultaneamente.");
        } else if (err.code === "unimplemented") {
          console.warn("Cache offline: navegador não suporta IndexedDB.");
        }
      });
    } catch (e) {
      console.warn("Aviso ao ativar IndexedDB persistence:", e);
    }

    isSupported()
      .then((supported) => {
        if (supported) {
          analytics = getAnalytics(app);
        }
      })
      .catch(() => {});
  }
} else {
  console.info(
    "QRDesk: Variáveis de ambiente do Firebase não configuradas. Utilize o Modo Demo na tela de login ou configure client/.env."
  );
}

export default app;
