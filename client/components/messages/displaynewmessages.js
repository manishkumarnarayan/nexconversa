export function displaynewmessage(msg, uid){
    const msgbox = document.getElementById("msg-list")
    const li = document.createElement("li")
    const chatbubble = document.createElement("div")
    chatbubble.setAttribute("class", "chatbubble")
    if(msg.sender === uid){
        chatbubble.classList.add("sender")
    }
    chatbubble.innerHTML = msg.message
    li.appendChild(chatbubble)
    msgbox.appendChild(li)
    msgbox.scrollTo(0, msgbox.scrollHeight)
}
    