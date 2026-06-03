import { auth, db } from "/client/firebase/firebase.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";


async function getchats(uid){
    const querySnapshot = await getDocs(collection(db, "users"));
    let chats = [];
    querySnapshot.forEach((doc) => {
        if (doc.data().uid === uid){
            chats = doc.data().chats || [];
        }
    });
    return chats;
}

export {getchats};