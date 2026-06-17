import {getDoc} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

export async function displaynewmessage(msg, uid){
    if (msg.message.trim() == '') return
    console.log(msg);
    const msgbox = document.getElementById("msg-list")
    const isscroll = msgbox.scrollTop + msgbox.clientHeight >= msgbox.scrollHeight
    let issender = false
    const li = document.createElement("li")
    const chatbubble = document.createElement("div")
    chatbubble.setAttribute("class", "chatbubble")
    const senderName = document.createElement("div")
    senderName.setAttribute("id", "sender")
    const messageText = document.createElement("div")
    messageText.setAttribute("id", "message")
    const date = document.createElement("div")
    date.setAttribute("id", "date")
    const sender = await getDoc(msg.sender)
    if(sender.data().uid === uid){
        chatbubble.classList.add("sender")
        issender = true
    }
    senderName.innerHTML = sender.data().fullName
    messageText.innerHTML = msg.message
    date.innerHTML = new Date(msg.timestamp.toMillis()).toLocaleString()
    chatbubble.appendChild(senderName)
    chatbubble.appendChild(messageText)
    chatbubble.appendChild(date)
    li.appendChild(chatbubble)
    msgbox.appendChild(li)
    if (isscroll || issender) msgbox.scrollTo(0, msgbox.scrollHeight)
}
    