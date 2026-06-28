import { 
    getDoc, 
    doc, 
    updateDoc, 
    collection, 
    addDoc, 
    getDocs, 
    writeBatch, 
    arrayRemove, 
    setDoc, 
    serverTimestamp,
    arrayUnion
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { db } from "/client/firebase/firebase.js";

const userCache = {};

async function resolveUserName(userRef) {
    if (!userRef) return "System";
    const senderId = userRef.id;
    if (userCache[senderId]) {
        return userCache[senderId];
    }
    try {
        const senderDoc = await getDoc(userRef);
        if (senderDoc.exists()) {
            const fullName = senderDoc.data().fullName;
            userCache[senderId] = fullName;
            return fullName;
        }
    } catch (e) {
        console.error("Error resolving name:", e);
    }
    return "Unknown User";
}

// Helper to write a system message
async function postSystemMessage(mid, type, senderUid, targetUid = null, messageText = "") {
    const msgref = collection(db, "chats", mid, "messages");
    const senderref = doc(db, "users", senderUid);
    const systemMsg = {
        message: messageText || type,
        sender: senderref,
        timestamp: new Date(),
        type: type
    };
    if (targetUid) {
        systemMsg.targetUser = doc(db, "users", targetUid);
    }
    await addDoc(msgref, systemMsg);

    // Update lastMessage on chat
    const chatRef = doc(db, "chats", mid);
    await updateDoc(chatRef, {
        lastMessage: {
            sender: senderref,
            message: messageText || type,
            timestamp: new Date()
        }
    });
}

async function deletePrivateChat(mid, userA, userB) {
    const msgs = await getDocs(collection(db, "chats", mid, "messages"));
    const members = await getDocs(collection(db, "chats", mid, "members"));

    const batch = writeBatch(db);
    msgs.forEach(m => batch.delete(m.ref));
    members.forEach(mem => batch.delete(mem.ref));
    batch.delete(doc(db, "chats", mid));

    batch.update(doc(db, "users", userA), {
        chats: arrayRemove(mid)
    });
    batch.update(doc(db, "users", userB), {
        chats: arrayRemove(mid)
    });

    await batch.commit();
}

export function displaynewmessage(messageDoc, uid) {
    // If it's a legacy or basic data structure, handle compatibility
    let msg;
    let messageId;
    let messageRef;
    let mid;

    if (typeof messageDoc.data === "function") {
        msg = messageDoc.data();
        messageId = messageDoc.id;
        messageRef = messageDoc.ref;
        mid = messageRef.parent.parent.id;
    } else {
        // Fallback for data object
        msg = messageDoc;
    }

    if (!msg || !msg.message || msg.message.trim() == '') return;

    const msgbox = document.getElementById("msg-list");
    const isscroll = msgbox.scrollTop + msgbox.clientHeight >= msgbox.scrollHeight;

    // Check if it is a system/neutral message
    const systemTypes = [
        'delete_request', 'delete_accepted', 'delete_rejected', 'owner_transfer',
        'member_joined', 'member_left', 'promoted_admin', 'removed_admin', 'kicked',
        'admin_request', 'add_member_request'
    ];

    if (msg.type && systemTypes.includes(msg.type)) {
        const li = document.createElement("li");
        li.classList.add("neutral-msg");

        const chatbubble = document.createElement("div");
        chatbubble.setAttribute("class", "chatbubble");

        const textDiv = document.createElement("div");
        textDiv.setAttribute("class", "message-text");
        textDiv.innerHTML = "Loading event info...";
        chatbubble.appendChild(textDiv);

        li.appendChild(chatbubble);
        msgbox.appendChild(li);

        const senderNamePromise = resolveUserName(msg.sender);
        const targetNamePromise = msg.targetUser ? resolveUserName(msg.targetUser) : Promise.resolve("");

        Promise.all([senderNamePromise, targetNamePromise]).then(async ([senderName, targetName]) => {
            let text = "";
            if (msg.type === "delete_request") {
                text = `${senderName} requested to delete this private chat.`;
            } else if (msg.type === "delete_accepted") {
                text = `${senderName} accepted the delete request.`;
            } else if (msg.type === "delete_rejected") {
                text = `${senderName} rejected the delete request.`;
            } else if (msg.type === "owner_transfer") {
                text = `${senderName} transferred ownership to ${targetName}.`;
            } else if (msg.type === "member_joined") {
                text = `${targetName} joined the group.`;
            } else if (msg.type === "member_left") {
                text = `${senderName} left the group.`;
            } else if (msg.type === "promoted_admin") {
                text = `${targetName} was promoted to Admin by ${senderName}.`;
            } else if (msg.type === "removed_admin") {
                text = `${targetName} was demoted to Member by ${senderName}.`;
            } else if (msg.type === "kicked") {
                text = `${targetName} was kicked out by ${senderName}.`;
            } else if (msg.type === "admin_request") {
                text = `${senderName} requested to be promoted to Admin.`;
            } else if (msg.type === "add_member_request") {
                text = `${senderName} requested to add ${targetName} to the group.`;
            }

            textDiv.innerHTML = text;

            // Handle pending requests
            if (msg.status === "pending" && messageRef) {
                const isSender = msg.sender && msg.sender.id === uid;
                
                if (msg.type === "delete_request") {
                    if (!isSender) {
                        const actionsRow = document.createElement("div");
                        actionsRow.className = "request-actions-row";
                        
                        const acceptBtn = document.createElement("button");
                        acceptBtn.className = "request-btn accept-btn";
                        acceptBtn.textContent = "Accept";
                        acceptBtn.onclick = async () => {
                            acceptBtn.disabled = true;
                            rejectBtn.disabled = true;
                            await updateDoc(messageRef, { status: "accepted" });
                            await postSystemMessage(mid, "delete_accepted", uid, null, "Delete request accepted.");
                            await deletePrivateChat(mid, uid, msg.sender.id);
                        };

                        const rejectBtn = document.createElement("button");
                        rejectBtn.className = "request-btn reject-btn";
                        rejectBtn.textContent = "Reject";
                        rejectBtn.onclick = async () => {
                            rejectBtn.disabled = true;
                            acceptBtn.disabled = true;
                            await updateDoc(messageRef, { status: "rejected" });
                            await postSystemMessage(mid, "delete_rejected", uid, null, "Delete request rejected.");
                        };

                        actionsRow.appendChild(acceptBtn);
                        actionsRow.appendChild(rejectBtn);
                        chatbubble.appendChild(actionsRow);
                    } else {
                        const statusSpan = document.createElement("div");
                        statusSpan.style.fontSize = "11px";
                        statusSpan.style.opacity = "0.7";
                        statusSpan.textContent = "(Waiting for other user)";
                        chatbubble.appendChild(statusSpan);
                    }
                } else if (msg.type === "admin_request") {
                    const memberSnap = await getDoc(doc(db, "chats", mid, "members", uid));
                    const isOwner = memberSnap.exists() && memberSnap.data().role === "owner";
                    
                    if (isOwner) {
                        const actionsRow = document.createElement("div");
                        actionsRow.className = "request-actions-row";

                        const approveBtn = document.createElement("button");
                        approveBtn.className = "request-btn accept-btn";
                        approveBtn.textContent = "Approve";
                        approveBtn.onclick = async () => {
                            approveBtn.disabled = true;
                            rejectBtn.disabled = true;
                            await updateDoc(doc(db, "chats", mid, "members", msg.sender.id), { role: "admin" });
                            await updateDoc(messageRef, { status: "approved" });
                            await postSystemMessage(mid, "promoted_admin", uid, msg.sender.id, "promoted_admin");
                        };

                        const rejectBtn = document.createElement("button");
                        rejectBtn.className = "request-btn reject-btn";
                        rejectBtn.textContent = "Reject";
                        rejectBtn.onclick = async () => {
                            rejectBtn.disabled = true;
                            approveBtn.disabled = true;
                            await updateDoc(messageRef, { status: "rejected" });
                        };

                        actionsRow.appendChild(approveBtn);
                        actionsRow.appendChild(rejectBtn);
                        chatbubble.appendChild(actionsRow);
                    } else {
                        const statusSpan = document.createElement("div");
                        statusSpan.style.fontSize = "11px";
                        statusSpan.style.opacity = "0.7";
                        statusSpan.textContent = "(Awaiting Owner review)";
                        chatbubble.appendChild(statusSpan);
                    }
                } else if (msg.type === "add_member_request") {
                    const memberSnap = await getDoc(doc(db, "chats", mid, "members", uid));
                    const canApprove = memberSnap.exists() && (memberSnap.data().role === "owner" || memberSnap.data().role === "admin");

                    if (canApprove) {
                        const actionsRow = document.createElement("div");
                        actionsRow.className = "request-actions-row";

                        const approveBtn = document.createElement("button");
                        approveBtn.className = "request-btn accept-btn";
                        approveBtn.textContent = "Approve";
                        approveBtn.onclick = async () => {
                            approveBtn.disabled = true;
                            rejectBtn.disabled = true;
                            const targetUid = msg.targetUser.id;
                            await setDoc(doc(db, "chats", mid, "members", targetUid), {
                                uid: targetUid,
                                role: "member",
                                joined: serverTimestamp()
                            });
                            await updateDoc(doc(db, "users", targetUid), {
                                chats: arrayUnion(mid)
                            });
                            await updateDoc(messageRef, { status: "approved" });
                            await postSystemMessage(mid, "member_joined", uid, targetUid, "member_joined");
                        };

                        const rejectBtn = document.createElement("button");
                        rejectBtn.className = "request-btn reject-btn";
                        rejectBtn.textContent = "Reject";
                        rejectBtn.onclick = async () => {
                            rejectBtn.disabled = true;
                            approveBtn.disabled = true;
                            await updateDoc(messageRef, { status: "rejected" });
                        };

                        actionsRow.appendChild(approveBtn);
                        actionsRow.appendChild(rejectBtn);
                        chatbubble.appendChild(actionsRow);
                    } else {
                        const statusSpan = document.createElement("div");
                        statusSpan.style.fontSize = "11px";
                        statusSpan.style.opacity = "0.7";
                        statusSpan.textContent = "(Awaiting Admin/Owner review)";
                        chatbubble.appendChild(statusSpan);
                    }
                }
            } else if (msg.status) {
                const statusSpan = document.createElement("div");
                statusSpan.style.fontSize = "11px";
                statusSpan.style.fontWeight = "bold";
                statusSpan.style.marginTop = "4px";
                statusSpan.style.color = msg.status === "approved" || msg.status === "accepted" ? "#10b981" : "#ef4444";
                statusSpan.textContent = `(${msg.status.toUpperCase()})`;
                chatbubble.appendChild(statusSpan);
            }
        });

        if (isscroll) {
            setTimeout(() => {
                msgbox.scrollTo(0, msgbox.scrollHeight);
            }, 50);
        }
        return;
    }

    // Normal message rendering
    const issender = msg.sender && msg.sender.id === uid;
    
    const li = document.createElement("li");
    li.classList.add(issender ? "outgoing-msg" : "incoming-msg");
    
    const chatbubble = document.createElement("div");
    chatbubble.setAttribute("class", "chatbubble");
    if (issender) {
        chatbubble.classList.add("sender");
    }
    
    const messageText = document.createElement("div");
    messageText.setAttribute("class", "message-text");
    messageText.innerHTML = msg.message;
    
    const date = document.createElement("div");
    date.setAttribute("class", "message-date");
    
    const msgDate = msg.timestamp ? new Date(msg.timestamp.toMillis()) : new Date();
    date.innerHTML = msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    if (!issender && msg.sender) {
        const senderName = document.createElement("div");
        senderName.setAttribute("class", "sender-name");
        chatbubble.appendChild(senderName);
        
        const senderId = msg.sender.id;
        if (userCache[senderId]) {
            senderName.innerHTML = userCache[senderId];
        } else {
            senderName.innerHTML = "Loading...";
            getDoc(msg.sender).then((senderDoc) => {
                if (senderDoc.exists()) {
                    const fullName = senderDoc.data().fullName;
                    userCache[senderId] = fullName;
                    senderName.innerHTML = fullName;
                } else {
                    senderName.innerHTML = "Unknown User";
                }
            }).catch((err) => {
                console.error("Error fetching sender details:", err);
                senderName.innerHTML = "Error";
            });
        }
    }
    
    chatbubble.appendChild(messageText);
    chatbubble.appendChild(date);
    li.appendChild(chatbubble);
    msgbox.appendChild(li);
    
    if (isscroll || issender) {
        setTimeout(() => {
            msgbox.scrollTo(0, msgbox.scrollHeight);
        }, 50);
    }
}