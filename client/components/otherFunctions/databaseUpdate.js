import {db,auth} from "/firebase/firebase.js"
import {updateDoc,getDoc,doc,getDocs, query, collection, where, setDoc} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

async function updateemail(){
    const user = auth.currentUser;
    const userRef = doc(db, "users", user.uid)
    const userReff = query(collection(db, "users"), where("uid", "==", user.uid))
    const userS = await getDocs(userReff)
    const userData = userS.docs[0].data()
    const email = userData.email
    if (email != user.email) {
        await updateDoc(userRef, {
            email: user.email
        })
    }
}

async function updateUsername(){
    const user = auth.currentUser;
    const userRef = doc(db, "usernames", user.uid);
    const userS = await getDoc(userRef);
    if (!userS.exists()) {
        await setDoc(userRef, {
            username: user.displayName
        })
    }
} 

async function getusersettings(){
    const user = auth.currentUser;
    const userRef = doc(db, "settings", user.uid)
    let userS = await getDoc(userRef);
    if (!userS.exists()) {
        await setDoc(userRef, {
            mainColor: "rgba(0, 0, 0, 0.5)"
        })
        userS = await getDoc(userRef);
    }
    const userData = userS.data();
    return userData;
}   
export {updateemail,updateUsername,getusersettings}