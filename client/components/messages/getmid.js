import { db } from "/client/firebase/firebase.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

const getmid = async (chatname) => {
    const querySnapshot = await getDocs(query(collection(db, "chats"), where("name", "==", chatname)))
    if (querySnapshot.empty) {
        return null
    }
    return querySnapshot.docs[0].data().mid;
}

export { getmid }