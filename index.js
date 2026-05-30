import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
    onAuthStateChanged(auth, (user) => {
        console.log(user);
        if (!user) {
            console.log("User is signed out");
            window.location.href = "./loginpage/loginpage.html";
            return;
        }
        console.log(user.photoURL);
        async function getProfilePic() {
            const querySnapshot = await getDocs(collection(db, "users"));
            querySnapshot.forEach((doc) => {
                if (doc.data().uid === user.uid){
                    console.log(doc.data().pfp);
                    document.getElementById("profile-pic").src = doc.data().pfp;     
                }
            }); 
        }
        getProfilePic();
    });
})
