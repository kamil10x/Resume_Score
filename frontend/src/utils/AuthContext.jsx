import { useCallback, useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "./firebase";
import { AuthContext } from "./authContextValue";
import { clearDraft } from "./draftStore";

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("userInfo")) || null;
  } catch {
    return null;
  }
};

const AuthProvider = ({ children }) => {
  const [userInfo, setUserInfoState] = useState(readStoredUser);

  const setUserInfo = useCallback((user) => {
    if (user) localStorage.setItem("userInfo", JSON.stringify(user));
    else localStorage.removeItem("userInfo");
    setUserInfoState(user);
  }, []);

  const logout = useCallback(async () => {
    clearDraft();
    setUserInfo(null);
    localStorage.removeItem("isLogin");
    await signOut(auth).catch(() => {});
  }, [setUserInfo]);

  useEffect(() => {
    const onExpired = () => logout();
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [logout]);

  const isLogin = Boolean(userInfo);

  return (
    <AuthContext.Provider value={{ isLogin, userInfo, setUserInfo, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
