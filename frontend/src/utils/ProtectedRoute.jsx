import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "./authContextValue";

// Redirects before rendering. Admin pages also wait until the server has
// confirmed the role, because the saved copy in the browser can be edited.
// (The backend checks the role again on every admin request regardless.)
const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { isLogin, isAdmin, verified } = useContext(AuthContext);
  if (!isLogin) return <Navigate to="/" replace />;
  if (adminOnly && !verified) return <p className="muted">Checking your access…</p>;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
};

export default ProtectedRoute;
