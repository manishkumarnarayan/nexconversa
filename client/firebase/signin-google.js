import { auth, db } from "firebase/firebase.js";
import {
    GoogleAuthProvider,
    signInWithPopup,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";

import {
    doc,
    setDoc,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

function generateUsername() {
    return Math.random().toString(36).slice(2, 12);
}

async function addUser(user) {
    const username = generateUsername();

    await setDoc(doc(db, "users", user.uid), {
        pfp: user.photoURL,
        fullName: user.displayName,
        username,
        email: user.email,
        uid: user.uid,
        access: "user",
        dob: null,
        friends: ["none"],
    });

    await setDoc(doc(db, "usernames", user.uid), {
        username,
    });
}

async function signinGoogle() {
    try {
        const provider = new GoogleAuthProvider();
        
        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        if (result._tokenResponse.isNewUser) {
            await addUser(user);
        }

        window.location.href = "/index.html";

    } catch (error) {
        console.error(error.code, error.message);
    }
}

export { signinGoogle };