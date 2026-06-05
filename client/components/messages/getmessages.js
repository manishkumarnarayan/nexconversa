import { db } from "/client/firebase/firebase.js";
import { getmid } from "/client/components/messages/getmid.js";
import { collection, getDocs ,orderBy,query} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

export async function getMessages(mid) {

    if (!mid) return;

    const msgref = collection(db, "chats", String(mid), "messages");
    const querySnapshot = await getDocs(query(msgref, orderBy("timestamp")));

    let chats = [];
    
    querySnapshot.forEach((doc) => {
        chats.push(doc.data());
    });
    return chats;
}