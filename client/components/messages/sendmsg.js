import { db } from "/client/firebase/firebase.js";
import { getmid } from "/client/components/messages/getmid.js";
import { collection, addDoc, doc} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

export async function sendmsg(msginput, user, selectedchat){
    if (msginput.trim() === "") return
    console.log( msginput)
    let mid = null
    mid = await getmid(selectedchat)
    const msgref = collection(db, "chats", String(mid), "messages")
    const senderref = doc(db, "users", String(user.uid))
    await addDoc(msgref, {
        message: msginput,
        sender: senderref,
        timestamp: new Date(),
    })
}