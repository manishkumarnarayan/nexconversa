import { db, 
         auth } 
    from "/client/firebase/firebase.js";
import { doc, 
         updateDoc } 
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

async function updateEmail(uid, email){
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        email: email
    })
    await updateEmail(auth.currentUser, email)
}

async function updateDob(uid, dob){
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        dob: dob
    })
}

async function updatePfp(uid, pfp){
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        pfp: pfp
    })
}

export { updateUsername, updateFullName, updateEmail, updateDob, updatePfp }

