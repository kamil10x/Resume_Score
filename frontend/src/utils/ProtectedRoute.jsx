import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "./authContextValue";

// Redirects before rendering (the old HOC rendered the page first, then
// redirected, and also broke the Rules of Hooks).
const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { isLogin, userInfo } = useContext(AuthContext);
  if (!isLogin) return <Navigate to="/" replace />;
  if (adminOnly && userInfo?.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
};

export default ProtectedRoute;
