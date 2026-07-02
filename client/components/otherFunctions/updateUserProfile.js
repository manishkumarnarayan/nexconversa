import { db, 
         auth } 
    from "/client/firebase/firebase.js";
import { doc, 
         updateDoc,
         Timestamp,
         query,
         where,
         getDocs,
         getDoc,
         arrayUnion,
         collection
        } 
    from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { verifyBeforeUpdateEmail,
        } 
    from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";

import {verifyUser} from "/client/components/otherFunctions/verifyUser.js"

async function updateUsername(uid, username){
    const forbiddenCharaters = [' ','@','#','$','%','^','&','*','(',')','-','+','=','{','}','[',']','|','\\','<','>',',','/', '?', '!']
    const hasForbiddenCharater = forbiddenCharaters.some((char) => username.includes(char))
    if(hasForbiddenCharater){
        document.getElementById('Msg').innerHTML = `Username can't have spaces or any special characters except dot ( . ) and underscore ( _ )!`
        document.getElementById('Msg').style.color = 'red'
        setTimeout(() => {
            document.getElementById('Msg').innerHTML = ""
        }, 10000)
        return
    }
    const userRef = doc(db, "users", uid)
    const usernameRef = doc( db, 'usernames', uid)
    const ref = query(collection(db, "users"), where("username", "==", username))
    const snapshot = await getDocs(ref)
    const usernameSnapshot = await getDoc(usernameRef)
    const oldUsername = usernameSnapshot.data().username
    const usernameInput = document.getElementById('username-input')
    document.getElementById('Msg').innerHTML = ""
    if(snapshot.empty){
        await updateDoc(userRef, {
            username: username,
            usernameChangeLogs: arrayUnion({
                oldUsername: oldUsername,
                newUsername: username,
                timestamp: Timestamp.now()
            })
        })
        await updateDoc(usernameRef, {
            username: username,
            logs: arrayUnion({
                oldUsername: oldUsername,
                newUsername: username,
                timestamp: Timestamp.now()
            })
        })
        usernameInput.placeholder = username
        document.getElementById('Msg').innerHTML = "Username updated successfully"
        document.getElementById('Msg').style.color = 'green'
        setTimeout(() => {
            document.getElementById('Msg').innerHTML = ""
        }, 2000)
    }
    else{
        document.getElementById('Msg').innerHTML = "Username already exists!"
        document.getElementById('Msg').style.color = 'red'
        setTimeout(() => {
            document.getElementById('Msg').innerHTML = ""
        }, 2000)
    }
}

async function updateFullName(uid, fullName){
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        fullName: fullName
    })
}

async function isEmailUpdated(email){
    console.log(email)
    let time = 60
    return new Promise((resolve, reject) => {
        const userRef = doc(db, "users", uid)
        const intervalId = setInterval(async () => {
            time -= 1
            document.getElementById("time").innerHTML = time
            if(time == 0){
                clearInterval(intervalId)
                resolve(false)
            }
            auth.currentUser.reload()
            console.log(auth.currentUser.email == email)
            if(auth.currentUser.email == email){
                clearInterval(intervalId)
                resolve(true)
            }
        }, 1000)
    })
}

async function updateUserEmail(uid, email){
    const userRef = doc(db, "users", uid)
    verifyUser().then(async (res)=>{
        if(res){
            console.log(res)
            await verifyBeforeUpdateEmail(
                auth.currentUser, 
                email
            )
            document.getElementById("verification-box").style.display = "none"
            document.getElementById("verification-email-timer").style.display = "flex"
            await isEmailUpdated(email).then(async (res) => {
                if(res){
                    console.log('heinnnn')
                    document.getElementById("verification-email-timer").style.display = "none"
                    document.getElementById("verification-box").style.display = "flex"
                    document.getElementById("time").innerHTML = ""
                    document.getElementById('verification-container').style.display = 'none'
                }
                else{
                    document.getElementById('Msg').innerHTML = "Email not updated"
                    document.getElementById('Msg').style.color = 'red'
                    setTimeout(() => {
                        document.getElementById('Msg').innerHTML = ""
                    }, 2000)
                }
            })
        }
    })
}

async function updateDob(uid, dob){
    let ts = Timestamp.fromDate(new Date(dob))
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
        dob: ts
    })
}

async function updatePfp(uid, pfp){
    return new Promise(async (resolve, reject)=>{
        let oldpfp = document.getElementById('profile-pic').src
        const userRef = doc(db, "users", uid)
        await updateDoc(userRef, {
            pfp: pfp,
            pfpchangelog: arrayUnion({
                oldpfp: oldpfp,
                newpfp: pfp,
                timestamp: Timestamp.now()
            })
        })
        resolve(pfp)
    })
}



export { updateUsername, updateFullName, updateUserEmail, updateDob, updatePfp }

