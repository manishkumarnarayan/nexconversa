import { db } from "/client/firebase/firebase.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";


async function getData(uid){
    const userRef = await getDocs(query(collection(db,'users'),where('uid','==',uid)))
    return userRef.docs[0].data()
}

export async function getfullName(uid) {
    const data = await getData(uid)
    return data.fullName
}