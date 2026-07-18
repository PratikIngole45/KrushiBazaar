import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBanh92AAGKgFfEr_BlF_tBnsWfrVHbYAE",
  authDomain: "krushibazaar-33768.firebaseapp.com",
  projectId: "krushibazaar-33768",
  storageBucket: "krushibazaar-33768.firebasestorage.app",
  messagingSenderId: "419121355804",
  appId: "1:419121355804:web:0f4dbbb4d67441a0ef53d9",
  measurementId: "G-4GT11TE3HX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
