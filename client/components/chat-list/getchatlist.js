import { db } from "/client/firebase/firebase.js";
import { collection, getDocs, getDoc, doc, query, where } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { getchats } from "/client/components/chat-list/getchats.js";
import { getfullName } from "/client/components/otherFunctions/getUserData.js";

export function getType(name){
    return name.slice(
        name.indexOf('@^^#')+4,
        name.lastIndexOf('@^^#')
    ).trim();
}

export function getName(name){
    return name.slice(0,name.indexOf('@^^#')).trim();
}

export function dname(name) {
    return name.slice(
        name.indexOf('###dname###')+String('###dname###').length,
        name.lastIndexOf('###dname###')
    ).trim();
}

export function getmidchatlist(name){
    return name.slice(
        name.indexOf('##mid##')+String('##mid##').length,
        name.lastIndexOf('##mid##')
    ).trim();
}

async function getchatlist(uid){
    const chats = await getchats(uid);
    if (!chats || chats.length === 0) return [];
    
    // Fetch all chat details
    const chatDocs = [];
    for (const chatss of chats) {
        try {
            const chatSnapshot = await getDoc(doc(db, "chats", chatss));
            if (chatSnapshot.exists()) {
                chatDocs.push(chatSnapshot.data());
            }
        } catch (e) {
            console.error("Error fetching chat doc", chatss, e);
        }
    }

    // Sort by lastMessage.timestamp descending
    chatDocs.sort((a, b) => {
        const getTimestamp = (chat) => {
            if (chat.lastMessage && chat.lastMessage.timestamp) {
                return chat.lastMessage.timestamp.toMillis ? chat.lastMessage.timestamp.toMillis() : new Date(chat.lastMessage.timestamp).getTime();
            }
            if (chat.createdAt) {
                return chat.createdAt.toMillis ? chat.createdAt.toMillis() : new Date(chat.createdAt).getTime();
            }
            return 0;
        };
        return getTimestamp(b) - getTimestamp(a);
    });

    const chatlist = await Promise.all(
        chatDocs.map(async (chatData) => {
            let chatName = chatData.name + "@^^#" + chatData.type + "@^^#";

            if (chatData.type == 'private') {
                const memberSnap = await getDocs(query(collection(db, "chats", chatData.mid, 'members'), where('uid', '!=', uid)));
                if (!memberSnap.empty) {
                    const memName = await getfullName(memberSnap.docs[0].data().uid);
                    chatName += '###dname###' + memName + '###dname###';
                } else {
                    chatName += '###dname###Deleted User###dname###';
                }
            }
            
            return chatName + `##mid## ${chatData.mid} ##mid##`;
        })
    );
    return chatlist;
}

export { getchatlist };