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

async function addUser(user,pfp_url) {
    const username = () => {
        const len = 6;
        return Math.random().toString(36).substring(2, 2 + len);
    };
    await addDoc(collection(db, "users"), {
        pfp: pfp_url,
        fullName: user.displayName,
        username: username(),
        email: user.email,
        uid: user.uid,
        access: "user"
    });
}

function signinGoogle(){
    const provider = new GoogleAuthProvider();
    const sign = signInWithPopup(auth, provider)
    .then((result) => {
        const user = result.user;
        console.log("User logged in:", user);
        if (result._tokenResponse.isNewUser){
            addUser(user,user.photoURL);
        }
        window.location.href = "./index.html";
    })
    .catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;
        console.log("Error:", errorCode, errorMessage);
    });
}

export { signinGoogle };
