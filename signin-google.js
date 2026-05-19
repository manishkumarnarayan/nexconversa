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

function signinGoogle(){
    const provider = new GoogleAuthProvider();
    signInWithPopup(auth, provider)
        .then((result) => {
            const user = result.user;
            console.log("User logged in:", user);
            const username = () => {
                const len = 6;
                return Math.random().toString(36).substring(2, 2 + len);
            };
            async function addUser() {
                await addDoc(collection(db, "users"), {
                pfp: "https://res.cloudinary.com/dluqa1ct0/image/upload/q_auto/f_auto/v1779180098/pfp_jcxqp6.jpg",
                fullName: user.displayName,
                username: username(),
                email: user.email,
                uid: user.uid,
                access: "user"
            });
            window.location.href = "./index.html";
            }
            addUser();
        })
        .catch((error) => {
            const errorCode = error.code;
            const errorMessage = error.message;
            console.log("Error:", errorCode, errorMessage);
        });
}

export { signinGoogle };
