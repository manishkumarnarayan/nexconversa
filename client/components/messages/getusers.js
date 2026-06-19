import { db } from "/client/firebase/firebase.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

export async function getUsers(mid){
    const membersSnapshot = await getDocs(collection(db, 'chats', mid, 'members'));
    return membersSnapshot.docs.map(doc => doc.data().uid);
}