// src/Firebase/Firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, browserLocalPersistence, setPersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";



// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAe1VF3ttoH51joExOiFMxTrjErRNDo8qc",
  authDomain: "chat-b6488.firebaseapp.com",
  databaseURL: "https://chat-b6488-default-rtdb.firebaseio.com",
  projectId: "chat-b6488",
  storageBucket: "chat-b6488.appspot.com",
  messagingSenderId: "69806751354",
  appId: "1:69806751354:web:b32628c3ec4a4be94445c3",
  measurementId: "G-5F1BQRNRJC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

setPersistence(auth, browserLocalPersistence);
// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Initialize Cloud Storage and get a reference to the service
export const storage = getStorage(app);

export default app;