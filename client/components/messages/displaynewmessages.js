import {getDoc} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

export async function displaynewmessage(msg, uid){
    if (msg.message.trim() == '') return
    const msgbox = document.getElementById("msg-list")
    const isscroll = msgbox.scrollTop + msgbox.clientHeight >= msgbox.scrollHeight
    let issender = false
    const li = document.createElement("li")
    const chatbubble = document.createElement("div")
    chatbubble.setAttribute("class", "chatbubble")
    const sender = await getDoc(msg.sender)
    if(sender.data().uid === uid){
        chatbubble.classList.add("sender")
        issender = true
    }
    chatbubble.innerHTML = msg.message
    li.appendChild(chatbubble)
    msgbox.appendChild(li)
    if (isscroll || issender) msgbox.scrollTo(0, msgbox.scrollHeight)
}
    