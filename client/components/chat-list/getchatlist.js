import { db } from "/client/firebase/firebase.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { getchats } from "/client/components/chat-list/getchats.js";
import { getfullName } from "/client/components/otherFunctions/getUserData.js";

export function getType(name){
    return name.slice(
        name.indexOf('@^^#')+4,
        name.lastIndexOf('@^^#')
    ).trim()
}

export function getName(name){
    return name.slice(0,name.indexOf('@^^#')).trim()
}

export function dname(name) {
    return name.slice(
        name.indexOf('###dname###')+String('###dname###').length,
        name.lastIndexOf('###dname###')
    ).trim()
}

export function getmidchatlist(name){
    return name.slice(
        name.indexOf('##mid##')+String('##mid##').length,
        name.lastIndexOf('##mid##')
    ).trim()
}

async function getchatlist(uid){
    const chats = await getchats(uid)
    const chatlist = await Promise.all(
        chats.map(async (chatss) => {
            const chatSnapshot = await getDocs(
                query(collection(db, "chats"), where("mid", "==", chatss))
            );

            const chatData = chatSnapshot.docs[0].data();

            let chatName = chatData.name + "@^^#" + chatData.type + "@^^#";

            if (chatData.type=='private') {
                const memberSnap = await getDocs(query(collection(db, "chats", chatData.mid, 'members'),where('uid','!=',uid)));
                const memName = await getfullName(memberSnap.docs[0].data().uid)
                chatName += '###dname###' + memName + '###dname###'
            }
            
            return chatName+`##mid## ${chatss} ##mid##`;
        })
    );
    return chatlist;
}


export {getchatlist};