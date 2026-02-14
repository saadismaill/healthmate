import { ensureInit, auth } from "./init.js";
import { signInWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
const msg = document.getElementById('msg');
try{ await ensureInit(); }catch(e){ if(msg) msg.textContent = e.message; }
onAuthStateChanged(auth,u=>{ if(u) location.href = "./dashboard.html"; });
document.getElementById("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();
  msg.textContent = '';
  try{
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    await signInWithEmailAndPassword(auth,email,password);
  }catch(err){
    const map = {
      'auth/configuration-not-found':'Enable Email/Password: Firebase Console  Authentication  Sign-in method  Email/Password ON',
      'auth/invalid-credential':'Incorrect email or password',
      'auth/user-not-found':'Account not found',
      'auth/wrong-password':'Incorrect password',
      'auth/network-request-failed':'Network error. Use localhost or deploy hosting.'
    };
    msg.textContent = map[err.code] || (err.message||'Sign in failed');
  }
});
