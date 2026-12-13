import axios from "axios";
import { auth } from "./firebase";

export const API_URL =
  import.meta.env.VITE_API_URL || "https://resume-score-a4ai.onrender.com";

const instance = axios.create({ baseURL: API_URL, timeout: 90000 });

// Attach the Firebase ID token to every request. getIdToken() is cached and
// only refreshes when the token is about to expire, so this is fast.
instance.interceptors.request.use(async (config) => {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the session is no longer valid, tell the app to log out.
instance.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) window.dispatchEvent(new Event("auth:expired"));
    return Promise.reject(err);
  }
);

export const getErrorMessage = (err, fallback = "Something went wrong") =>
  err?.response?.data?.message ||
  (err?.code === "ECONNABORTED" ? "The server took too long to respond. Please try again." : null) ||
  fallback;

// Fire-and-forget request that wakes the backend (Render free tier sleeps
// when idle). Called as soon as the app loads so the server is warm by the
// time the user finishes the Google popup.
let warmUpPromise;
export const warmUpServer = () => {
  warmUpPromise ??= fetch(`${API_URL}/health`).catch(() => {});
  return warmUpPromise;
};

export default instance;
