import { auth, db } from "/client/firebase/firebase.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";


async function getchats(uid){
    const querySnapshot = await getDocs(query(collection(db, "users"), where("uid", "==", uid)));
    return querySnapshot.docs[0].data().chats || [];
}

export {getchats};