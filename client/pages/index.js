import { auth, db } from "/client/firebase/firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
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
    });
})
