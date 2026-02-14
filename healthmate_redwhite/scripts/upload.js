import {
  ensureInit,
  auth,
  db,
  storage,
  analyzeEndpoint,
  projectId,
} from "./init.js";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import {
  ref,
  uploadBytes,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js";
await ensureInit();
document.getElementById("logoutBtn").onclick = () => signOut(auth);
const statusEl = document.getElementById("status");
onAuthStateChanged(auth, (u) => {
  if (!u) location.href = "./login.html";
});
document.getElementById("uploadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) return;
  const fileEl = document.getElementById("reportFile");
  const file = fileEl.files[0];
  if (!file) return;
  const date = document.getElementById("reportDate").value;
  const type = document.getElementById("reportType").value;
  const path = `users/${user.uid}/reports/${Date.now()}-${file.name}`;
  const r = ref(storage, path);
  await uploadBytes(r, file);
  const url = await getDownloadURL(r);
  const docRef = await addDoc(collection(db, "users", user.uid, "reports"), {
    date,
    type,
    mimeType: file.type || "application/octet-stream",
    storagePath: path,
    downloadUrl: url,
    createdAt: serverTimestamp(),
    status: "uploaded",
  });
  statusEl.textContent = `Analyzing via: ${analyzeEndpoint}`;
  let endpoint = analyzeEndpoint;
  try {
    let res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        storagePath: path,
        mimeType: file.type || "application/octet-stream",
        date,
        type,
      }),
    });
    if (!res.ok) {
      let t = await res.text().catch(() => "");
      try { const j = JSON.parse(t); if (j.error) t = j.error; } catch {}
      throw new Error(t || `HTTP ${res.status}`);
    }
    const data = await res.json();
    await updateDoc(doc(db, "users", user.uid, "reports", docRef.id), {
      status: "analyzed",
      insight: data,
    });
    statusEl.textContent = "Analysis complete.";
    location.href = `./report.html?id=${docRef.id}`;
  } catch (e) {
    try {
      const fallback = `https://us-central1-${projectId}.cloudfunctions.net/analyzeReport`;
      if (endpoint !== fallback) {
        endpoint = fallback;
        statusEl.textContent = `Analyzing via: ${endpoint}`;
        const res2 = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            storagePath: path,
            mimeType: file.type || "application/octet-stream",
            date,
            type,
          }),
        });
        if (res2.ok) {
          const data2 = await res2.json();
          await updateDoc(doc(db, "users", user.uid, "reports", docRef.id), {
            status: "analyzed",
            insight: data2,
          });
          statusEl.textContent = "Analysis complete.";
          location.href = `./report.html?id=${docRef.id}`;
          fileEl.value = "";
          return;
        }
      }
    } catch {}
    await updateDoc(doc(db, "users", user.uid, "reports", docRef.id), {
      status: "analysis_failed",
    });
    statusEl.textContent = `Analysis failed: ${(e && e.message) || "unknown error"}. Ensure function is deployed and GEMINI_API_KEY is set.`;
  }
  fileEl.value = "";
});
