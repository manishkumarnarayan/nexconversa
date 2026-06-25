import { db, 
         auth } 
    from "/client/firebase/firebase.js";
import { doc, 
         updateDoc,
         Timestamp
        } 
    from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { updateEmail } 
    from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";

async function updateUsername(uid, username){
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        username: username
    })
}

async function updateFullName(uid, fullName){
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        fullName: fullName
    })
}

async function updateUserEmail(uid, email){
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        email: email
    })
    await updateEmail(auth.currentUser, email)
}

async function updateDob(uid, dob){
    let ts = Timestamp.fromDate(new Date(dob))
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        dob: ts
    })
}

async function updatePfp(uid, pfp){
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        pfp: pfp
    })
}

export { updateUsername, updateFullName, updateUserEmail, updateDob, updatePfp }

