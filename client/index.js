import { auth, db } from "/firebase/firebase.js";
import { onAuthStateChanged,signOut } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { collection, getDocs, query, onSnapshot, orderBy, where, doc, getDoc, updateDoc, setDoc, deleteDoc, writeBatch, arrayRemove, arrayUnion, serverTimestamp, addDoc } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { displayChats } from "/components/chat-list/displaychats.js";
import { sendmsg } from "/components/messages/sendmsg.js";
import { displaynewmessage } from "/components/messages/displaynewmessages.js"
import { initAddChats } from "/components/chat/addChats.js";
import { getUsername, getfullName, getEmail, getDob } from "/components/otherFunctions/getUserData.js";
import { sendFriendRequest, acceptFriendRequest, rejectFriendRequest, startDirectChat, blockUser, unblockUser } from "/components/chat/friendsService.js";
import { updateUsername, updateFullName, updateUserEmail, updateDob, updatePfp } from "/components/otherFunctions/updateUserProfile.js";
import { updateemail, updateUsername as updateUsernameDb} from "/components/otherFunctions/databaseUpdate.js";
// Toast notification system
const _toastContainer = document.createElement("div");
_toastContainer.id = "toast-container";
document.body.appendChild(_toastContainer);

const _toastIcons = {
    success: `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`,
    error:   `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    info:    `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    warning: `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>`,
};

const _toastTitles = {
    success: "Success",
    error:   "Error",
    info:    "Info",
    warning: "Warning",
};

function showToast(message, type = "info", duration = 4000) {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        ${_toastIcons[type] || _toastIcons.info}
        <div class="toast-body">
            <div class="toast-title">${_toastTitles[type] || "Notice"}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" aria-label="Dismiss">&#x2715;</button>
    `;

    const closeBtn = toast.querySelector(".toast-close");
    const dismiss = () => {
        toast.classList.remove("show");
        toast.classList.add("hide");
        toast.addEventListener("transitionend", () => toast.remove(), { once: true });
    };
    closeBtn.addEventListener("click", dismiss);

    _toastContainer.appendChild(toast);
    // Trigger entrance animation on next frame
    requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add("show")));

    if (duration > 0) {
        setTimeout(dismiss, duration);
    }
}

// ── Custom Confirm Dialog ────────────────────────────────────────────
const _confirmIcons = {
    danger:  `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>`,
    warning: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    info:    `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
};

