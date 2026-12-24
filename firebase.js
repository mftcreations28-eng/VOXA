
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  getDatabase
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCwVWqVNXq-OCpHL-WNR9C-CMTxvcSREtw",
  authDomain: "voxa-92e04.firebaseapp.com",
  databaseURL: "https://voxa-92e04-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "voxa-92e04",
  storageBucket: "voxa-92e04.firebasestorage.app",
  messagingSenderId: "445590589118",
  appId: "1:445590589118:web:1f3ecf0fd7cf24d60b18ef"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const provider = new GoogleAuthProvider();

export const db = getDatabase(app);

export const authReady = setPersistence(
  auth,
  browserLocalPersistence
);

export default app;

