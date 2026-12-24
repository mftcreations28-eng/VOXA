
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

const screens = {
  login: $("login"),
  setup: $("setup"),
  chats: $("chats")
};

function showScreen(name) {
  Object.values(screens).forEach(screen => {
    screen?.classList.add("hidden");
  });

  screens[name]?.classList.remove("hidden");
}

function showError(id, message) {
  const element = $(id);
  if (element) element.textContent = message;
}

// GOOGLE AUTHENTICATION

async function initializeVOXA() {
  try {
    await authReady;
    await getRedirectResult(auth);

    onAuthStateChanged(auth, async user => {
      if (!user) {
        showScreen("login");
        return;
      }

      try {
        const profile = await get(ref(db, `users/${user.uid}`));

        if (profile.exists() && profile.val().username) {
          displayUser(profile.val().username);
          showScreen("chats");
        } else {
          showScreen("setup");
        }
      } catch (error) {
        showError("setupError", "Account database unavailable: " + error.message);
        showScreen("setup");
      }
    });

  } catch (error) {
    showError("loginError", "VOXA sign-in error: " + error.message);
    showScreen("login");
  }
}

$("googleBtn")?.addEventListener("click", async () => {
  try {
    showError("loginError", "Connecting to Google...");
    await authReady;
    await signInWithRedirect(auth, provider);
  } catch (error) {
    showError("loginError", error.message);
  }
});

// USERNAME REGISTRATION

$("saveUsername")?.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user) {
    showError("setupError", "Please sign in first.");
    return;
  }

  const username = $("username").value
    .trim()
    .toLowerCase()
    .replace(/^@/, "");

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    showError("setupError", "Use 3–20 letters, numbers or underscores.");
    return;
  }

  const button = $("saveUsername");
  button.disabled = true;
  button.textContent = "Creating account...";

  try {
    const usernameRef = ref(db, `usernames/${username}`);

    const result = await runTransaction(usernameRef, current => {
      if (current === null) {
        return { uid: user.uid };
      }
      return;
    });

    if (!result.committed && result.snapshot.val()?.uid !== user.uid) {
      throw new Error("That username is already taken.");
    }

    await set(ref(db, `users/${user.uid}`), {
      uid: user.uid,
      username,
      displayName: user.displayName || username,
      createdAt: Date.now()
    });

    displayUser(username);
    showScreen("chats");

  } catch (error) {
    showError("setupError", error.message);
  } finally {
    button.disabled = false;
    button.textContent = "Continue";
  }
});

function displayUser(username) {
  if ($("profileName")) {
    $("profileName").textContent = "@" + username;
  }
}

// SIGN OUT

$("logoutBtn")?.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showScreen("login");
  } catch (error) {
    alert(error.message);
  }
});

// USER SEARCH

$("searchBtn")?.addEventListener("click", async () => {
  const username = $("searchUser").value
    .trim()
    .toLowerCase()
    .replace(/^@/, "");

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    alert("Enter a valid username.");
    return;
  }

  try {
    const result = await get(ref(db, `usernames/${username}`));

    if (!result.exists()) {
      alert("No VOXA user found with that username.");
      return;
    }

    alert("User found! Private conversation creation is the next module.");
  } catch (error) {
    alert("Search unavailable: " + error.message);
  }
});

initializeVOXA();