function showConfirm({ title = "Are you sure?", message = "", confirmText = "Confirm", cancelText = "Cancel", type = "danger" } = {}) {
    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.className = "confirm-overlay";
        const iconType = type === "danger" ? "danger" : type === "warning" ? "warning" : "info";
        const btnClass = type === "danger" ? "confirm-danger" : "confirm-ok";
        overlay.innerHTML = `
            <div class="confirm-dialog">
                <div class="confirm-dialog-icon ${iconType}">
                    ${_confirmIcons[iconType] || _confirmIcons.danger}
                </div>
                <div class="confirm-dialog-title">${title}</div>
                <div class="confirm-dialog-message">${message}</div>
                <div class="confirm-dialog-actions">
                    <button class="confirm-btn cancel" id="_conf-cancel">${cancelText}</button>
                    <button class="confirm-btn ${btnClass}" id="_conf-ok">${confirmText}</button>
                </div>
            </div>
        `;
        const close = (result) => {
            overlay.classList.remove("show");
            overlay.addEventListener("transitionend", () => overlay.remove(), { once: true });
            resolve(result);
        };
        overlay.querySelector("#_conf-cancel").addEventListener("click", () => close(false));
        overlay.querySelector("#_conf-ok").addEventListener("click",    () => close(true));
        overlay.addEventListener("click", (e) => { if (e.target === overlay) close(false); });
        document.body.appendChild(overlay);
        requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add("show")));
    });
}
// ────────────────────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            window.location.href = "/pages/loginpage/loginpage.html";
            return;
        }
        await updateemail();
        await updateUsernameDb();
        // let userSettings = await getusersettings();
        
        // UI settings related things
        // const settingsBtn = document.getElementById("settings");
        // let mouseLeft = false
        // let menuactive = false

        // settingsBtn.addEventListener("mouseenter", () => {
        //     mouseLeft = true
        //     settingsBtn.innerHTML = `
        //         <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
        //             <path d="M0 0h24v24H0z" fill="none" />
        //             <path fill="currentColor" fill-rule="evenodd" d="M14.208 4.83q.68.21 1.3.54l1.833-1.1a1 1 0 0 1 1.221.15l1.018 1.018a1 1 0 0 1 .15 1.221l-1.1 1.833q.33.62.54 1.3l2.073.519a1 1 0 0 1 .757.97v1.438a1 1 0 0 1-.757.97l-2.073.519q-.21.68-.54 1.3l1.1 1.833a1 1 0 0 1-.15 1.221l-1.018 1.018a1 1 0 0 1-1.221.15l-1.833-1.1q-.62.33-1.3.54l-.519 2.073a1 1 0 0 1-.97.757h-1.438a1 1 0 0 1-.97-.757l-.519-2.073a7.5 7.5 0 0 1-1.3-.54l-1.833 1.1a1 1 0 0 1-1.221-.15L4.42 18.562a1 1 0 0 1-.15-1.221l1.1-1.833a7.5 7.5 0 0 1-.54-1.3l-2.073-.519A1 1 0 0 1 2 12.72v-1.438a1 1 0 0 1 .757-.97l2.073-.519q.21-.68.54-1.3L4.27 6.66a1 1 0 0 1 .15-1.221L5.438 4.42a1 1 0 0 1 1.221-.15l1.833 1.1q.62-.33 1.3-.54l.519-2.073A1 1 0 0 1 11.28 2h1.438a1 1 0 0 1 .97.757zM12 16a4 4 0 1 0 0-8a4 4 0 0 0 0 8" />
        //         </svg>`
        // });
        // settingsBtn.addEventListener("mouseleave", () => {
        //     if (!menuactive)
        //     mouseLeft = false
        //     settingsBtn.innerHTML = `
        //         <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
        //             <path d="M0 0h24v24H0z" fill="none" />
        //             <path fill="currentColor" fill-rule="evenodd" d="M12.563 3.2h-1.126l-.645 2.578l-.647.2a6.3 6.3 0 0 0-1.091.452l-.599.317l-2.28-1.368l-.796.797l1.368 2.28l-.317.598a6.3 6.3 0 0 0-.453 1.091l-.199.647l-2.578.645v1.126l2.578.645l.2.647q.173.568.452 1.091l.317.599l-1.368 2.28l.797.796l2.28-1.368l.598.317q.523.278 1.091.453l.647.199l.645 2.578h1.126l.645-2.578l.647-.2a6.3 6.3 0 0 0 1.091-.452l.599-.317l2.28 1.368l.796-.797l-1.368-2.28l.317-.598q.278-.523.453-1.091l.199-.647l2.578-.645v-1.126l-2.578-.645l-.2-.647a6.3 6.3 0 0 0-.452-1.091l-.317-.599l1.368-2.28l-.797-.796l-2.28 1.368l-.598-.317a6.3 6.3 0 0 0-1.091-.453l-.647-.199zm2.945 2.17l1.833-1.1a1 1 0 0 1 1.221.15l1.018 1.018a1 1 0 0 1 .15 1.221l-1.1 1.833q.33.62.54 1.3l2.073.519a1 1 0 0 1 .757.97v1.438a1 1 0 0 1-.757.97l-2.073.519q-.21.68-.54 1.3l1.1 1.833a1 1 0 0 1-.15 1.221l-1.018 1.018a1 1 0 0 1-1.221.15l-1.833-1.1q-.62.33-1.3.54l-.519 2.073a1 1 0 0 1-.97.757h-1.438a1 1 0 0 1-.97-.757l-.519-2.073a7.5 7.5 0 0 1-1.3-.54l-1.833 1.1a1 1 0 0 1-1.221-.15L4.42 18.562a1 1 0 0 1-.15-1.221l1.1-1.833a7.5 7.5 0 0 1-.54-1.3l-2.073-.519A1 1 0 0 1 2 12.72v-1.438a1 1 0 0 1 .757-.97l2.073-.519q.21-.68.54-1.3L4.27 6.66a1 1 0 0 1 .15-1.221L5.438 4.42a1 1 0 0 1 1.221-.15l1.833 1.1q.62-.33 1.3-.54l.519-2.073A1 1 0 0 1 11.28 2h1.438a1 1 0 0 1 .97.757l.519 2.073q.68.21 1.3.54zM12 14.8a2.8 2.8 0 1 0 0-5.6a2.8 2.8 0 0 0 0 5.6m0 1.2a4 4 0 1 1 0-8a4 4 0 0 1 0 8" />
        //         </svg>
        //         `
        // });
        // settingsBtn.addEventListener('click', () => {
        //     if (menuactive) {
        //         document.getElementById("site-setting").style.display = "none";
        //         menuactive = false
        //     }else {
        //         document.getElementById("site-setting").style.display = "grid";
        //         menuactive = true
        //     }
        // })
        // document.getElementById("close-site-setting-btn").addEventListener('click', () => {
        //     document.getElementById("site-setting").style.display = "none";
        //     menuactive = false
        // })
        // const colorPicker = new iro.ColorPicker("#main-color", {
        //     width: 100,
        //     layoutDirection:'horizontal',
        //     layout: [
        //         {
        //             component: iro.ui.Wheel,
        //         },
        //         {
        //             component: iro.ui.Slider,
        //             options: {
        //                 sliderType: "saturation"
        //             }
        //         },
        //         {
        //             component: iro.ui.Slider,
        //             options: {
        //                 sliderType: "alpha"
        //             }
        //         },
        //         {
        //             component: iro.ui.Slider,
        //             options: {
        //                 sliderType: "value"
        //             }
        //         },
        //     ],
        //     borderWidth: 0,
        //     color: userSettings.mainColor,
        // });

        // colorPicker.on("color:change", function(color) {
        //     console.log(color.rgbaString);
        //     document.getElementById("messages").style.backgroundColor = color.rgbaString;
        //     document.getElementById("left-bar").style.backgroundColor = color.rgbaString;
        //     document.getElementById("chats-container").style.backgroundColor = color.rgbaString;
        //     // document.getElementById("temp").style.color = color.rgbaString;
        // });
        
        // const chatbubbleColorPicker = new iro.ColorPicker("#chatbubble-color", {
        //     width: 100,
        //     layoutDirection:'horizontal',
        //     layout: [
        //         {
        //             component: iro.ui.Wheel,
        //         },
        //         {
        //             component: iro.ui.Slider,
        //             options: {
        //                 sliderType: "saturation"
        //             }
        //         },
        //         {
        //             component: iro.ui.Slider,
        //             options: {
        //                 sliderType: "alpha"
        //             }
        //         },
        //         {
        //             component: iro.ui.Slider,
        //             options: {
        //                 sliderType: "value"
        //             }
        //         },
        //     ],
        //     borderWidth: 0,
        //     color: userSettings.chatbubbleColor,
        // });

        // pfp related things
        const imageInput = document.getElementById("imageInput");
        const resetPfp = document.getElementById('resetImg');
        const imageBtn = document.getElementById("imageBtn");
        resetPfp.addEventListener('click',async () => {
            let pfpp = await updatePfp(user.uid,'https://res.cloudinary.com/dluqa1ct0/image/upload/v1779180098/pfp_jcxqp6.jpg')
            let pfpref = document.querySelectorAll('#profile-pic')
            pfpref.forEach((e)=>{
                e.src = pfpp
            })
        })
        // Open the file picker
        imageBtn.addEventListener("click", () => {
            imageInput.click();
        });

        // Upload automatically after the user selects an image
        imageInput.addEventListener("change", async () => {
            if (imageInput.files.length === 0) return;

            const formData = new FormData();
            formData.append("image", imageInput.files[0]);

            const response = await fetch("https://chatsite-ejzt.onrender.com/upload", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            let pfpp = await updatePfp(user.uid,data.url);
            let pfpref = document.querySelectorAll('#profile-pic')
            pfpref.forEach((e)=>{
                e.src = pfpp
            })
        });
        const usernameInput = document.getElementById('username-input')
        const fullNameInput = document.getElementById('full-name-input')
        const emailInput = document.getElementById('email-input')
        usernameInput.placeholder = await getUsername(user.uid)
        fullNameInput.placeholder = await getfullName(user.uid)
        emailInput.placeholder = await getEmail(user.uid)
        const dobTimestamp = await getDob(user.uid)
        const dobInput = document.getElementById('dob-input')
        if (dobTimestamp!=null) {
            dobInput.value = dobTimestamp
        }
        dobInput.addEventListener('focus',async()=>{
            dobInput.showPicker()
        })
        const inputRef = document.querySelectorAll('#setting input')
        const updateBtnRef = document.getElementById('update-btn')
        const revertBtnRef = document.getElementById('revert-btn')
        let doUpdate = false
        inputRef.forEach((element)=>{
            element.addEventListener('input',async()=>{
                if(element==usernameInput){
                    element.value = element.value.toLowerCase()
                }
                updateBtnRef.style.color = 'rgb(209, 213, 219)'
                doUpdate = true
                if (element.value=='' || element.value == element.placeholder || element.value == dobTimestamp) {
                    updateBtnRef.style.color = 'rgb(100, 100, 100)'
                    doUpdate = false
                }
            })
        })
        updateBtnRef.addEventListener('click',async()=>{
            if(doUpdate){
                inputRef.forEach((element)=>{
                    if(element.value!='' && element.value!=element.placeholder && element.value!=dobTimestamp){
                        if(element==usernameInput){
                            updateUsername(user.uid, element.value)
                            // usernameInput.placeholder = element.value
                            element.value = ''
                        }
                        if(element==fullNameInput){
                            updateFullName(user.uid, element.value)
                            fullNameInput.placeholder = element.value
                            element.value = ''
                        }
                        if(element==dobInput){
                            updateDob(user.uid, element.value)
                            dobInput.value = element.value
                        }
                        if(element==emailInput){
                            updateUserEmail(user.uid, element.value)
                            emailInput.placeholder = element.value
                            element.value = ''
                        }
                    }
                })
                doUpdate = false
                updateBtnRef.style.color = 'rgb(100, 100, 100)'
            }
        })
        revertBtnRef.addEventListener('click',async()=>{
            inputRef.forEach((element)=>{
                element.value = ''
                if(element==dobInput){
                    element.value = dobTimestamp
                }
            })
            doUpdate = false
            updateBtnRef.style.color = 'rgb(100, 100, 100)'
        })
        
        const userSnapshot = await getDocs(query(collection(db, "users"), where("uid", "==", user.uid)));
        const currentUserData = userSnapshot.docs[0].data();
        const currentUserInfo = {
            uid: currentUserData.uid,
            username: currentUserData.username,
            fullName: currentUserData.fullName
        };
        const pfp = currentUserData.pfp;
        const profilePic = document.querySelectorAll('#profile-pic')
        profilePic.forEach((element)=>{
            element.src = pfp
        })
        // document.getElementById("profile-pic").src = pfp;
        initAddChats(user);
        onSnapshot(doc(db, "users", user.uid), (snapshot) => {
            document.getElementById('chats-list').innerHTML = ""
            displayChats(user.uid);
        })
        let timeout;
        document.getElementById('search-bar').addEventListener('input',
            async(e)=>{
                clearTimeout(timeout)

                timeout = setTimeout(async()=>{
                    let prefix = e.target.value
                    document.getElementById('chats-list').innerHTML = ""
                    await displayChats(user.uid,prefix)
                },500)
            }
        )

        document.getElementById('profile').addEventListener('click',()=>{
            document.getElementById('profile').classList.toggle('active')
            document.getElementById('profile-setting').classList.toggle('show')
        })
        document.getElementById('close-profile-setting-btn').addEventListener('click',async()=>{
            document.getElementById('profile').classList.toggle('active')
            document.getElementById('profile-setting').classList.toggle('show')
        })
        document.getElementById('logout-btn').addEventListener('click',async()=>{
            signOut(auth)
        })
        // Friends Feature Integration
        const friendsBtn = document.getElementById("friends-btn");
        const friendsMenu = document.getElementById("friends-menu");
        const closeFriendsMenuBtn = document.getElementById("close-friends-menu-btn");
        let isFriendsMenuOpen = false;

        friendsBtn.addEventListener("click", () => {
            if (isFriendsMenuOpen) {
                friendsMenu.style.display = "none";
                isFriendsMenuOpen = false;
            } else {
                friendsMenu.style.display = "flex";
                isFriendsMenuOpen = true;
            }
        });

        closeFriendsMenuBtn.addEventListener("click", () => {
            friendsMenu.style.display = "none";
            isFriendsMenuOpen = false;
        });

        // friendsBtn.addEventListener("mouseenter", () => {
        //     console.log("friendsBtn mouseenter");
        //     overFriendsBtn = true;
        //     friendsMenu.style.display = "flex";
        // });

        
        // friendsBtn.addEventListener("mouseleave", () => {
        //     console.log("friendsBtn mouseleave");
        //     overFriendsBtn = false;
        //     setTimeout(() => {
        //         if (!overFriendsBtn && !overFriendsMenu) {
        //             console.log("fri");
        //             friendsMenu.style.display = "none";
        //         }
        //     }, 1000);
        // });
        
        // friendsMenu.addEventListener("mouseenter", () => {
        //     console.log("friendsMenu mouseenter");
        //     overFriendsMenu = true;
        // });

        // friendsMenu.addEventListener("mouseleave", () => {
        //     overFriendsMenu = false;
        //     console.log("friendsMenu mouseleave");
        //     console.log("overFriendsBtn", overFriendsBtn);
        //     console.log("overFriendsMenu", overFriendsMenu);
        //     if (!overFriendsBtn && !overFriendsMenu) {
        //         friendsMenu.style.display = "none";
        //     }
        // });

        // Tab Switching Logic
        const tabFriends = document.getElementById("tab-friends");
        const tabRequests = document.getElementById("tab-requests");
        const tabStatus = document.getElementById("tab-status");
        const tabBlocked = document.getElementById("tab-blocked");

        const viewFriends = document.getElementById("view-friends");
        const viewRequests = document.getElementById("view-requests");
        const viewStatus = document.getElementById("view-status");
        const viewBlocked = document.getElementById("view-blocked");

        const switchTab = (activeTabBtn, activeView) => {
            [tabFriends, tabRequests, tabStatus, tabBlocked].forEach(btn => btn.classList.remove("active"));
            [viewFriends, viewRequests, viewStatus, viewBlocked].forEach(view => view.classList.remove("active"));
            
            activeTabBtn.classList.add("active");
            activeView.classList.add("active");
        };

        tabFriends.addEventListener("click", () => switchTab(tabFriends, viewFriends));
        tabRequests.addEventListener("click", () => switchTab(tabRequests, viewRequests));
        tabStatus.addEventListener("click", () => switchTab(tabStatus, viewStatus));
        tabBlocked.addEventListener("click", () => switchTab(tabBlocked, viewBlocked));

        // Add Friend Modal Logic
        const addFriendModal = document.getElementById("add-friend-modal");
        const addFriendsBtn = document.getElementById("add-friends");
        const friendModalCloseBtn = document.getElementById("friend-modal-close-btn");
        const addFriendSubmitBtn = document.getElementById("add-friend-submit-btn");
        const friendUsernameInput = document.getElementById("friend-username-input");
        const friendMessageInput = document.getElementById("friend-message-input");
        const friendError = document.getElementById("friend-error");
        const friendSuccess = document.getElementById("friend-success");

        addFriendsBtn.addEventListener("click", () => {
            addFriendModal.style.display = "flex";
            setTimeout(() => {
                addFriendModal.classList.add("show");
            }, 10);
            friendUsernameInput.value = "";
            friendMessageInput.value = "";
            friendError.textContent = "";
            friendSuccess.textContent = "";
        });

        const hideFriendModal = () => {
            addFriendModal.classList.remove("show");
            setTimeout(() => {
                addFriendModal.style.display = "none";
            }, 300);
        };

        friendModalCloseBtn.addEventListener("click", hideFriendModal);
        window.addEventListener("click", (e) => {
            if (e.target === addFriendModal) {
                hideFriendModal();
            }
        });

        addFriendSubmitBtn.addEventListener("click", async () => {
            friendError.textContent = "";
            friendSuccess.textContent = "";
            
            const targetUsername = friendUsernameInput.value.trim();
            const message = friendMessageInput.value.trim();

            if (!targetUsername) {
                friendError.textContent = "Please enter a username.";
                return;
            }

            addFriendSubmitBtn.disabled = true;
            addFriendSubmitBtn.textContent = "Sending...";

            try {
                await sendFriendRequest(currentUserInfo, targetUsername, message);
                friendSuccess.textContent = "Friend request sent successfully!";
                friendUsernameInput.value = "";
                friendMessageInput.value = "";
                setTimeout(hideFriendModal, 1500);
            } catch (err) {
                console.error("Error sending friend request:", err);
                friendError.textContent = err.message || "An error occurred.";
            } finally {
                addFriendSubmitBtn.disabled = false;
                addFriendSubmitBtn.textContent = "Send Friend Request";
            }
        });

        // Search Friends Filter
        const friendsSearchInput = document.getElementById("friends-search-input");
        friendsSearchInput.addEventListener("input", () => {
            renderFriendsList(currentFriends);
        });

        // State variables
        let currentFriends = [];
        const resolvedUserCache = {};

        // Render Functions
        const friendsListContainer = document.getElementById("friends-list-container");
        const viewFriendsDiv = document.getElementById("view-friends");

        const renderFriendsList = (friendsToRender) => {
            friendsListContainer.innerHTML = "";
            const searchQuery = friendsSearchInput.value.toLowerCase().trim();
            
            const filtered = friendsToRender.filter(f => 
                f.username.toLowerCase().includes(searchQuery) || 
                f.fullName.toLowerCase().includes(searchQuery)
            );

            if (filtered.length === 0) {
                friendsListContainer.className = "friends-empty-state";
                friendsListContainer.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                    <p>No friends found.</p>
                `;
                friendsListContainer.appendChild(addFriendsBtn);
            } else {
                friendsListContainer.className = "friends-list";
                viewFriendsDiv.appendChild(addFriendsBtn);

                filtered.forEach(friend => {
                    const li = document.createElement("li");
                    li.innerHTML = `
                        <div class="friend-item-row">
                           <div class="friend-info">
                               <span class="friend-name">${friend.fullName}</span>
                               <span class="friend-username">@${friend.username}</span>
                           </div>
                           <div class="friend-actions-container">
                               <button class="friend-chat-btn" data-uid="${friend.uid}" data-username="${friend.username}" data-fullname="${friend.fullName}" title="Chat with ${friend.fullName}">
                                   <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                       <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                                   </svg>
                               </button>
                               <button class="friend-options-btn" data-uid="${friend.uid}">
                                   <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                       <circle cx="12" cy="12" r="1"></circle>
                                       <circle cx="12" cy="5" r="1"></circle>
                                       <circle cx="12" cy="19" r="1"></circle>
                                   </svg>
                               </button>
                               <div class="friend-options-dropdown" id="dropdown-${friend.uid}">
                                   <button class="dropdown-item block-friend-btn" data-uid="${friend.uid}" data-fullname="${friend.fullName}">
                                       <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #ef4444; margin-right: 6px;">
                                           <circle cx="12" cy="12" r="10"></circle>
                                           <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
                                       </svg>
                                       Block
                                   </button>
                               </div>
                           </div>
                        </div>
                    `;

                    const optionsBtn = li.querySelector(".friend-options-btn");
                    const dropdown = li.querySelector(".friend-options-dropdown");
                    optionsBtn.addEventListener("click", (e) => {
                        e.stopPropagation();
                        document.querySelectorAll(".friend-options-dropdown").forEach(d => {
                            if (d !== dropdown) d.classList.remove("show");
                        });
                        dropdown.classList.toggle("show");
                    });

                    document.addEventListener("click", () => dropdown.classList.remove("show"));

                    li.querySelector(".block-friend-btn").addEventListener("click", async (e) => {
                        e.stopPropagation();
                        dropdown.classList.remove("show");
                        const friendUid = e.currentTarget.getAttribute("data-uid");
                        const friendName = e.currentTarget.getAttribute("data-fullname");
                        
                        if (await showConfirm({ title: "Block User", message: `Are you sure you want to block <strong>${friendName}</strong>? This will remove them from your friends, reject future requests, and permanently delete your private chat.`, confirmText: "Block", type: "danger" })) {
                            try {
                                await blockUser(currentUserInfo, friendUid);
                                if (selectedchat) {
                                    const openMid = document.getElementById("chat-name").getAttribute("mid");
                                    if (!openMid) {
                                        document.getElementById("msg-list").innerHTML = "";
                                        document.getElementById("msg-header").classList.remove("show");
                                        document.getElementById("msg-input-bar").classList.remove("show");
                                        selectedchat = null;
                                        if (unsubscribe) unsubscribe();
                                        notselected = true;
                                    }
                                }
                            } catch (err) {
                                showToast(err.message || "Error blocking user.", "error");
                            }
                        }
                    });

                    li.querySelector(".friend-chat-btn").addEventListener("click", async (e) => {
                        e.stopPropagation();
                        const btn = e.currentTarget;
                        const targetFriend = {
                            uid: btn.getAttribute("data-uid"),
                            username: btn.getAttribute("data-username"),
                            fullName: btn.getAttribute("data-fullname")
                        };
                        try {
                            btn.disabled = true;
                            const mid = await startDirectChat(currentUserInfo, targetFriend);
                            // Hide friends hover menu
                            friendsMenu.style.display = "none";
                            // Highlight the newly created/opened chat
                            // const chatlist = await getchatlist(user.uid)
                            // let chat 
                            // for (const i in chatlist) {
                            //     if(mid == getmidchatlist(chatlist[i])){
                            //         chat = chatlist[i]
                            //         break
                            //     }
                            // }
                            // let list = document.querySelectorAll('#chats-list li')
                            // list.forEach(item => {
                            //     if(item.textContent == dname(chat)){
                            //         item.click()
                            //     }
                            // })
                            const chatlist = document.querySelectorAll('#chats-list li')
                            chatlist.forEach((chatt)=>{
                                if(chatt.getAttribute('mid')==mid){
                                    chatt.click()
                                }
                            })
                        } catch (err) {
                            console.error("Error starting direct chat:", err);
                        } finally {
                            btn.disabled = false;
                        }
                    });

                    friendsListContainer.appendChild(li);
                });
            }
        };

        const renderIncomingRequests = (requests) => {
            const container = document.getElementById("requests-list-container");
            container.innerHTML = "";

            if (requests.length === 0) {
                container.className = "friends-empty-state";
                container.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="8.5" cy="7" r="4"></circle>
                        <line x1="20" y1="8" x2="20" y2="14"></line>
                        <line x1="23" y1="11" x2="17" y2="11"></line>
                    </svg>
                    <p>No pending requests.</p>
                `;
            } else {
                container.className = "requests-list";
                requests.forEach(req => {
                    const li = document.createElement("li");
                    li.innerHTML = `
                        <div class="request-header">
                           <div class="request-info">
                               <span class="request-sender-name">${req.fullName}</span>
                               <span class="request-sender-username">@${req.username}</span>
                           </div>
                        </div>
                        <div class="request-message">"${req.message}"</div>
                        <div class="request-actions">
                           <button class="btn-accept" data-uid="${req.uid}" data-username="${req.username}" data-fullname="${req.fullName}">Accept</button>
                           <button class="btn-reject" data-uid="${req.uid}" data-username="${req.username}" data-fullname="${req.fullName}">Reject</button>
                        </div>
                    `;

                    li.querySelector(".btn-accept").addEventListener("click", async (e) => {
                        const btn = e.currentTarget;
                        const requester = {
                            uid: btn.getAttribute("data-uid"),
                            username: btn.getAttribute("data-username"),
                            fullName: btn.getAttribute("data-fullname")
                        };
                        try {
                            btn.disabled = true;
                            btn.textContent = "Saving...";
                            await acceptFriendRequest(currentUserInfo, requester);
                        } catch (err) {
                            console.error("Error accepting request:", err);
                        }
                    });

                    li.querySelector(".btn-reject").addEventListener("click", async (e) => {
                        const btn = e.currentTarget;
                        const requester = {
                            uid: btn.getAttribute("data-uid"),
                            username: btn.getAttribute("data-username"),
                            fullName: btn.getAttribute("data-fullname")
                        };
                        try {
                            btn.disabled = true;
                            btn.textContent = "Saving...";
                            await rejectFriendRequest(currentUserInfo, requester);
                        } catch (err) {
                            console.error("Error rejecting request:", err);
                        }
                    });

                    container.appendChild(li);
                });
            }
        };

        const renderSentRequests = (sentReqs) => {
            const container = document.getElementById("status-list-container");
            container.innerHTML = "";

            if (sentReqs.length === 0) {
                container.className = "friends-empty-state";
                container.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    <p>No sent requests.</p>
                `;
            } else {
                container.className = "status-list";
                const sorted = [...sentReqs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                sorted.forEach(req => {
                    const li = document.createElement("li");
                    li.innerHTML = `
                        <div class="status-header">
                           <div class="status-info">
                               <span class="status-target-name">${req.fullName} (@${req.username})</span>
                           </div>
                           <span class="status-badge ${req.status}">${req.status}</span>
                        </div>
                        <div class="request-message">"${req.message}"</div>
                    `;
                    container.appendChild(li);
                });
            }
        };

        const updateFriendsBadges = (count) => {
            const sidebarBadge = document.getElementById("friends-badge");
            const tabBadge = document.getElementById("requests-tab-badge");
            if (count > 0) {
                sidebarBadge.style.display = "flex";
                sidebarBadge.textContent = count;
                tabBadge.style.display = "inline-block";
                tabBadge.textContent = count;
            } else {
                sidebarBadge.style.display = "none";
                tabBadge.style.display = "none";
            }
        };

        // Blocked list container
        const blockedListContainer = document.getElementById("blocked-list-container");
        
        const renderBlockedList = (blockedToRender) => {
            blockedListContainer.innerHTML = "";
            if (blockedToRender.length === 0) {
                blockedListContainer.innerHTML = `
                    <div class="friends-empty-state">
                        <p>No blocked users.</p>
                    </div>
                `;
            } else {
                blockedToRender.forEach(blocked => {
                    const li = document.createElement("li");
                    li.innerHTML = `
                        <div class="blocked-info">
                            <span class="blocked-name">${blocked.fullName}</span>
                            <span class="blocked-username">@${blocked.username}</span>
                        </div>
                        <button class="unblock-btn" data-uid="${blocked.uid}">Unblock</button>
                    `;
                    li.querySelector(".unblock-btn").addEventListener("click", async (e) => {
                        const targetUid = e.target.getAttribute("data-uid");
                        try {
                            e.target.disabled = true;
                            e.target.textContent = "Unblocking...";
                            await unblockUser(currentUserInfo, targetUid);
                        } catch (err) {
                            showToast(err.message || "Error unblocking user.", "error");
                        }
                    });
                    blockedListContainer.appendChild(li);
                });
            }
        };

        // Listen for real-time updates in the friends subcollection
        onSnapshot(collection(db, "users", user.uid, "friends"), async (snapshot) => {
            const newFriendsList = [];
            const blockedList = [];
            let incomingRequests = [];
            let sentRequests = [];

            snapshot.docs.forEach(docSnap => {
                const docId = docSnap.id;
                if (docId === "req") {
                    incomingRequests = docSnap.data().incomingRequests || [];
                } else if (docId === "pastReqsent") {
                    sentRequests = docSnap.data().history || [];
                } else if (docId !== "pastReq") {
                    const fData = docSnap.data();
                    if (fData.reqStatus === "accepted") {
                        newFriendsList.push(fData);
                    } else if (fData.reqStatus === "blocked") {
                        blockedList.push(fData);
                    }
                }
            });

            // Resolve friend profile details (username, fullname)
            const resolvedFriends = [];
            for (const f of newFriendsList) {
                if (resolvedUserCache[f.uid]) {
                    resolvedFriends.push({ ...f, ...resolvedUserCache[f.uid] });
                } else {
                    try {
                        const fUserDoc = await getDoc(doc(db, "users", f.uid));
                        if (fUserDoc.exists()) {
                            const fUserData = fUserDoc.data();
                            resolvedUserCache[f.uid] = {
                                username: fUserData.username,
                                fullName: fUserData.fullName
                            };
                            resolvedFriends.push({ ...f, ...resolvedUserCache[f.uid] });
                        }
                    } catch (err) {
                        console.error("Error fetching friend info:", err);
                    }
                }
            }

            // Resolve blocked user profiles
            const resolvedBlocked = [];
            for (const b of blockedList) {
                if (resolvedUserCache[b.uid]) {
                    resolvedBlocked.push({ ...b, ...resolvedUserCache[b.uid] });
                } else {
                    try {
                        const bUserDoc = await getDoc(doc(db, "users", b.uid));
                        if (bUserDoc.exists()) {
                            const bUserData = bUserDoc.data();
                            resolvedUserCache[b.uid] = {
                                username: bUserData.username,
                                fullName: bUserData.fullName
                            };
                            resolvedBlocked.push({ ...b, ...resolvedUserCache[b.uid] });
                        }
                    } catch (err) {
                        console.error("Error fetching blocked info:", err);
                    }
                }
            }

            currentFriends = resolvedFriends;
            renderFriendsList(currentFriends);
            renderIncomingRequests(incomingRequests);
            renderSentRequests(sentRequests);
            renderBlockedList(resolvedBlocked);
            updateFriendsBadges(incomingRequests.length);
        });

        // chat display
        const chatlist = document.getElementById("chats-list")
        const centerScreen = document.querySelector(".center-screen")
        const backBtn = document.getElementById("back-btn")
        const msginputEl = document.getElementById("msg-input")

        const autoResize = () => {
            if (msginputEl) {
                msginputEl.style.height = "auto";
                msginputEl.style.height = msginputEl.scrollHeight + "px";
            }
        };

        let selectedchat = null
        let unsubscribe = null;
        let notselected = true
        let currentSelectedMid = null;
        chatlist.addEventListener("click", async(e) => {
            let mid = e.target.getAttribute('mid')
            if (e.target.tagName !== "LI") return
            currentSelectedMid = mid;
            selectedchat = e.target.innerHTML;
            selectedchat = selectedchat.replace("&amp;","&")
            let chat = document.querySelectorAll("#chat-name")
            chat.forEach((chat) => {
                chat.innerHTML = selectedchat;
                chat.setAttribute('mid', mid)
            })
            document.getElementById("msg-list").innerHTML = "";
            if (msginputEl) {
                msginputEl.value = "";
                autoResize();
            }
            if (centerScreen) {
                centerScreen.classList.add("show-messages");
            }

            document.getElementById("chat-setting-menu")?.classList.remove("show");
            document.getElementById("chat-setting-backdrop")?.classList.remove("show");
            document.getElementById("chat-setting-backdrop")?.setAttribute("aria-hidden", "true");

            if (window.matchMedia("(max-width: 768px)").matches) {
                document.getElementById("profile-setting")?.classList.remove("show");
                document.getElementById("profile")?.classList.remove("active");
                friendsMenu.style.display = "none";
                isFriendsMenuOpen = false;
            }

            if(unsubscribe){
                unsubscribe()
            }

            // Fetch chat details and role
            let chatType = null;
            let userRole = null;
            try {
                const chatDoc = await getDoc(doc(db, "chats", mid));
                if (chatDoc.exists()) {
                    const chatData = chatDoc.data();
                    chatType = chatData.type;
                    if (chatType === "group") {
                        const memberSnap = await getDoc(doc(db, "chats", mid, "members", user.uid));
                        userRole = memberSnap.exists() ? memberSnap.data().role : "member";
                    }
                }
            } catch (err) {
                console.error("Error loading chat type / role:", err);
            }

            // Prevent race condition if user clicked another chat while loading details
            if (currentSelectedMid !== mid) return;

            unsubscribe = onSnapshot(query(collection(db, 'chats',mid, 'messages'), orderBy('timestamp', 'asc')), (snapshot) => {
                snapshot.docChanges().forEach(async (change) => {
                    if (currentSelectedMid !== mid) return;
                    if(change.type === "added"){
                        displaynewmessage(change.doc, user.uid, mid, chatType, userRole)
                    } else if(change.type === "removed") {
                        const msgLi = document.getElementById(`msg-${change.doc.id}`);
                        if (msgLi) {
                            msgLi.remove();
                        }
                    }
                })
            })
            if(notselected){
                if (document.getElementById("temp")) document.getElementById("temp").remove();
                document.getElementById("msg-header").classList.add("show");
                document.getElementById("msg-input-bar").classList.add("show");
                notselected = false
            }
            // const users = await getUsers(await getmid(selectedchat))
            // const memberslist = document.getElementById('members-list')
            // memberslist.innerHTML = ''
            // const getuserdata = async (uid)=>{
            //     const q = await getDocs(query(collection(db,'users'),where('uid','==',uid)))
            //     return q.docs[0].data()
            // }
            // users.forEach(async (users)=>{
            //     const li = document.createElement('li')
            //     let data = await getuserdata(users)
            //     let username = data.username
            //     if (username.length > 10) {
            //         username = username.slice(0,10)+'...'
            //     }
            //     li.innerHTML = username
            //     memberslist.appendChild(li)
            // })
        })

        if (backBtn && centerScreen) {
            backBtn.addEventListener("click", () => {
                centerScreen.classList.remove("show-messages");
            });
        }

        const sendbtn = document.getElementById("send-btn")

        const handleSend = () => {
            if (msginputEl && selectedchat !== null) {
                const msgVal = msginputEl.value.trim();
                if (msgVal !== "") {
                    let mid = document.getElementById('chat-name').getAttribute('mid')
                    sendmsg(msgVal, user, mid);
                    msginputEl.value = "";
                    autoResize();
                }
            }
        };

        if (sendbtn) {
            sendbtn.addEventListener("click", handleSend);
        }

        if (msginputEl) {
            msginputEl.addEventListener("input", autoResize);
            msginputEl.addEventListener("keydown", (e) => {
                if (e.key === "Enter" && e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                }
            });
        }
        const chatname = document.getElementById("chat-name")
        const chatsettingmenu = document.getElementById("chat-setting-menu")
        const chatSettingBackdrop = document.getElementById("chat-setting-backdrop")

        const closeChatSettingMenu = () => {
            chatsettingmenu.classList.remove("show");
            chatSettingBackdrop?.classList.remove("show");
            chatSettingBackdrop?.setAttribute("aria-hidden", "true");
        };

        const openChatSettingMenu = () => {
            chatsettingmenu.classList.add("show");
            if (window.matchMedia("(max-width: 768px)").matches) {
                chatSettingBackdrop?.classList.add("show");
                chatSettingBackdrop?.setAttribute("aria-hidden", "false");
            }
        };

        const appendChatSettingHeader = (menu) => {
            const header = document.createElement("div");
            header.className = "chat-setting-menu-header";
            header.innerHTML = `
                <div class="chat-setting-menu-handle" aria-hidden="true"></div>
                <button type="button" class="chat-setting-close-btn" aria-label="Close settings">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            `;
            header.querySelector(".chat-setting-close-btn").addEventListener("click", (e) => {
                e.stopPropagation();
                closeChatSettingMenu();
            });
            menu.appendChild(header);
        };

        if (backBtn) {
            backBtn.addEventListener("click", closeChatSettingMenu);
        }

        chatSettingBackdrop?.addEventListener("click", closeChatSettingMenu);

        let overName = false;
        let overMenu = false;

        // Helpers for Settings Menu
        const formatDate = (isoString) => {
            if (!isoString) return "N/A";
            const date = new Date(isoString);
            return date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
        };

        const getFriendshipDuration = (isoString) => {
            if (!isoString) return "";
            const start = new Date(isoString);
            const now = new Date();
            const diffTime = Math.abs(now - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays === 1) return "1 day";
            return `${diffDays} days`;
        };

        const postSystemMessage = async (mid, type, targetUid = null, text = "") => {
            const msgref = collection(db, "chats", mid, "messages");
            const senderref = doc(db, "users", user.uid);
            const systemMsg = {
                message: text || type,
                sender: senderref,
                timestamp: new Date(),
                type: type,
                status: (type === "delete_request" || type === "admin_request" || type === "add_member_request") ? "pending" : ""
            };
            if (targetUid) {
                systemMsg.targetUser = doc(db, "users", targetUid);
            }
            await addDoc(msgref, systemMsg);

            await updateDoc(doc(db, "chats", mid), {
                lastMessage: {
                    sender: senderref,
                    message: text || type,
                    timestamp: new Date()
                }
            });
        };

        const deleteGroupChatRef = async (mid) => {
            try {
                const members = await getDocs(collection(db, "chats", mid, "members"));
                const messages = await getDocs(collection(db, "chats", mid, "messages"));

                const batch = writeBatch(db);
                members.forEach(m => {
                    batch.delete(m.ref);
                    batch.update(doc(db, "users", m.data().uid), {
                        chats: arrayRemove(mid)
                    });
                });
                messages.forEach(msg => batch.delete(msg.ref));
                batch.delete(doc(db, "chats", mid));

                await batch.commit();

                document.getElementById("msg-list").innerHTML = "";
                document.getElementById("msg-header").classList.remove("show");
                document.getElementById("msg-input-bar").classList.remove("show");
                selectedchat = null;
                if (unsubscribe) unsubscribe();
                notselected = true;
                closeChatSettingMenu();
                showToast("Group chat deleted.", "success");
            } catch (err) {
                showToast("Error deleting group chat: " + err.message, "error");
            }
        };

        const chatDisplayName = (chatData, chatNameValue) => {
            if (chatData.type === "private") {
                return chatNameValue;
            }
            return chatData.name;
        };

        const showMemberActionsModal = async (mid, currentRole, targetUid, targetFullName, targetUsername, targetRole) => {
            const modal = document.createElement("div");
            modal.className = "member-actions-modal";
            
            const content = document.createElement("div");
            content.className = "member-actions-content";
            
            const title = document.createElement("h4");
            title.textContent = `${targetFullName} (@${targetUsername})`;
            content.appendChild(title);

            const friendSnap = await getDoc(doc(db, "users", user.uid, "friends", targetUid));
            const isFriend = friendSnap.exists() && friendSnap.data().reqStatus === "accepted";
            
            if (!isFriend) {
                const addFriendBtn = document.createElement("button");
                addFriendBtn.className = "action-btn";
                addFriendBtn.textContent = "Send Friend Request";
                addFriendBtn.onclick = async () => {
                    try {
                        addFriendBtn.disabled = true;
                        addFriendBtn.textContent = "Sending...";
                        await sendFriendRequest(currentUserInfo, targetUsername, "Hi! We are in the same group chat.");
                        showToast("Friend request sent!", "success");
                        modal.remove();
                    } catch (err) {
                        showToast(err.message || "Error sending friend request.", "error");
                        addFriendBtn.disabled = false;
                        addFriendBtn.textContent = "Send Friend Request";
                    }
                };
                content.appendChild(addFriendBtn);
            }

            const blockBtn = document.createElement("button");
            blockBtn.className = "action-btn danger";
            blockBtn.textContent = "Block User";
            blockBtn.onclick = async () => {
                if (await showConfirm({ title: "Block User", message: `Are you sure you want to block <strong>${targetFullName}</strong>? They will be removed from your friends list.`, confirmText: "Block", type: "danger" })) {
                    try {
                        await blockUser(currentUserInfo, targetUid);
                        showToast("User blocked.", "success");
                        modal.remove();
                        renderChatSettings(selectedchat, user.uid);
                    } catch (err) {
                        showToast(err.message || "Error blocking user.", "error");
                    }
                }
            };
            content.appendChild(blockBtn);

            if (currentRole === "owner") {
                if (targetRole === "member") {
                    const promoteBtn = document.createElement("button");
                    promoteBtn.className = "action-btn";
                    promoteBtn.textContent = "Promote to Admin";
                    promoteBtn.onclick = async () => {
                        await updateDoc(doc(db, "chats", mid, "members", targetUid), { role: "admin" });
                        await postSystemMessage(mid, "promoted_admin", targetUid, "promoted_admin");
                        showToast("Promoted to Admin!", "success");
                        modal.remove();
                        renderChatSettings(selectedchat, user.uid);
                    };
                    content.appendChild(promoteBtn);
                } else if (targetRole === "admin") {
                    const demoteBtn = document.createElement("button");
                    demoteBtn.className = "action-btn";
                    demoteBtn.textContent = "Demote to Member";
                    demoteBtn.onclick = async () => {
                        await updateDoc(doc(db, "chats", mid, "members", targetUid), { role: "member" });
                        await postSystemMessage(mid, "removed_admin", targetUid, "removed_admin");
                        showToast("Demoted to Member!", "success");
                        modal.remove();
                        renderChatSettings(selectedchat, user.uid);
                    };
                    content.appendChild(demoteBtn);
                }

                const transferBtn = document.createElement("button");
                transferBtn.className = "action-btn danger";
                transferBtn.textContent = "Transfer Ownership";
                transferBtn.onclick = async () => {
                    if (await showConfirm({ title: "Transfer Ownership", message: `Transfer ownership to <strong>${targetFullName}</strong>? You will be demoted to Admin.`, confirmText: "Transfer", type: "warning" })) {
                        const batch = writeBatch(db);
                        batch.update(doc(db, "chats", mid, "members", targetUid), { role: "owner" });
                        batch.update(doc(db, "chats", mid, "members", user.uid), { role: "admin" });
                        await batch.commit();
                        await postSystemMessage(mid, "owner_transfer", targetUid, "owner_transfer");
                        showToast("Ownership transferred!", "success");
                        modal.remove();
                        renderChatSettings(selectedchat, user.uid);
                    }
                };
                content.appendChild(transferBtn);
            }

            const canKick = (currentRole === "owner") || (currentRole === "admin" && targetRole === "member");
            if (canKick) {
                const kickBtn = document.createElement("button");
                kickBtn.className = "action-btn danger";
                kickBtn.textContent = "Kick Member";
                kickBtn.onclick = async () => {
                    if (await showConfirm({ title: "Kick Member", message: `Remove <strong>${targetFullName}</strong> from this group?`, confirmText: "Kick", type: "danger" })) {
                        await deleteDoc(doc(db, "chats", mid, "members", targetUid));
                        await updateDoc(doc(db, "users", targetUid), { chats: arrayRemove(mid) });
                        await postSystemMessage(mid, "kicked", targetUid, "kicked");
                        showToast("Member kicked!", "success");
                        modal.remove();
                        renderChatSettings(selectedchat, user.uid);
                    }
                };
                content.appendChild(kickBtn);
            }

            const closeBtn = document.createElement("button");
            closeBtn.className = "close-btn";
            closeBtn.textContent = "Cancel";
            closeBtn.onclick = () => modal.remove();
            content.appendChild(closeBtn);

            modal.appendChild(content);
            document.body.appendChild(modal);

            modal.onclick = (e) => {
                if (e.target === modal) modal.remove();
            };
        };

        const renderChatSettings = async (mid, currentUid, chatNameValue) => {
            const menu = document.getElementById("chat-setting-menu");
            if (!menu || !mid) return;

            if (!mid) {
                menu.innerHTML = `<p style="padding: 10px; font-size: 14px;">Error loading settings</p>`;
                appendChatSettingHeader(menu);
                return;
            }

            const chatDoc = await getDoc(doc(db, "chats", mid));
            if (!chatDoc.exists()) {
                menu.innerHTML = `<p style="padding: 10px; font-size: 14px;">Chat does not exist</p>`;
                appendChatSettingHeader(menu);
                return;
            }

            const chatData = chatDoc.data();
            menu.innerHTML = "";
            appendChatSettingHeader(menu);

            const titleDiv = document.createElement("div");
            titleDiv.className = "menu-title";
            
            if (chatData.type === "group") {
                const memberSnap = await getDoc(doc(db, "chats", mid, "members", currentUid));
                const currentRole = memberSnap.exists() ? memberSnap.data().role : "member";
                
                if (currentRole === "owner" || currentRole === "admin") {
                    const input = document.createElement("input");
                    input.type = "text";
                    input.value = chatData.name;
                    input.onchange = async () => {
                        const newName = input.value.trim();
                        if (newName && newName !== chatData.name) {
                            await updateDoc(doc(db, "chats", mid), { name: newName });
                            selectedchat = newName;
                            document.querySelectorAll("#chat-name").forEach(cn => {
                                cn.innerHTML = newName;
                            });
                        }
                    };
                    titleDiv.appendChild(input);
                } else {
                    titleDiv.textContent = chatData.name;
                }
            } else {
                titleDiv.textContent = chatDisplayName(chatData, chatNameValue);
            }
            menu.appendChild(titleDiv);

            if (chatData.type === "private") {
                const memberSnap = await getDocs(query(collection(db, "chats", mid, "members"), where("uid", "!=", currentUid)));
                if (memberSnap.empty) return;
                const otherUid = memberSnap.docs[0].data().uid;
                
                const friendSnap = await getDoc(doc(db, "users", currentUid, "friends", otherUid));
                let infoHTML = "Friendship details loading...";
                if (friendSnap.exists() && friendSnap.data().reqStatus === "accepted") {
                    const addAsFriends = friendSnap.data().addAsFriends;
                    infoHTML = `<strong>Friends since:</strong><br>${formatDate(addAsFriends)} (${getFriendshipDuration(addAsFriends)})`;
                } else {
                    infoHTML = "You are not friends with this user.";
                }

                const infoSection = document.createElement("div");
                infoSection.className = "menu-section";
                infoSection.innerHTML = `
                    <div class="section-header">Friendship Info</div>
                    <div class="friend-duration-info">${infoHTML}</div>
                `;
                menu.appendChild(infoSection);

                const actionSection = document.createElement("div");
                actionSection.className = "menu-section";
                actionSection.innerHTML = `<div class="section-header">Actions</div>`;

                const deleteBtn = document.createElement("button");
                deleteBtn.className = "action-btn danger";
                deleteBtn.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    Delete Chat
                `;
                deleteBtn.onclick = async () => {
                    if (await showConfirm({ title: "Request Chat Deletion", message: "This will send a deletion request to the other user. The chat will only be deleted once they accept.", confirmText: "Send Request", type: "warning" })) {
                        try {
                            await postSystemMessage(mid, "delete_request", null, "delete_request");
                            closeChatSettingMenu();
                        } catch (err) {
                            showToast(err.message || "Error request delete.", "error");
                        }
                    }
                };

                const blockBtn = document.createElement("button");
                blockBtn.className = "action-btn danger";
                blockBtn.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
                    </svg>
                    Block User
                `;
                blockBtn.onclick = async () => {
                    if (await showConfirm({ title: "Block User", message: "This will permanently delete your private chat and remove them from your friends.", confirmText: "Block", type: "danger" })) {
                        try {
                            await blockUser(currentUserInfo, otherUid);
                            document.getElementById("msg-list").innerHTML = "";
                            document.getElementById("msg-header").classList.remove("show");
                            document.getElementById("msg-input-bar").classList.remove("show");
                            selectedchat = null;
                            if (unsubscribe) unsubscribe();
                            notselected = true;
                            closeChatSettingMenu();
                        } catch (err) {
                            showToast(err.message || "Error blocking user.", "error");
                        }
                    }
                };

                actionSection.appendChild(deleteBtn);
                actionSection.appendChild(blockBtn);
                menu.appendChild(actionSection);

            } else if (chatData.type === "group") {
                const memberSnap = await getDoc(doc(db, "chats", mid, "members", currentUid));
                const currentRole = memberSnap.exists() ? memberSnap.data().role : "member";

                const membersSection = document.createElement("div");
                membersSection.className = "menu-section";
                membersSection.innerHTML = `
                    <div class="section-header">Members</div>
                    <div class="members-list-container" id="settings-members-list"></div>
                `;
                menu.appendChild(membersSection);

                const listContainer = membersSection.querySelector("#settings-members-list");
                const groupMembersSnap = await getDocs(collection(db, "chats", mid, "members"));
                
                for (const memberDoc of groupMembersSnap.docs) {
                    const mData = memberDoc.data();
                    const mUserDoc = await getDoc(doc(db, "users", mData.uid));
                    if (!mUserDoc.exists()) continue;
                    const mUserData = mUserDoc.data();

                    const item = document.createElement("div");
                    item.className = "member-item";
                    item.innerHTML = `
                        <div class="member-info">
                            <span class="member-username">${mUserData.fullName}</span>
                            <span class="member-role">${mData.role}</span>
                        </div>
                    `;

                    if (mData.uid !== currentUid) {
                        item.onclick = () => {
                            showMemberActionsModal(mid, currentRole, mData.uid, mUserData.fullName, mUserData.username, mData.role);
                        };
                    }
                    listContainer.appendChild(item);
                }

                const actionsSection = document.createElement("div");
                actionsSection.className = "menu-section";
                actionsSection.innerHTML = `<div class="section-header">Group Actions</div>`;

                if (currentRole === "member") {
                    const requestAdminBtn = document.createElement("button");
                    requestAdminBtn.className = "action-btn";
                    requestAdminBtn.innerHTML = `
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                            <circle cx="9" cy="7" r="4"></circle>
                            <polyline points="16 11 18 13 22 9"></polyline>
                        </svg>
                        Request Admin Role
                    `;
                    requestAdminBtn.onclick = async () => {
                        try {
                            await postSystemMessage(mid, "admin_request", null, "admin_request");
                            showToast("Admin request sent.", "success");
                            closeChatSettingMenu();
                        } catch (err) {
                            showToast(err.message || "Error requesting admin.", "error");
                        }
                    };

                    const requestAddBtn = document.createElement("button");
                    requestAddBtn.className = "action-btn";
                    requestAddBtn.innerHTML = `
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                            <circle cx="9" cy="7" r="4"></circle>
                            <line x1="19" y1="8" x2="19" y2="14"></line>
                            <line x1="16" y1="11" x2="22" y2="11"></line>
                        </svg>
                        Request to Add Member
                    `;
                    requestAddBtn.onclick = async () => {
                        const username = prompt("Enter target username to add:");
                        if (!username) return;
                        
                        try {
                            const uQuery = query(collection(db, "users"), where("username", "==", username.trim().toLowerCase()));
                            const snap = await getDocs(uQuery);
                            if (snap.empty) {
                                showToast("User not found.", "warning");
                                return;
                            }
                            const targetUid = snap.docs[0].data().uid;

                            const curFriendRef = doc(db, "users", currentUid, "friends", targetUid);
                            const curFriendSnap = await getDoc(curFriendRef);
                            if (curFriendSnap.exists() && curFriendSnap.data().reqStatus === "blocked") {
                                showToast("You have blocked this user. Unblock them first.", "warning");
                                return;
                            }
                            const targetFriendRef = doc(db, "users", targetUid, "friends", currentUid);
                            const targetFriendSnap = await getDoc(targetFriendRef);
                            if (targetFriendSnap.exists() && targetFriendSnap.data().reqStatus === "blocked") {
                                showToast("You cannot add this user to the group.", "warning");
                                return;
                            }

                            await postSystemMessage(mid, "add_member_request", targetUid, "add_member_request");
                            showToast("Member addition request sent.", "success");
                            closeChatSettingMenu();
                        } catch (err) {
                            showToast(err.message || "Error requesting addition.", "error");
                        }
                    };

                    actionsSection.appendChild(requestAdminBtn);
                    actionsSection.appendChild(requestAddBtn);

                } else if (currentRole === "admin" || currentRole === "owner") {
                    const addDirectBtn = document.createElement("button");
                    addDirectBtn.className = "action-btn";
                    addDirectBtn.innerHTML = `
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                            <circle cx="9" cy="7" r="4"></circle>
                            <line x1="19" y1="8" x2="19" y2="14"></line>
                            <line x1="16" y1="11" x2="22" y2="11"></line>
                        </svg>
                        Add Member Directly
                    `;
                    addDirectBtn.onclick = async () => {
                        const username = prompt("Enter username to add directly:");
                        if (!username) return;

                        try {
                            const uQuery = query(collection(db, "users"), where("username", "==", username.trim().toLowerCase()));
                            const snap = await getDocs(uQuery);
                            if (snap.empty) {
                                showToast("User not found.", "warning");
                                return;
                            }
                            const targetUid = snap.docs[0].data().uid;

                            const curFriendRef = doc(db, "users", currentUid, "friends", targetUid);
                            const curFriendSnap = await getDoc(curFriendRef);
                            if (curFriendSnap.exists() && curFriendSnap.data().reqStatus === "blocked") {
                                showToast("You have blocked this user. Unblock them first.", "warning");
                                return;
                            }
                            const targetFriendRef = doc(db, "users", targetUid, "friends", currentUid);
                            const targetFriendSnap = await getDoc(targetFriendRef);
                            if (targetFriendSnap.exists() && targetFriendSnap.data().reqStatus === "blocked") {
                                showToast("You cannot add this user to the group.", "warning");
                                return;
                            }

                            await setDoc(doc(db, "chats", mid, "members", targetUid), {
                                uid: targetUid,
                                role: "member",
                                joined: serverTimestamp()
                            });
                            await updateDoc(doc(db, "users", targetUid), {
                                chats: arrayUnion(mid)
                            });
                            await postSystemMessage(mid, "member_joined", targetUid, "member_joined");
                            showToast("Member added successfully!", "success");
                            closeChatSettingMenu();
                        } catch (err) {
                            showToast(err.message || "Error adding member.", "error");
                        }
                    };
                    actionsSection.appendChild(addDirectBtn);
                }

                const leaveBtn = document.createElement("button");
                leaveBtn.className = "action-btn danger";
                leaveBtn.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16 17 21 12 16 7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                    Leave Group
                `;
                leaveBtn.onclick = async () => {
                    if (currentRole === "owner") {
                        const groupMembersSnap = await getDocs(collection(db, "chats", mid, "members"));
                        if (groupMembersSnap.size > 1) {
                            showToast("You must transfer ownership to another member before leaving.", "warning");
                            return;
                        }
                        if (await showConfirm({ title: "Delete Group", message: "You are the only member left. Leaving will permanently delete this group and all its messages.", confirmText: "Delete & Leave", type: "danger" })) {
                            await deleteGroupChatRef(mid);
                        }
                        return;
                    }

                    if (await showConfirm({ title: "Leave Group", message: "Are you sure you want to leave this group? You will no longer have access to its messages.", confirmText: "Leave", type: "warning" })) {
                        try {
                            await deleteDoc(doc(db, "chats", mid, "members", currentUid));
                            await updateDoc(doc(db, "users", currentUid), {
                                chats: arrayRemove(mid)
                            });
                            await postSystemMessage(mid, "member_left", null, "member_left");
                            
                            document.getElementById("msg-list").innerHTML = "";
                            document.getElementById("msg-header").classList.remove("show");
                            document.getElementById("msg-input-bar").classList.remove("show");
                            selectedchat = null;
                            if (unsubscribe) unsubscribe();
                            notselected = true;
                            closeChatSettingMenu();
                        } catch (err) {
                            showToast(err.message || "Error leaving group.", "error");
                        }
                    }
                };
                actionsSection.appendChild(leaveBtn);

                if (currentRole === "owner") {
                    const deleteGroupBtn = document.createElement("button");
                    deleteGroupBtn.className = "action-btn danger";
                    deleteGroupBtn.innerHTML = `
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                        Delete Group
                    `;
                    deleteGroupBtn.onclick = async () => {
                        if (await showConfirm({ title: "Delete Group", message: "This action is irreversible. All messages and members will be permanently removed.", confirmText: "Delete Group", type: "danger" })) {
                            await deleteGroupChatRef(mid);
                        }
                    };
                    actionsSection.appendChild(deleteGroupBtn);
                }

                menu.appendChild(actionsSection);
            }
        };

        chatname.addEventListener("click", (e) => {
            e.stopPropagation();
            const willOpen = !chatsettingmenu.classList.contains("show");
            if (willOpen) {
                openChatSettingMenu();
                renderChatSettings(document.getElementById("chat-name").getAttribute("mid"), user.uid, selectedchat);
            } else {
                closeChatSettingMenu();
            }
        });

        chatsettingmenu.addEventListener("click", (e) => {
            e.stopPropagation();
        });

        document.addEventListener("click", (e) => {
            if (!chatsettingmenu.contains(e.target) && 
                !chatname.contains(e.target) && 
                !e.target.closest(".member-actions-modal") &&
                e.target !== chatSettingBackdrop) {
                closeChatSettingMenu();
            }
            if (!e.target.closest(".msg-options-container")) {
                document.querySelectorAll(".msg-options-dropdown").forEach(d => {
                    d.classList.remove("show");
                });
            }
        });
    })
})


