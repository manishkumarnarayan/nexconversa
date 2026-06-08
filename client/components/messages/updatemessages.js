import { db } from "/client/firebase/firebase.js";
import { collection, getDocs ,orderBy,query, onSnapshot} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { getmid } from "/client/components/messages/getmid.js";

export async function updateMessages(selectedchat){
    const mid = await getmid(selectedchat)
    const msgref = collection(db, "chats", String(mid), "messages");
    onSnapshot(msgref, () => {
        displayMessages(selectedchat);
    })
}