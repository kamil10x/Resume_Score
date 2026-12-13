import { lazy, Suspense, useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import Header from "./components/Header/Header";
import Login from "./components/Login/Login";
import ProtectedRoute from "./utils/ProtectedRoute";
import { AuthContext } from "./utils/authContextValue";

// Code-split the signed-in pages so the sign-in screen loads faster.
const Dashboard = lazy(() => import("./components/DashBoard/Dashboard"));
const History = lazy(() => import("./components/History/History"));
const Admin = lazy(() => import("./components/Admin/Admin"));

function App() {
  const { isLogin } = useContext(AuthContext);

  if (!isLogin) {
    return (
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <>
      <Header />
      <main className="AppMain">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute adminOnly><Admin /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}

export default App;
