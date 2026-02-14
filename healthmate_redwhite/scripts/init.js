export let analyzeEndpoint = "/api/analyze";

import {
  initializeApp,
  getApps,
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js";

const STATIC_CONFIG = {
  apiKey: "AIzaSyDsOSPvdeDXTeiM7DwTKQmTIm4pytf_CYE",
  authDomain: "healthmate-64388.firebaseapp.com",
  projectId: "healthmate-64388",
  storageBucket: "healthmate-64388.appspot.com",
  messagingSenderId: "374205823996",
  appId: "1:374205823996:web:3ab4695da9b6d020c59079",
  measurementId: "G-DS441FY09Q",
};

export let app, auth, db, storage;
export const projectId = "healthmate-64388";
async function fetchJson(u) {
  try {
    const r = await fetch(u, { cache: "no-store" });
    if (r.ok) return await r.json();
  } catch {}
  return null;
}

export async function ensureInit() {
  if (getApps().length && app) return;
  const cfg = STATIC_CONFIG;
  app = initializeApp(cfg);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  const dl = await fetchJson("./dev.local.json");
  if (dl && dl.functionUrl) {
    analyzeEndpoint = dl.functionUrl;
  } else {
    analyzeEndpoint = `https://us-central1-${projectId}.cloudfunctions.net/analyzeReport`;
  }
}
