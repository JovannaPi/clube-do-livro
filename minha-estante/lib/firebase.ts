import { initializeApp, getApps } from "firebase/app";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

const firebaseConfig = {
  apiKey:            "AIzaSyDy-p1HMVOOPIW9ttWMP6VwnyQNN8Ck7Ps",
  authDomain:        "clube-do-livro-39d61.firebaseapp.com",
  projectId:         "clube-do-livro-39d61",
  storageBucket:     "clube-do-livro-39d61.firebasestorage.app",
  messagingSenderId: "29596319086",
  appId:             "1:29596319086:web:37fe88c62f84ab7d99d57f",
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
/** Cache local (IndexedDB): o app abre e aceita anotações sem internet e sincroniza depois. */
function abrirBanco() {
  try { return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
  catch { return getFirestore(app); } // já inicializado (recarga em desenvolvimento) ou navegador sem IndexedDB
}
export const db = abrirBanco();
export default app;
