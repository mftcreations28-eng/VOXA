
import { db, auth } from "./firebase.js";
import {
  ref,
  push,
  set,
  get,
  onValue,
  query,
  orderByChild,
  equalTo
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const $ = (id) => document.getElementById(id);

let activeChat = null;
let stopListening = null;

export async function findUser(username) {
  const clean = username.trim().toLowerCase().replace(/^@/, "");

  if (!clean) throw new Error("Enter a username.");

  const snapshot = await get(ref(db, `usernames/${clean}`));

  if (!snapshot.exists()) {
    throw new Error("Username not found.");
  }

  const uid = snapshot.val();

  if (uid === auth.currentUser?.uid) {
    throw new Error("You cannot start a chat with yourself.");
  }

  const userSnapshot = await get(ref(db, `users/${uid}`));

  if (!userSnapshot.exists()) {
    throw new Error("User profile not found.");
  }

  return { uid, ...userSnapshot.val() };
}

export async function openChat(otherUid) {
  if (!auth.currentUser) throw new Error("Sign in first.");

  const myUid = auth.currentUser.uid;
  const chatId = [myUid, otherUid].sort().join("_");

  activeChat = chatId;

  if (stopListening) stopListening();

  const messagesRef = ref(db, `chats/${chatId}/messages`);

  stopListening = onValue(messagesRef, (snapshot) => {
    const messages = [];

    snapshot.forEach((child) => {
      messages.push({
        id: child.key,
        ...child.val()
      });
    });

    renderMessages(messages);
  });

  return chatId;
}

export async function sendMessage(text) {
  if (!auth.currentUser || !activeChat) {
    throw new Error("Open a chat first.");
  }

  const content = text.trim();
  if (!content) return;

  const messageRef = push(
    ref(db, `chats/${activeChat}/messages`)
  );

  await set(messageRef, {
    sender: auth.currentUser.uid,
    type: "text",
    text: content,
    createdAt: Date.now()
  });
}

function renderMessages(messages) {
  const area = $("messages");
  if (!area) return;

  area.innerHTML = "";

  messages.forEach((message) => {
    const item = document.createElement("div");

    item.className =
      message.sender === auth.currentUser?.uid
        ? "message mine"
        : "message theirs";

    item.textContent =
      message.type === "text"
        ? message.text
        : "Voice message";

    area.appendChild(item);
  });

  area.scrollTop = area.scrollHeight;
}

export function closeChat() {
  if (stopListening) stopListening();
  stopListening = null;
  activeChat = null;
}
