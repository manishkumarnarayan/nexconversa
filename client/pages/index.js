import { auth, db } from "/client/firebase/firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { collection, getDocs, query, onSnapshot, orderBy, where} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { displayChats } from "/client/components/chat-list/displaychats.js";
import { getmid } from "/client/components/messages/getmid.js";
import { sendmsg } from "/client/components/messages/sendmsg.js";
import { displaynewmessage } from "/client/components/messages/displaynewmessages.js"

document.addEventListener("DOMContentLoaded", () => {
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            alert("sign-in first");
            window.location.href = "/client/pages/loginpage/loginpage.html";
            return;
        }
        const pfp = (await getDocs(query(collection(db, "users"), where("uid", "==", user.uid)))).docs[0].data().pfp
        document.getElementById("profile-pic").src = pfp;
        displayChats(user.uid);
        const chatlist = document.getElementById("chats-list")
        const centerScreen = document.querySelector(".center-screen")
        const backBtn = document.getElementById("back-btn")
        let selectedchat = null
        let unsubscribe = null;

        chatlist.addEventListener("click", async(e) => {
            if (e.target.tagName !== "LI") return
            selectedchat = e.target.innerHTML;
            let chat = document.querySelectorAll("#chat-name")
            chat.forEach((chat) => {
                chat.innerHTML = selectedchat;
            })
            document.getElementById("msg-list").innerHTML = "";
            if (centerScreen) {
                centerScreen.classList.add("show-messages");
            }

            if(unsubscribe){
                unsubscribe()
            }
            unsubscribe = onSnapshot(query(collection(db, 'chats', String(await getmid(selectedchat)), 'messages'), orderBy('timestamp', 'asc')), (snapshot) => {
                snapshot.docChanges().forEach((change) => {
                    if(change.type === "added"){
                        displaynewmessage(change.doc.data(), user.uid)
                    }
                })
            })
            document.getElementById("temp").remove();
            document.getElementById("msg-header").classList.add("show");
            document.getElementById("msg-input-bar").classList.add("show");
        })

        if (backBtn && centerScreen) {
            backBtn.addEventListener("click", () => {
                centerScreen.classList.remove("show-messages");
            });
        }

        const sendbtn = document.getElementById("send-btn")
        sendbtn.addEventListener("click", () => {
            const msginput = document.getElementById("msg-input").value
            if(selectedchat!==null){
                sendmsg(msginput, user, selectedchat)
                document.getElementById("msg-input").value = ""
            }
        })
        document.getElementById("msg-input").addEventListener("keypress", (e) => {
            if(e.key === "Enter"){
                const msginput = document.getElementById("msg-input").value
                if(selectedchat!==null){
                    sendmsg(msginput, user, selectedchat)
                    document.getElementById("msg-input").value = ""
                }
            }
        })
        const chatname = document.getElementById("chat-name")
        const chatsettingmenu = document.getElementById("chat-setting-menu")
        let overName = false;
        let overMenu = false;

        chatname.addEventListener("mouseenter", () => {
            overName = true;
            chatsettingmenu.style.display = "grid";
        });

        chatname.addEventListener("mouseleave", () => {
            overName = false;

            setTimeout(() => {
                if (!overName && !overMenu) {
                    chatsettingmenu.style.display = "none";
                }
            }, 100);
        });
        chatsettingmenu.addEventListener("mouseenter", () => {
            overMenu = true;
        });
        
        chatsettingmenu.addEventListener("mouseleave", () => {
            overMenu = false;
            
            if (!overName) {
                chatsettingmenu.style.display = "none";
            }
        });
        console.log(document.getElementById("members").parentElement)
    })
})
