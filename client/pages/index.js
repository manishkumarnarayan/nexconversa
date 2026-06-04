import { auth, db } from "/client/firebase/firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { collection, getDocs, doc } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { displayChats } from "/client/components/chat-list/displaychats.js";

document.addEventListener("DOMContentLoaded", () => {
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            alert("sign-in first");
            window.location.href = "/client/pages/loginpage/loginpage.html";
            return;
        }
        async function getProfilePic() {
            const querySnapshot = await getDocs(collection(db, "users"));
            querySnapshot.forEach((doc) => {
                if (doc.data().uid === user.uid){
                    document.getElementById("profile-pic").src = doc.data().pfp;     
                }
            }); 
        }
        getProfilePic();
        displayChats(user.uid);
        const chatlist = document.getElementById("chats-list")
        let selectedchat = null
        chatlist.addEventListener("click", (e) => {
            if (e.target.tagName === "LI") {
                selectedchat = e.target.innerHTML;
                document.getElementById("messages").innerHTML = selectedchat
                document.getElementById("messages").classList.add("show")
            }
            async function getMessages(chatname){
                const querySnapshot = await getDocs(collection(db, "chats"))
                let msg = null
                const getmid = (chatname) => {
                    querySnapshot.forEach((doc) => {
                        if (doc.data().name === chatname){
                            msg = doc.data().mid;
                        }
                    })
                }
                getmid(chatname)
                if(msg !== null){
                    async function getMsgData(mid){
                        const msgref = collection(db, "chats", String(mid), "messages")
                        const querySnapshot = await getDocs(msgref)
                        if(querySnapshot.empty){
                            document.getElementById("messages").innerHTML = "No messages"
                            return
                        }else{
                            querySnapshot.forEach((doc) => {
                                document.getElementById("messages").innerHTML += doc.data().message + "<br>"
                            })
                        }
                    }
                    getMsgData(msg)
                }
            }
            getMessages(selectedchat)
        })
        if(!selectedchat){
            document.getElementById("messages").insertAdjacentText = "Select a chat"
        }
    })
})
