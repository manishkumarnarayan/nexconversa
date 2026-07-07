import { getchatlist, getmidchatlist} from "./getchatlist.js";
import { db } from "/firebase/firebase.js";
import { collection, onSnapshot, query, where } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { getchats } from "./getchats.js";

let unsubscribeChats = null;
let currentUid = null;
let currentPrefix = '';

function getType(name){
    return name.slice(
        name.indexOf('@^^#')+4,
        name.lastIndexOf('@^^#')
    ).trim();
}

function getName(name){
    return name.slice(0,name.indexOf('@^^#')).trim();
}

function dname(name) {
    return name.slice(
        name.indexOf('###dname###')+String('###dname###').length,
        name.lastIndexOf('###dname###')
    ).trim();
}

async function displayChats(uid, prefix=''){
    currentUid = uid;
    currentPrefix = prefix;

    // Unsubscribe from any previous query listener
    if (unsubscribeChats) {
        unsubscribeChats();
        unsubscribeChats = null;
    }

    const chatsList = document.getElementById("chats-list");
    if (!chatsList) return;

    const chatMids = await getchats(uid);
    if (!chatMids || chatMids.length === 0) {
        chatsList.innerHTML = "";
        return;
    }
    if(chatMids.length){
        document.getElementById("tempmsg").style.display = "none";
    }
    // Since Firebase 'in' queries allow up to 30 items:
    const q = query(collection(db, "chats"), where("mid", "in", chatMids));

    // Listen in real-time to changes in all chat documents
    unsubscribeChats = onSnapshot(q, async (snapshot) => {
        try {
            const chats = await getchatlist(uid);
            chatsList.innerHTML = "";
            const lenPrefix = currentPrefix.length;
            let mid
            chats.forEach((i)=>{
                mid = getmidchatlist(i)
                const liref = document.createElement('li');
                let name = getName(i);
                if (getType(i) == 'private') {
                    name = dname(i);
                }
                if(name.toLowerCase().startsWith(currentPrefix.toLowerCase()) || lenPrefix == 0){
                    liref.innerHTML = name;
                    liref.setAttribute('mid',mid)
                    chatsList.appendChild(liref);
                }
            });
        } catch (e) {
            console.error("Error in displayChats real-time listener:", e);
        }
    }, (error) => {
        console.error("onSnapshot error in displayChats:", error);
    });
}

export { displayChats };