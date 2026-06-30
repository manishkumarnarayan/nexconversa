import { db } from "./firebase.js";
import {
    setDoc,
    doc,
    Timestamp
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

async function addUser(usernamei,name,pfp_url,emaili,uidi,dob) {
    let ts = Timestamp.fromDate(new Date(dob))
    await setDoc(doc(db, "users", uidi), {
        pfp: pfp_url,
        fullName: name,
        username: usernamei,
        email: emaili,
        uid: uidi,
        access: "user",
        friends : ["none"],
        dob : ts,
        timeJoined : Timestamp.now()
    });
    await setDoc(doc(db,'usernames',uidi),{
        username : usernamei
    })
}

export {addUser};