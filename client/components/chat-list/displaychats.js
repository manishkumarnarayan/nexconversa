import { db } from "/client/firebase/firebase.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { getchats } from "/client/components/chat-list/getchats.js";


async function displayChats(uid){
    const chatsList = document.getElementById("chats-list");
    if (!chatsList) return;
    chatsList.innerHTML = "";
    const chatSnapshot = await getDocs(collection(db, "chats"));
    const chats = await getchats(uid);
    chats.forEach((chatss) => {
        const chat = document.createElement("li");
        chatSnapshot.forEach((doc) => {
            if(doc.data().mid === chatss){
                chat.textContent = doc.data().name;
            }
        })
        chatsList.appendChild(chat);
    });
}

export {displayChats};