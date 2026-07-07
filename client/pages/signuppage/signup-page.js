import { auth, db } from "/firebase/firebase.js";
import {
    createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";

import {
    collection,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

import { signinGoogle } from "/firebase/signin-google.js";
import { addUser } from "/firebase/adduserintodb.js";

const usernameInput = document.getElementById("username");

usernameInput.addEventListener("input", () => {
    usernameInput.value = usernameInput.value.toLowerCase();
});

async function checkUsername(username) {
    if (username.trim() === "") {
        return false;
    }

    const q = query(
        collection(db, "usernames"),
        where("username", "==", username)
    );

    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
        usernameInput.style.borderColor = "red";
        return true;
    }

    usernameInput.style.borderColor = "green";
    return false;
}

document.getElementById("signup-btn").addEventListener("click", async () => {
    try {
        const username = usernameInput.value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const fullName = document.getElementById("name").value.trim();
        const dob = document.getElementById("dob").value;
        const usernameExists = await checkUsername(username);
        if (fullName.trim() === "" || email.trim() === "" || password.trim() === "" || dob.trim() === "") {
            alert("Please fill all the fields.");
            return;
        }
        if (usernameExists) {
            alert("Username already exists.");
            return;
        }

        const userCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        const user = userCredential.user;

        await addUser(
            username,
            fullName,
            "https://res.cloudinary.com/dluqa1ct0/image/upload/q_auto/f_auto/v1779180098/pfp_jcxqp6.jpg",
            email,
            user.uid,
            dob
        );

        window.location.href = "/index.html";

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});

document.getElementById("google-btn").addEventListener("click", () => {
    signinGoogle();
});