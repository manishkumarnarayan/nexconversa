import { auth } from "/client/firebase/firebase.js";
import {
    sendPasswordResetEmail,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";

document.getElementById("reset-pass-btn").addEventListener("click", async () => {
    const email = document.getElementById("email").value;
    sendPasswordResetEmail(auth, email)
    .then(() => {
        alert("Password reset email sent successfully");
    })
    .catch((error) => {
        alert(error.message);
    });
});
