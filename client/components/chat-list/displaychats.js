import { getchatlist } from "./getchatlist.js";

function getType(name){
    return name.slice(
        name.indexOf('@^^#')+4,
        name.lastIndexOf('@^^#')
    ).trim()
}

function getName(name){
    return name.slice(0,name.indexOf('@^^#')).trim()
}

function dname(name) {
    return name.slice(
        name.indexOf('###dname###')+String('###dname###').length,
        name.lastIndexOf('###dname###')
    ).trim()
}
async function displayChats(uid){
    const chatsList = document.getElementById("chats-list");
    if (!chatsList) return;
    chatsList.innerHTML = "";
    const chats = await getchatlist(uid)
    chats.forEach((i)=>{
        const liref = document.createElement('li')
        let name = getName(i)
        if (getType(i) == 'private') {
            name = dname(i)
        }
        liref.innerHTML = name
        chatsList.appendChild(liref)
    })
}

export {displayChats};