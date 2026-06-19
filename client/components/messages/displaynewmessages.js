import {getDoc} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

const userCache = {};

export function displaynewmessage(msg, uid){
    if (msg.message.trim() == '') return
    console.log(msg);
    const msgbox = document.getElementById("msg-list")
    const isscroll = msgbox.scrollTop + msgbox.clientHeight >= msgbox.scrollHeight
    const issender = msg.sender && msg.sender.id === uid
    
    const li = document.createElement("li")
    li.classList.add(issender ? "outgoing-msg" : "incoming-msg")
    
    const chatbubble = document.createElement("div")
    chatbubble.setAttribute("class", "chatbubble")
    if (issender) {
        chatbubble.classList.add("sender")
    }
    
    const messageText = document.createElement("div")
    messageText.setAttribute("class", "message-text")
    messageText.innerHTML = msg.message
    
    const date = document.createElement("div")
    date.setAttribute("class", "message-date")
    
    const msgDate = msg.timestamp ? new Date(msg.timestamp.toMillis()) : new Date()
    date.innerHTML = msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    
    if (!issender && msg.sender) {
        const senderName = document.createElement("div")
        senderName.setAttribute("class", "sender-name")
        chatbubble.appendChild(senderName)
        
        const senderId = msg.sender.id
        if (userCache[senderId]) {
            senderName.innerHTML = userCache[senderId]
        } else {
            senderName.innerHTML = "Loading..."
            getDoc(msg.sender).then((senderDoc) => {
                if (senderDoc.exists()) {
                    const fullName = senderDoc.data().fullName
                    userCache[senderId] = fullName
                    senderName.innerHTML = fullName
                } else {
                    senderName.innerHTML = "Unknown User"
                }
            }).catch((err) => {
                console.error("Error fetching sender details:", err)
                senderName.innerHTML = "Error"
            })
        }
    }
    
    chatbubble.appendChild(messageText)
    chatbubble.appendChild(date)
    li.appendChild(chatbubble)
    msgbox.appendChild(li)
    
    if (isscroll || issender) {
        setTimeout(() => {
            msgbox.scrollTo(0, msgbox.scrollHeight);
        }, 50);
    }
}
    