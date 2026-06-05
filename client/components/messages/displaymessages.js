import { getmid } from "/client/components/messages/getmid.js";
import { getMessages } from "/client/components/messages/getmessages.js"

export async function displayMessages(selectedchat) {
    const mid = await getmid(selectedchat)
    const chats = await getMessages(mid)
    const msgbox = document.getElementById("msg-list")
    msgbox.innerHTML = ""
    chats.forEach((chat) => {
        const li = document.createElement("li")
        li.innerHTML = chat.message
        msgbox.appendChild(li)
    })
}  