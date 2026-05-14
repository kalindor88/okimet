import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAF5QzaeEfABfKdBZcnMmfMTJhXhGpwuxk",
  authDomain: "okimet-47075.firebaseapp.com",
  projectId: "okimet-47075",
  storageBucket: "okimet-47075.firebasestorage.app",
  messagingSenderId: "755000098830",
  appId: "1:755000098830:web:fed06a91f0886f3dcc3c5f",
  measurementId: "G-NL6W633ZB8"
};

const app = initializeApp(firebaseConfig);

export const db   = getFirestore(app);
export const auth = getAuth(app);

export default app;