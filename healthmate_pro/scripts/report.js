import { ensureInit, auth, db } from "./init.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
await ensureInit();
document.getElementById("logoutBtn").onclick=()=>signOut(auth);
function qs(k){ const u=new URLSearchParams(location.search); return u.get(k); }
const id = qs("id");
onAuthStateChanged(auth, async u=>{
  if(!u){ location.href = "./login.html"; return; }
  if(!id) return;
  const d = await getDoc(doc(db,"users",u.uid,"reports",id));
  if(!d.exists()) return;
  const r = d.data();
  const url = r.downloadUrl || "";
  const mime = r.mimeType || "";
  const container = document.getElementById("preview");
  if(mime.startsWith("image/")){
    const img = document.createElement("img");
    img.src = url; img.style.maxWidth = "100%"; img.style.height = "540px"; img.style.objectFit = "contain"; img.alt = "Report image";
    container.replaceWith(img);
  }else{
    container.src = url;
  }
  const sum = document.getElementById("summary");
  const i = r.insight || {}; const en = i.english || i.text || "";
  const extras = [
    i.abnormalities && i.abnormalities.length? `Abnormalities:\n- ${i.abnormalities.join("\n- ")}`: null,
    i.doctorQuestions && i.doctorQuestions.length? `Questions:\n- ${i.doctorQuestions.join("\n- ")}`: null,
    i.dietAdvice? `Diet Advice: ${JSON.stringify(i.dietAdvice)}`: null,
    i.homeRemedies && i.homeRemedies.length? `Home Remedies:\n- ${i.homeRemedies.join("\n- ")}`: null,
    i.disclaimer? `\n${i.disclaimer}`: null
  ].filter(Boolean).join("\n\n");
  sum.textContent = [en, extras].filter(Boolean).join("\n\n");
});
