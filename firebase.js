import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCz5VzOkep83RU8HNyJBDtfOj6MixTkClI",
  authDomain: "shoperz-a0cbf.firebaseapp.com",
  projectId: "shoperz-a0cbf",
  storageBucket: "shoperz-a0cbf.firebasestorage.app",
  messagingSenderId: "272063775633",
  appId: "1:272063775633:web:59b920274a9bd280789030",
  measurementId: "G-FD5EZHE9CP"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);
export const auth = getAuth(app);

export const ensureAuth = async () => {
  if (!auth.currentUser) {
    await signInAnonymously(auth);
  }
  return auth.currentUser;
};
