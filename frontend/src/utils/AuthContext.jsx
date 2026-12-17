import { useCallback, useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "./firebase";
import { AuthContext } from "./authContextValue";
import { clearDraft } from "./draftStore";
import axios from "./axios";

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("userInfo")) || null;
  } catch {
    return null;
  }
};

const AuthProvider = ({ children }) => {
  const [userInfo, setUserInfoState] = useState(readStoredUser);
  // The copy in localStorage can be edited by anyone with DevTools, so the
  // role isn't trusted until the server has confirmed it this session.
  const [verified, setVerified] = useState(false);

  const setUserInfo = useCallback((user) => {
    if (user) localStorage.setItem("userInfo", JSON.stringify(user));
    else localStorage.removeItem("userInfo");
    setUserInfoState(user);
  }, []);

  const logout = useCallback(async () => {
    clearDraft();
    setVerified(false);
    setUserInfo(null);
    localStorage.removeItem("isLogin");
    await signOut(auth).catch(() => {});
  }, [setUserInfo]);

  useEffect(() => {
    const onExpired = () => logout();
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [logout]);

  const signedInId = userInfo?._id;
  useEffect(() => {
    if (!signedInId) return;
    let cancelled = false;
    axios
      .get("/api/user/me")
      .then(({ data }) => {
        if (cancelled) return;
        setUserInfo(data.user);
        setVerified(true);
      })
      .catch(() => {
        // 401 is handled by the axios interceptor (signs out); for network
        // errors keep the user signed in but leave admin access unconfirmed.
      });
    return () => {
      cancelled = true;
    };
  }, [signedInId, setUserInfo]);

  const isLogin = Boolean(userInfo);
  const isAdmin = verified && userInfo?.role === "admin";

  const markVerified = useCallback((user) => {
    setUserInfo(user);
    setVerified(true);
  }, [setUserInfo]);

  return (
    <AuthContext.Provider value={{ isLogin, isAdmin, verified, userInfo, setUserInfo: markVerified, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
