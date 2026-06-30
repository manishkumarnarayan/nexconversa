import { auth, db } from "./firebase.js";
import {
    GoogleAuthProvider,
    signInWithPopup,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import {
    setDoc,
    doc
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

async function addUser(user) {
    const username = () => {
        const len = 10;
        return Math.random().toString(36).substring(2, 2 + len);
    };
    const usernamee = username()
    await setDoc(doc(db, "users", user.uid), {
        pfp: user.photoURL,
        fullName: user.displayName,
        username: usernamee,
        email: user.email,
        uid: user.uid,
        access: "user",
        dob: null,
        friends : ["none"],
    });
    await setDoc(doc(db,'usernames',user.uid),{
        username : usernamee
    })
}

function signinGoogle(){
    const provider = new GoogleAuthProvider();
    const sign = signInWithPopup(auth, provider)
    .then((result) => {
        const user = result.user;
        if (result._tokenResponse.isNewUser){
            addUser(user);
        }
        else{
            setTimeout(() => {
                window.location.href = "client/pages/index.html";
            }, 1000);
        }
    })
    .catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;
        console.log("Error:", errorCode, errorMessage);
    });
}

export { signinGoogle };
