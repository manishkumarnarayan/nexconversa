import { db } from "/client/firebase/firebase.js";
import { getmid } from "/client/components/messages/getmid.js";
import { collection, addDoc, doc, updateDoc } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

export async function sendmsg(msginput, user, selectedchat){
    if (msginput.trim() === "") return;
    let mid = null;
    mid = await getmid(selectedchat);
    if (!mid) return;
    
    const msgref = collection(db, "chats", String(mid), "messages");
    const senderref = doc(db, "users", String(user.uid));
    
    // 1. Add the message document
    await addDoc(msgref, {
        message: msginput,
        sender: senderref,
        timestamp: new Date(),
    });
    
    // 2. Update the parent chat document's lastMessage metadata
    const chatRef = doc(db, "chats", String(mid));
    await updateDoc(chatRef, {
        lastMessage: {
            sender: senderref,
            message: msginput,
            timestamp: new Date()
        }
    });
}