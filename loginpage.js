import { auth , db } from "./firebase.js";
import {
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import {
    collection,
    addDoc,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { signinGoogle } from "./signin-google.js";

document.getElementById("login-btn").addEventListener("click", () => {
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    signInWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            console.log("User logged in:", user);
            window.location.href = "./index.html";
        })
        .catch((error) => {
            const errorCode = error.code;
            const errorMessage = error.message;
            console.log("Error:", errorCode, errorMessage);
        });
});

document.getElementById("google-btn").addEventListener("click", () => {
    signinGoogle();
});