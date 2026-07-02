import { auth, db } from "/firebase/firebase.js";
import {
    GoogleAuthProvider,
    signInWithRedirect,
    getRedirectResult,
    getAdditionalUserInfo,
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
        username: username,
    });
}

// Call this when the "Sign in with Google" button is clicked.
// It navigates the whole page to Google — it does NOT return a result directly.
function signinGoogle() {
    const provider = new GoogleAuthProvider();
    signInWithRedirect(auth, provider);
}

// Call this once, on every page load of the page(s) that can initiate sign-in
// (e.g. loginpage.js), BEFORE the user clicks anything. It checks whether the
// user just landed back on this page after completing the Google redirect flow.
async function handleRedirectResult() {
    try {
        const result = await getRedirectResult(auth);

        // If there's no pending redirect, result is null — that's the normal
        // case on a plain page load, not an error.
        if (!result) return;

        const user = result.user;
        const additionalInfo = getAdditionalUserInfo(result);

        if (additionalInfo?.isNewUser) {
            await addUser(user);
        }

        window.location.href = "/index.html";
    } catch (error) {
        console.error(error.code, error.message);
    }
}

export { signinGoogle, handleRedirectResult };