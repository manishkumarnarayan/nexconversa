import {getDoc} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

export async function displaynewmessage(msg, uid){
    const msgbox = document.getElementById("msg-list")
    const li = document.createElement("li")
    const chatbubble = document.createElement("div")
    chatbubble.setAttribute("class", "chatbubble")
    const sender = await getDoc(msg.sender)
    if(sender.data().uid === uid){
        chatbubble.classList.add("sender")
    }
    chatbubble.innerHTML = msg.message
    li.appendChild(chatbubble)
    msgbox.appendChild(li)
    msgbox.scrollTo(0, msgbox.scrollHeight)
}
    