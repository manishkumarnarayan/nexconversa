import { initializeApp } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import {
  getAuth,
  signOut
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDUWqiFbwQ6Yj72N2501PHyrmrmF54BHAU",
  authDomain: "chatsite-d92cd.firebaseapp.com",
  projectId: "chatsite-d92cd",
  storageBucket: "chatsite-d92cd.firebasestorage.app",
  messagingSenderId: "369309631086",
  appId: "1:369309631086:web:f92023fdc495a0c7e09c7f",
  measurementId: "G-28C7T0CE9V"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { auth, db, signOut };
