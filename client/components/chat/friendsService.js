import { db } from "/client/firebase/firebase.js";
import { 
    collection, 
    doc, 
    getDoc, 
    getDocs, 
    query, 
    where, 
    writeBatch, 
    serverTimestamp, 
    arrayUnion,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { displayChats } from "/client/components/chat-list/displaychats.js";
import { getmid } from "/client/components/messages/getmid.js";


// Send a friend request to a target user by username
export async function sendFriendRequest(currentUserData, targetUsername, message) {
    if (!targetUsername) {
        throw new Error("Please enter a username.");
    }
    if (targetUsername === currentUserData.username) {
        throw new Error("You cannot add yourself as a friend.");
    }

    // 1. Find the target user by username
    const userQuery = query(collection(db, "users"), where("username", "==", targetUsername));
    const querySnapshot = await getDocs(userQuery);

    if (querySnapshot.empty) {
        throw new Error("User not found.");
    }

    const targetUserDoc = querySnapshot.docs[0];
    const targetUserData = targetUserDoc.data();
    const targetUid = targetUserData.uid;

    // 2. Check if they are already friends
    const friendDocRef = doc(db, "users", currentUserData.uid, "friends", targetUid);
    const friendDocSnap = await getDoc(friendDocRef);
    if (friendDocSnap.exists() && friendDocSnap.data().reqStatus === "accepted") {
        throw new Error("You are already friends with this user.");
    }

    // 3. Check if target user has already sent a request to current user
    const currentUserReqRef = doc(db, "users", currentUserData.uid, "friends", "req");
    const currentUserReqSnap = await getDoc(currentUserReqRef);
    if (currentUserReqSnap.exists()) {
        const incoming = currentUserReqSnap.data().incomingRequests || [];
        if (incoming.some(req => req.uid === targetUid)) {
            throw new Error("This user has already sent you a friend request. Check your Requests tab!");
        }
    }

    // 4. Check if current user has already sent a pending request to target user
    const targetUserReqRef = doc(db, "users", targetUid, "friends", "req");
    const targetUserReqSnap = await getDoc(targetUserReqRef);
    if (targetUserReqSnap.exists()) {
        const incoming = targetUserReqSnap.data().incomingRequests || [];
        if (incoming.some(req => req.uid === currentUserData.uid)) {
            throw new Error("Friend request already sent and is pending.");
        }
    }

    const batch = writeBatch(db);

    // 5. Add request to target user's incoming requests document: users/{targetUid}/friends/req
    const newIncomingRequest = {
        uid: currentUserData.uid,
        username: currentUserData.username,
        fullName: currentUserData.fullName,
        message: message || "Hey! I'd like to add you as a friend.",
        timestamp: new Date().toISOString()
    };
    batch.set(targetUserReqRef, {
        incomingRequests: arrayUnion(newIncomingRequest)
    }, { merge: true });

    // 6. Add request to current user's past sent requests log: users/{currentUser.uid}/friends/pastReqsent
    const targetSentLogRef = doc(db, "users", currentUserData.uid, "friends", "pastReqsent");
    const newSentRequestLog = {
        uid: targetUid,
        username: targetUserData.username,
        fullName: targetUserData.fullName,
        status: "pending",
        message: message || "Hey! I'd like to add you as a friend.",
        timestamp: new Date().toISOString()
    };
    batch.set(targetSentLogRef, {
        history: arrayUnion(newSentRequestLog)
    }, { merge: true });

    await batch.commit();
}

// Accept a friend request
export async function acceptFriendRequest(currentUserData, requesterData) {
    const batch = writeBatch(db);

    const now = new Date().toISOString();

    // 1. Add requester as friend in current user's friends list
    const curUserFriendRef = doc(db, "users", currentUserData.uid, "friends", requesterData.uid);
    batch.set(curUserFriendRef, {
        uid: requesterData.uid,
        reqStatus: "accepted",
        addAsFriends: now
    });

    // 2. Add current user as friend in requester's friends list
    const requesterFriendRef = doc(db, "users", requesterData.uid, "friends", currentUserData.uid);
    batch.set(requesterFriendRef, {
        uid: currentUserData.uid,
        reqStatus: "accepted",
        addAsFriends: now
    });

    // 3. Remove from current user's pending incoming requests
    const curUserReqRef = doc(db, "users", currentUserData.uid, "friends", "req");
    const curUserReqSnap = await getDoc(curUserReqRef);
    if (curUserReqSnap.exists()) {
        const incoming = curUserReqSnap.data().incomingRequests || [];
        const filteredIncoming = incoming.filter(req => req.uid !== requesterData.uid);
        batch.set(curUserReqRef, { incomingRequests: filteredIncoming });
    }

    // 4. Add to current user's past received request log
    const curUserPastReqRef = doc(db, "users", currentUserData.uid, "friends", "pastReq");
    const newPastReqLog = {
        uid: requesterData.uid,
        username: requesterData.username,
        fullName: requesterData.fullName,
        status: "accepted",
        timestamp: now
    };
    batch.set(curUserPastReqRef, {
        history: arrayUnion(newPastReqLog)
    }, { merge: true });

    // 5. Update requester's past sent requests status to accepted
    const requesterSentLogRef = doc(db, "users", requesterData.uid, "friends", "pastReqsent");
    const requesterSentLogSnap = await getDoc(requesterSentLogRef);
    if (requesterSentLogSnap.exists()) {
        const history = requesterSentLogSnap.data().history || [];
        const updatedHistory = history.map(req => {
            if (req.uid === currentUserData.uid && req.status === "pending") {
                return { ...req, status: "accepted" };
            }
            return req;
        });
        batch.set(requesterSentLogRef, { history: updatedHistory });
    }

    await batch.commit();
}

// Reject a friend request
export async function rejectFriendRequest(currentUserData, requesterData) {
    const batch = writeBatch(db);

    const now = new Date().toISOString();

    // 1. Remove from current user's pending incoming requests
    const curUserReqRef = doc(db, "users", currentUserData.uid, "friends", "req");
    const curUserReqSnap = await getDoc(curUserReqRef);
    if (curUserReqSnap.exists()) {
        const incoming = curUserReqSnap.data().incomingRequests || [];
        const filteredIncoming = incoming.filter(req => req.uid !== requesterData.uid);
        batch.set(curUserReqRef, { incomingRequests: filteredIncoming });
    }

    // 2. Add to current user's past received request log
    const curUserPastReqRef = doc(db, "users", currentUserData.uid, "friends", "pastReq");
    const newPastReqLog = {
        uid: requesterData.uid,
        username: requesterData.username,
        fullName: requesterData.fullName,
        status: "rejected",
        timestamp: now
    };
    batch.set(curUserPastReqRef, {
        history: arrayUnion(newPastReqLog)
    }, { merge: true });

    // 3. Update requester's past sent requests status to rejected
    const requesterSentLogRef = doc(db, "users", requesterData.uid, "friends", "pastReqsent");
    const requesterSentLogSnap = await getDoc(requesterSentLogRef);
    if (requesterSentLogSnap.exists()) {
        const history = requesterSentLogSnap.data().history || [];
        const updatedHistory = history.map(req => {
            if (req.uid === currentUserData.uid && req.status === "pending") {
                return { ...req, status: "rejected" };
            }
            return req;
        });
        batch.set(requesterSentLogRef, { history: updatedHistory });
    }

    await batch.commit();
}

// Start direct chat or select existing direct chat
export async function startDirectChat(currentUserData, friendData) {
    // Generate sorted direct chat name: e.g., @alice & @bob
    const names = [`@${currentUserData.username}`, `@${friendData.username}`].sort();
    const directChatName = `${names[0]} & ${names[1]}`;

    // 1. Query if chat already exists
    const chatQuery = query(collection(db, "chats"), where("name", "==", directChatName));
    const querySnapshot = await getDocs(chatQuery);
    console.log("querySnapshot:", querySnapshot);
    let mid;

    if (!querySnapshot.empty) {
        // Chat already exists
        mid = querySnapshot.docs[0].data().mid;
        console.log("mid:", mid);
        console.log(querySnapshot.docs[0].data().mid)
    } else {
        // Create new direct chat
        const chatRef = doc(collection(db, "chats"));
        mid = chatRef.id;

        const batch = writeBatch(db);

        // A. Set chat document
        batch.set(chatRef, {
            mid: mid,
            name: directChatName,
            createdBy: currentUserData.uid,
            createdAt: serverTimestamp(),
            type : "private"
        });

        // B. Add current user as member
        const curUserMemberRef = doc(db, "chats", mid, "members", currentUserData.uid);
        batch.set(curUserMemberRef, {
            uid: currentUserData.uid,
            role: "member",
            joined: serverTimestamp()
        });

        // C. Update current user's chats array
        const curUserRef = doc(db, "users", currentUserData.uid);
        batch.set(curUserRef, {
            chats: arrayUnion(mid)
        }, { merge: true });

        // D. Add friend as member
        const friendMemberRef = doc(db, "chats", mid, "members", friendData.uid);
        batch.set(friendMemberRef, {
            uid: friendData.uid,
            role: "member",
            joined: serverTimestamp()
        });

        // E. Update friend's chats array
        const friendRef = doc(db, "users", friendData.uid);
        batch.set(friendRef, {
            chats: arrayUnion(mid)
        }, { merge: true });

        await batch.commit();
    }

    // Refresh chats UI
    await displayChats(currentUserData.uid);

    return mid;
}
