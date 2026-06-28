import { db } from "/client/firebase/firebase.js";
import { 
    collection, 
    doc, 
    getDocs, 
    query, 
    where, 
    writeBatch, 
    serverTimestamp, 
    arrayUnion 
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { displayChats } from "/client/components/chat-list/displaychats.js";

export function initAddChats(currentUser) {
    const addBtn = document.getElementById("add-btn");
    const modal = document.getElementById("add-chat-modal");
    const closeBtn = document.getElementById("modal-close-btn");
    const addMemberBtn = document.getElementById("add-member-btn");
    const searchUsernameInput = document.getElementById("search-username");
    const memberRoleSelect = document.getElementById("member-role");
    const searchError = document.getElementById("search-error");
    const selectedMembersList = document.getElementById("selected-members-list");
    const createChatSubmitBtn = document.getElementById("create-chat-submit-btn");
    const newChatNameInput = document.getElementById("new-chat-name");

    if (!addBtn || !modal) return;

    let selectedMembers = []; // Array of { uid, username, role }

    // Show modal
    addBtn.addEventListener("click", () => {
        modal.style.display = "flex";
        setTimeout(() => {
            modal.classList.add("show");
        }, 10);
        resetModal();
    });

    // Hide modal helper
    const hideModal = () => {
        modal.classList.remove("show");
        setTimeout(() => {
            modal.style.display = "none";
        }, 300);
    };

    closeBtn.addEventListener("click", hideModal);

    // Close on outside click
    window.addEventListener("click", (e) => {
        if (e.target === modal) {
            hideModal();
        }
    });

    // Reset fields helper
    const resetModal = () => {
        newChatNameInput.value = "";
        searchUsernameInput.value = "";
        memberRoleSelect.value = "member";
        searchError.textContent = "";
        selectedMembers = [];
        updateSelectedMembersUI();
    };

    // Add member by username search
    addMemberBtn.addEventListener("click", async () => {
        searchError.textContent = "";
        const username = searchUsernameInput.value.trim();
        if (!username) {
            searchError.textContent = "Please enter a username.";
            return;
        }

        try {
            // Query the user from firestore where username == input
            const userQuery = query(collection(db, "users"), where("username", "==", username));
            const querySnapshot = await getDocs(userQuery);

            if (querySnapshot.empty) {
                searchError.textContent = "User not found.";
                return;
            }

            const userData = querySnapshot.docs[0].data();
            const foundUid = userData.uid;

            if (foundUid === currentUser.uid) {
                searchError.textContent = "You are automatically added as the owner.";
                return;
            }

            // Check if either user has blocked the other
            const curFriendRef = doc(db, "users", currentUser.uid, "friends", foundUid);
            const curFriendSnap = await getDoc(curFriendRef);
            if (curFriendSnap.exists() && curFriendSnap.data().reqStatus === "blocked") {
                searchError.textContent = "You have blocked this user. Unblock them first.";
                return;
            }
            const targetFriendRef = doc(db, "users", foundUid, "friends", currentUser.uid);
            const targetFriendSnap = await getDoc(targetFriendRef);
            if (targetFriendSnap.exists() && targetFriendSnap.data().reqStatus === "blocked") {
                searchError.textContent = "You cannot add this user to the group.";
                return;
            }

            // Check if user is already added
            if (selectedMembers.some(m => m.uid === foundUid)) {
                searchError.textContent = "User is already added.";
                return;
            }

            const role = memberRoleSelect.value;
            selectedMembers.push({
                uid: foundUid,
                username: userData.username,
                role: role
            });

            searchUsernameInput.value = "";
            searchError.textContent = "";
            updateSelectedMembersUI();
        } catch (err) {
            console.error("Error searching user:", err);
            searchError.textContent = "An error occurred during search.";
        }
    });

    // Update selected members UI
    const updateSelectedMembersUI = () => {
        selectedMembersList.innerHTML = "";
        
        selectedMembers.forEach((member, index) => {
            const li = document.createElement("li");
            
            const infoDiv = document.createElement("div");
            infoDiv.className = "member-info";
            
            const nameSpan = document.createElement("span");
            nameSpan.className = "member-name";
            nameSpan.textContent = `@${member.username}`;
            
            const badgeSpan = document.createElement("span");
            badgeSpan.className = `member-role-badge role-${member.role}`;
            badgeSpan.textContent = member.role;
            
            infoDiv.appendChild(nameSpan);
            infoDiv.appendChild(badgeSpan);
            
            const removeBtn = document.createElement("button");
            removeBtn.className = "remove-member-btn";
            removeBtn.innerHTML = "&times;";
            removeBtn.type = "button";
            removeBtn.addEventListener("click", () => {
                selectedMembers.splice(index, 1);
                updateSelectedMembersUI();
            });
            
            li.appendChild(infoDiv);
            li.appendChild(removeBtn);
            selectedMembersList.appendChild(li);
        });
    };

    // Submit group creation
    createChatSubmitBtn.addEventListener("click", async () => {
        const chatName = newChatNameInput.value.trim();
        if (!chatName) {
            searchError.textContent = "Please enter a group name.";
            return;
        }

        createChatSubmitBtn.disabled = true;
        createChatSubmitBtn.textContent = "Creating...";

        try {
            // 1. Create unique chat ID (mid)
            const chatRef = doc(collection(db, "chats"));
            const mid = chatRef.id;

            const batch = writeBatch(db);

            // 2. Set chat document
            batch.set(chatRef, {
                mid: mid,
                name: chatName,
                createdBy: currentUser.uid,
                createdAt: serverTimestamp(),
                type : "group"
            });

            // 3. Add creator (owner) to members subcollection
            const creatorMemberRef = doc(db, "chats", mid, "members", currentUser.uid);
            batch.set(creatorMemberRef, {
                uid: currentUser.uid,
                role: "owner",
                joined: serverTimestamp()
            });

            // 4. Update creator's chats array
            const creatorUserRef = doc(db, "users", currentUser.uid);
            batch.update(creatorUserRef, {
                chats: arrayUnion(mid)
            });

            // 5. Add selected members to members subcollection and update their user doc chats array
            for (const member of selectedMembers) {
                const memberRef = doc(db, "chats", mid, "members", member.uid);
                batch.set(memberRef, {
                    uid: member.uid,
                    role: member.role,
                    joined: serverTimestamp()
                });

                const memberUserRef = doc(db, "users", member.uid);
                batch.update(memberUserRef, {
                    chats: arrayUnion(mid)
                });
            }

            // Commit all changes
            await batch.commit();

            hideModal();
            // Refresh chats list
            // displayChats(currentUser.uid);
        } catch (err) {
            console.error("Error creating group chat:", err);
            searchError.textContent = "Error creating group. Please try again.";
        } finally {
            createChatSubmitBtn.disabled = false;
            createChatSubmitBtn.textContent = "Create Group";
        }
    });
}
