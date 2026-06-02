import { db } from "./firebase.js";
import {
    setDoc,
    doc
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

async function addUser(usernamei,name,pfp_url,emaili,uidi) {
    await setDoc(doc(db, "users", uidi), {
        pfp: pfp_url,
        fullName: name,
        username: usernamei,
        email: emaili,
        uid: uidi,
        access: "user",
        friends : ["none"]
    });
}

export {addUser};