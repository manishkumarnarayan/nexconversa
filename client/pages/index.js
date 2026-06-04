import { auth, db } from "/client/firebase/firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { collection, getDocs, addDoc, query, where } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { displayChats } from "/client/components/chat-list/displaychats.js";
import { getmid } from "/client/components/messages/getmid.js";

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
                document.getElementById("msg-header").innerHTML = selectedchat
            }
            async function getMessages(chatname){
                let mid = null
                mid = getmid(chatname)
                if(mid !== null){
                    async function getMsgData(mid){
                        const msgref = collection(db, "chats", String(mid), "messages")
                        const querySnapshot = await getDocs(msgref)
                        let chats = []
                        if(querySnapshot.empty){
                            document.getElementById("msg-box").innerHTML = "No messages"
                            return null
                        }else{
                            querySnapshot.forEach((doc) => {
                                chats.push(doc.data().message)
                            })
                        }
                        return chats
                    }
                    let chats = getMsgData(mid)
                }
            }
            getMessages(selectedchat)
        })
        const sendbtn = document.getElementById("send-btn")
        sendbtn.addEventListener("click", () => {
            const msginput = document.getElementById("msg-input").value
            console.log(msginput)
            let mid = null
            if(selectedchat!==null){
                async function sendmsg(msginput, user, mid){
                    mid = await getmid(selectedchat)
                    console.log(mid)
                    const msgref = collection(db, "chats", String(mid), "messages")
                    await addDoc(msgref, {
                        message: msginput,
                        sender: user.uid,
                        timestamp: Date.now(),
                    })
                }
                sendmsg(msginput, user, mid)
            }
        })
    })
})
