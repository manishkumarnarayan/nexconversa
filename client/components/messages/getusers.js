import { db } from "/client/firebase/firebase.js";
import { collection, getDocs, query, where} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";


export async function getUsers(mid){
    const users = await getDocs(query(collection(db,'chats'),where('mid','==',mid)))
    return users.docs[0].data().members
}