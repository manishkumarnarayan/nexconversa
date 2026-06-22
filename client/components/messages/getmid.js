import { db,auth } from "/client/firebase/firebase.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { getchatlist, getType, getName, dname } from "/client/components/chat-list/getchatlist.js";

const getmid = async (chatname) => {
    const chatlist = await getchatlist(auth.currentUser.uid)
    let chatn = ''
    for (const i of chatlist) {
        if (getType(i) == "private") {
            if (dname(i) == chatname) {
                chatn = getName(i)
                break
            }
        } else {
            if (getName(i) == chatname) {
                chatn = getName(i)
                break
            }
        }
    }
    const querySnapshot = await getDocs(query(collection(db, "chats"), where("name", "==", chatn)))
    if (querySnapshot.empty) {
        return null
    }
    return querySnapshot.docs[0].data().mid;
}

export { getmid }