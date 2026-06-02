import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            console.log("User is signed out");
            window.location.href = "./loginpage/loginpage.html";
            return;
        }
        const querySnapshot = await getDocs(collection(db, "users"));
        const chatSnapshot = await getDocs(collection(db, "chats"));
        async function getProfilePic() {
            querySnapshot.forEach((doc) => {
                if (doc.data().uid === user.uid){
                    document.getElementById("profile-pic").src = doc.data().pfp;     
                }
            }); 
        }
        getProfilePic();
        async function getchats(){
            let chats;
            querySnapshot.forEach((doc) => {
                if (doc.data().uid === user.uid){
                    chats = doc.data().chats;
                }
            });
            return chats;
        }
        async function displayChats(){
            const chats = await getchats();
            chats.forEach((chatss) => {
                const chatsList = document.getElementById("chats-list");
                const chat = document.createElement("li");
                chatSnapshot.forEach((doc) => {
                    if(doc.data().mid === chatss){
                        chat.textContent = doc.data().name;
                    }
                })
                chatsList.appendChild(chat);
            });
        }
        displayChats();
    });
})
