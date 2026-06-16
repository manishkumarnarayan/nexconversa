import {db} from "/client/firebase/firebase.js";
import {collection, setDoc, doc, getDoc} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { getmid } from "/client/components/chat/getmid.js";


const addBtn = document.getElementById("add-btn");
addBtn.addEventListener("click", async () => {
    const mid = getmid();
});
