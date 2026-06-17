import {getDoc} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

const userCache = {};

export function displaynewmessage(msg, uid){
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
    
    if (msg.sender && msg.sender.id === uid) {
        chatbubble.classList.add("sender")
        issender = true
    }
    
    messageText.innerHTML = msg.message
    
    const msgDate = msg.timestamp ? new Date(msg.timestamp.toMillis()) : new Date();
    date.innerHTML = msgDate.toLocaleString()
    
    chatbubble.appendChild(senderName)
    chatbubble.appendChild(messageText)
    chatbubble.appendChild(date)
    li.appendChild(chatbubble)
    msgbox.appendChild(li)
    
    if (msg.sender) {
        const senderId = msg.sender.id;
        if (userCache[senderId]) {
            senderName.innerHTML = userCache[senderId];
        } else {
            senderName.innerHTML = "Loading...";
            getDoc(msg.sender).then((senderDoc) => {
                if (senderDoc.exists()) {
                    const fullName = senderDoc.data().fullName;
                    userCache[senderId] = fullName;
                    senderName.innerHTML = fullName;
                } else {
                    senderName.innerHTML = "Unknown User";
                }
            }).catch((err) => {
                console.error("Error fetching sender details:", err);
                senderName.innerHTML = "Error";
            });
        }
    }
    
    if (isscroll || issender) {
        setTimeout(() => {
            msgbox.scrollTo(0, msgbox.scrollHeight);
        }, 50);
    }
}
    