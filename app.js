
import { auth, provider, db, authReady } from "./firebase.js";

import {
  signInWithRedirect,
  getRedirectResult,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  ref,
  get,
  set,
  runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const $ = (id) => document.getElementById(id);

const screens = ["login", "setup", "chats"];

function showScreen(name) {
  screens.forEach(id => {
    const screen = $(id);
    if (screen) screen.hidden = id !== name;
  });
}

function status(id, message) {
  const element = $(id);
  if (element) element.textContent = message;
}

async function startGoogleLogin() {
  try {
    await authReady;
    status("authStatus", "Opening Google sign-in...");
    await signInWithRedirect(auth, provider);
  } catch (error) {
    status("authStatus", error.message);
  }
}

async function saveUsername() {
  const user = auth.currentUser;
  if (!user) return;

  const username = $("usernameInput").value
    .trim()
    .toLowerCase()
    .replace(/^@/, "");

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    status("setupStatus", "Use 3–20 letters, numbers or underscores.");
    return;
  }

  status("setupStatus", "Checking username...");

  try {
    const usernameRef = ref(db, `usernames/${username}`);

    const result = await runTransaction(usernameRef, current => {
      if (current === null) return user.uid;
      return;
    });

    if (!result.committed) {
      status("setupStatus", "That username is already taken.");
      return;
    }

    await set(ref(db, `users/${user.uid}`), {
      username,
      displayName: user.displayName || "",
      createdAt: Date.now()
    });

    showScreen("chats");
  } catch (error) {
    status(
      "setupStatus",
      "Database access is locked. We must configure secure rules first."
    );
    console.error(error);
  }
}

async function initialize() {
  try {
    await authReady;
    await getRedirectResult(auth);
  } catch (error) {
    status("authStatus", error.message);
  }

  onAuthStateChanged(auth, async user => {
    if (!user) {
      showScreen("login");
      return;
    }

    try {
      const snapshot = await get(ref(db, `users/${user.uid}`));

      if (snapshot.exists() && snapshot.val().username) {
        showScreen("chats");
      } else {
        showScreen("setup");
      }
    } catch (error) {
      showScreen("setup");
      status("setupStatus", "Database is locked. Secure rules are needed.");
    }
  });
}

$("googleBtn")?.addEventListener("click", startGoogleLogin);
$("saveUsername")?.addEventListener("click", saveUsername);

$("logoutBtn")?.addEventListener("click", async () => {
  await signOut(auth);
});

initialize();
