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
    arrayUnion,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { db } from "/firebase/firebase.js";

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

export function displaynewmessage(messageDoc, uid, mid, currentChatType = null, currentUserRoleInChat = null) {
    // If it's a legacy or basic data structure, handle compatibility
    let msg;
    let messageId;
    let messageRef;

    if (typeof messageDoc.data === "function") {
        msg = messageDoc.data();
        messageId = messageDoc.id;
        messageRef = messageDoc.ref;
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

    // Normal message rendering — each message's data is frozen in its own block scope
    // so that every closure (copy, delete) captures the correct messageId and mid.
    {
        const _msgId   = messageId;   // frozen copy for this message
        const _mid     = mid;          // frozen copy of the chat ID
        const _issender = (msg.sender && msg.sender.id === uid);

        const li = document.createElement("li");
        li.classList.add(_issender ? "outgoing-msg" : "incoming-msg");
        if (_msgId) li.id = "msg-" + _msgId;

        const chatbubble = document.createElement("div");
        chatbubble.className = "chatbubble";
        if (_issender) chatbubble.classList.add("sender");

        const messageText = document.createElement("div");
        messageText.className = "message-text";
        messageText.innerHTML = msg.message;

        const date = document.createElement("div");
        date.className = "message-date";
        const msgDate = msg.timestamp ? new Date(msg.timestamp.toMillis()) : new Date();
        date.innerHTML = msgDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

        if (!_issender && msg.sender) {
            const senderName = document.createElement("div");
            senderName.className = "sender-name";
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
                }).catch(() => { senderName.innerHTML = "Error"; });
            }
        }

        chatbubble.appendChild(messageText);
        chatbubble.appendChild(date);

        // ── Three-dot options menu ──────────────────────────────────────
        if (_msgId) {
            const optionsContainer = document.createElement("div");
            optionsContainer.className = "msg-options-container";

            const optionsBtn = document.createElement("button");
            optionsBtn.className = "msg-options-btn";
            optionsBtn.setAttribute("aria-label", "Message options");
            optionsBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1.5"></circle><circle cx="12" cy="5" r="1.5"></circle><circle cx="12" cy="19" r="1.5"></circle></svg>`;

            const dropdown = document.createElement("div");
            dropdown.className = "msg-options-dropdown";

            // ── Copy ────────────────────────────────────────────────────
            const copyBtn = document.createElement("button");
            copyBtn.className = "msg-dropdown-item copy-btn";
            copyBtn.textContent = "Copy";
            copyBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                dropdown.classList.remove("show");
                const textToCopy = messageText.innerText || messageText.textContent || "";
                navigator.clipboard.writeText(textToCopy).catch(err => {
                    console.error("Could not copy text:", err);
                });
            });
            dropdown.appendChild(copyBtn);

            // ── Delete (only for sender OR group owner) ─────────────────
            const canDelete = _issender || (currentChatType === "group" && currentUserRoleInChat === "owner");
            if (canDelete) {
                const deleteBtn = document.createElement("button");
                deleteBtn.className = "msg-dropdown-item delete-btn";
                deleteBtn.textContent = "Delete";

                // Capture _msgId and _mid via the enclosing block scope (not a closure over outer let)
                deleteBtn.addEventListener("click", (function(_capturedMid, _capturedMsgId) {
                    return async function(e) {
                        e.stopPropagation();
                        dropdown.classList.remove("show");
                        if (confirm("Are you sure you want to delete this message?")) {
                            try {
                                await deleteDoc(doc(db, "chats", _capturedMid, "messages", _capturedMsgId));
                            } catch (err) {
                                console.error("Error deleting message:", err);
                            }
                        }
                    };
                })(_mid, _msgId));

                dropdown.appendChild(deleteBtn);
            }

            optionsContainer.appendChild(optionsBtn);
            optionsContainer.appendChild(dropdown);
            chatbubble.appendChild(optionsContainer);

            optionsBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                document.querySelectorAll(".msg-options-dropdown").forEach(d => {
                    if (d !== dropdown) d.classList.remove("show");
                });
                dropdown.classList.toggle("show");
            });
        }
        // ───────────────────────────────────────────────────────────────

        li.appendChild(chatbubble);
        msgbox.appendChild(li);

        if (isscroll || _issender) {
            setTimeout(() => { msgbox.scrollTo(0, msgbox.scrollHeight); }, 50);
        }
    }
}