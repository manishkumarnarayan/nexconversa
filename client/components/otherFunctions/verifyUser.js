import { auth } from "/client/firebase/firebase.js";
import { EmailAuthProvider, reauthenticateWithCredential } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";


async function verifyUser(){
    return new Promise((resolve, reject) => {
        const verificationContainer = document.getElementById("verification-container");
        verificationContainer.style.display = "flex";

    const cancelBtn = document.getElementById("cancel-btn");
    cancelBtn.addEventListener("click", () => {
        resolve(false);
    });
    const verificationBtn = document.getElementById('verification-btn')
    verificationBtn.addEventListener("click", () => {
        const password = document.getElementById("passwordVerification");
        const user = auth.currentUser;
        console.log(user.email, password.value)
        const credential = EmailAuthProvider.credential(user.email, password.value);
        reauthenticateWithCredential(user, credential).then(() => {
            resolve(true);
        }).catch((error) => {
            document.getElementById("error-box").textContent = "Invalid password";
            resolve(false);
        });
    });
    });
}

export { verifyUser }