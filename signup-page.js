import { auth, db } from "./firebase.js";
import {
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithEmailAndPassword,
    deleteUser
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import {
    collection,
    addDoc,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { signinGoogle } from "./signin-google.js";

document.getElementById("signup-btn").addEventListener("click", () => {
    const username = document.getElementById("username").value;
    async function checkUsername(username) {
        const q = query(collection(db, "users"), where("username", "==", username));
        const querySnapshot = await getDocs(q);
        console.log(querySnapshot);
        console.log(querySnapshot.size > 0, querySnapshot.size != undefined);
        if (querySnapshot.size > 0) {
            alert("Username already exists");
            return;
        }
    }
    checkUsername(username);
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const fname = document.getElementById("fname").value;
    const lname = document.getElementById("lname").value;
    const fullName = fname + " " + lname;
    createUserWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            signInWithEmailAndPassword(auth, email, password)
                .then((userCredential) => {
                    const user = userCredential.user;
                    console.log("User created:", user);
                    addDoc(collection(db, "users"), {
                        pfp: "https://res.cloudinary.com/dluqa1ct0/image/upload/q_auto/f_auto/v1779180098/pfp_jcxqp6.jpg",
                        username: username,
                        email: email,
                        uid: user.uid,
                        fullName: fullName,
                        access: "user"
                    });
                    window.location.href = "./index.html";
                })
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