import { ensureInit, auth, db } from "./init.js";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
await ensureInit();
const t = document.getElementById("timeline");
document.getElementById("logoutBtn").onclick = () => signOut(auth);
onAuthStateChanged(auth, (u) => {
  if (!u) {
    location.href = "./login.html";
    return;
  }
  const rq = query(
    collection(db, "users", u.uid, "reports"),
    orderBy("date", "desc"),
  );
  const vq = query(
    collection(db, "users", u.uid, "vitals"),
    orderBy("date", "desc"),
  );
  let r = [],
    v = [];
  onSnapshot(rq, (s) => {
    r = s.docs.map((d) => ({ id: d.id, _t: "report", ...d.data() }));
    render();
  });
  onSnapshot(vq, (s) => {
    v = s.docs.map((d) => ({ id: d.id, _t: "vital", ...d.data() }));
    render();
  });
  function render() {
    const all = [...r, ...v]
      .map((x) => ({ ...x, _d: x.date || "" }))
      .sort((a, b) => new Date(b._d) - new Date(a._d));
    t.innerHTML = "";
    if (!all.length) {
      const el = document.createElement("div");
      el.className = "muted";
      el.style.textAlign = "center";
      el.textContent = "No activity yet. Upload a report or add vitals.";
      t.appendChild(el);
      return;
    }
    all.forEach((x) => {
      const el = document.createElement("div");
      el.className = "item";
      const left = document.createElement("div");
      const title = document.createElement("div");
      title.textContent = x._t === "report" ? x.type || "Report" : "Vitals";
      const sub = document.createElement("div");
      sub.className = "muted";
      sub.style.fontSize = "12px";
      sub.textContent = x.date || "";
      left.appendChild(title);
      left.appendChild(sub);
      const right = document.createElement("div");
      if (x._t === "report") {
        const a = document.createElement("a");
        a.href = `./report.html?id=${x.id}`;
        a.className = "tag";
        a.textContent = "View";
        right.appendChild(a);
      }
      el.appendChild(left);
      el.appendChild(right);
      t.appendChild(el);
    });
  }
});
