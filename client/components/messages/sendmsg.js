import { db } from "/client/firebase/firebase.js";
import { getmid } from "/client/components/messages/getmid.js";
import { collection, getDocs, addDoc, query, where} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

export async function sendmsg(msginput, user, selectedchat){
    let mid = null
    mid = await getmid(selectedchat)
    const querySnapshot = await getDocs(query(collection(db, "users"), where("uid", "==", user.uid)))
    if (querySnapshot.empty) {
        return null
    }
    const username = querySnapshot.docs[0].data().username
    const name = querySnapshot.docs[0].data().fullName
    const msgref = collection(db, "chats", String(mid), "messages")
    await addDoc(msgref, {
        message: msginput,
        sender: user.uid,
        timestamp: new Date(),
        sender_username: username,
        sender_name: name
    })
}