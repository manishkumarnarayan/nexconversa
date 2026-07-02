import { auth , db } from "/firebase/firebase.js";
import {
    signInWithEmailAndPassword,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { signinGoogle, handleRedirectResult } from "/firebase/signin-google.js";

document.getElementById("login-btn").addEventListener("click", () => {
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    signInWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            console.log("User logged in:", user);
            setTimeout(() => {
                window.location.href = "/index.html";
            }, 1000);
        })
        .catch((error) => {
            const errorCode = error.code;
            const errorMessage = error.message;
            console.log("Error:", errorCode, errorMessage);
        });
});

handleRedirectResult()
document.getElementById("google-btn").addEventListener("click", () => {
    signinGoogle();
});
