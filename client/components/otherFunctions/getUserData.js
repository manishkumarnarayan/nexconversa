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

export async function getUsername(uid) {
    const data = await getData(uid)
    return data.username
}

export async function getPfp(uid) {
    const data = await getData(uid)
    return data.pfp
}

export async function getEmail(uid) {
    const data = await getData(uid)
    return data.email
}

export function getDateFromTimestamp(timestamp) {
    let month = timestamp.toDate().getMonth()+1
    let date = timestamp.toDate().getDate()
    if(month<10){
        month = "0" + month
    }
    if(date<10){
        date = "0" + date
    }
    let year = timestamp.toDate().getFullYear()
    return year + "-" + month + "-" + date
}

export async function getDob(uid) {
    const data = await getData(uid)
    if (data.dob==null) {
        return null
    }
    return getDateFromTimestamp(data.dob)
}