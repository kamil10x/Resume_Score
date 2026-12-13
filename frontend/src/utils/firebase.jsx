import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Firebase web config is public by design (security comes from Firebase rules
// and backend token verification), but env vars let you swap projects easily.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBiw2aasKdofBvS7JAFilm71TTiEAywyr0",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "resume-ai-scorer-2f685.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "resume-ai-scorer-2f685",
  storageBucket: "resume-ai-scorer-2f685.firebasestorage.app",
  messagingSenderId: "967216479871",
  appId: "1:967216479871:web:d94e4a473eb496389ac94a",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

export { auth, provider };
