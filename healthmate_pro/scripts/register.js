import { ensureInit, auth } from "./init.js";
import { createUserWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
const msg = document.getElementById('msg');
try{ await ensureInit(); }catch(e){ if(msg) msg.textContent = e.message; }
onAuthStateChanged(auth,u=>{ if(u) location.href = "./dashboard.html"; });
document.getElementById("registerForm").addEventListener("submit",async e=>{
  e.preventDefault();
  msg.textContent = '';
  try{
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    await createUserWithEmailAndPassword(auth,email,password);
  }catch(err){
    const map = {
      'auth/configuration-not-found':'Enable Email/Password: Firebase Console  Authentication  Sign-in method  Email/Password ON',
      'auth/email-already-in-use':'Email already in use',
      'auth/invalid-email':'Invalid email address',
      'auth/weak-password':'Password is too weak',
      'auth/network-request-failed':'Network error. Check internet/authorized domain.'
    };
    msg.textContent = map[err.code] || (err.message||'Registration failed');
  }
});
