import { auth } from "/client/firebase/firebase.js";
import { getchatlist, getType, getName, dname, getmidchatlist } from "/client/components/chat-list/getchatlist.js";

const getmid = async (chatname) => {
    const chatlist = await getchatlist(auth.currentUser.uid)
    let chatn = ''
    for (const i of chatlist) {
        if (getType(i) == "private") {
            if (dname(i) == chatname) {
                chatn = i
                break
            }
        } else {
            if (getName(i) == chatname) {
                chatn = i
                break
            }
        }

    }
    return getmidchatlist(chatn)
}

export { getmid }