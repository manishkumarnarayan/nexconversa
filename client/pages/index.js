import { auth, db } from "/client/firebase/firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { collection, getDocs, addDoc, query, where, onSnapshot, orderBy, doc} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { displayChats } from "/client/components/chat-list/displaychats.js";
import { getmid } from "/client/components/messages/getmid.js";
import { sendmsg } from "/client/components/messages/sendmsg.js";
import { displayMessages } from "/client/components/messages/displaymessages.js"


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
        let unsubscribe = null;
        chatlist.addEventListener("click", async(e) => {
            if (e.target.tagName !== "LI") return
            selectedchat = e.target.innerHTML;
            document.getElementById("msg-header").innerHTML = selectedchat
            if(unsubscribe){
                unsubscribe()
            }
            unsubscribe = onSnapshot(query(collection(db, 'chats', String(await getmid(selectedchat)), 'messages'), orderBy('timestamp', 'asc')), (snapshot) => {
                displayMessages(selectedchat, user.uid)
            })
        })
        const sendbtn = document.getElementById("send-btn")
        sendbtn.addEventListener("click", () => {
            const msginput = document.getElementById("msg-input").value
            if(selectedchat!==null){
                sendmsg(msginput, user, selectedchat)
                document.getElementById("msg-input").value = ""
            }
        })
    })
})
