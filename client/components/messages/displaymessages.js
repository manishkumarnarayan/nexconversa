import { getmid } from "/client/components/messages/getmid.js";
import { getMessages } from "/client/components/messages/getmessages.js"

export async function displayMessages(selectedchat, uid) {
    if(selectedchat === null) return
    const mid = await getmid(selectedchat)
    const chats = await getMessages(mid)
    const msgbox = document.getElementById("msg-list")
    msgbox.innerHTML = ""
    chats.forEach((chat) => {
        const li = document.createElement("li")
        const chatbubble = document.createElement("div")
        chatbubble.setAttribute("class", "chatbubble")
        if(chat.sender === uid){
            chatbubble.classList.add("sender")
        }
        chatbubble.innerHTML = chat.message
        li.appendChild(chatbubble)
        msgbox.appendChild(li)
    })
    msgbox.scrollTo(0, msgbox.scrollHeight)
}