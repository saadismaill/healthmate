import { ensureInit, auth, db } from "./init.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
await ensureInit();
document.getElementById("logoutBtn").onclick=()=>signOut(auth);
const statusEl = document.getElementById("status");
const list = document.getElementById("vitalsList");
onAuthStateChanged(auth, u=>{ if(!u) { location.href = "./login.html"; return; } const q=query(collection(db,"users",u.uid,"vitals"), orderBy("date","desc")); onSnapshot(q,s=>{ list.innerHTML=""; s.forEach(d=>{ const v=d.data(); const el=document.createElement("div"); el.className="item"; const l=document.createElement("div"); l.textContent = `${v.date||''}`; const r=document.createElement("div"); r.className="tag"; r.textContent = [v.bp?`BP ${v.bp}`:null, v.sugar?`Sugar ${v.sugar}`:null, v.weight?`W ${v.weight}kg`:null].filter(Boolean).join("  "); el.appendChild(l); el.appendChild(r); list.appendChild(el); }); }); });

document.getElementById("vitalsForm").addEventListener("submit", async e=>{
  e.preventDefault(); const u=auth.currentUser; if(!u) return;
  const bp=document.getElementById("bp").value.trim();
  const sugar=parseFloat(document.getElementById("sugar").value)||null;
  const weight=parseFloat(document.getElementById("weight").value)||null;
  const date=document.getElementById("date").value; const notes=document.getElementById("notes").value.trim();
  await addDoc(collection(db,"users",u.uid,"vitals"), { bp:bp||null, sugar, weight, date, notes:notes||null, createdAt:serverTimestamp() });
  document.getElementById("bp").value="";document.getElementById("sugar").value="";document.getElementById("weight").value="";document.getElementById("date").value="";document.getElementById("notes").value=""; statusEl.textContent="Vitals saved.";
});
