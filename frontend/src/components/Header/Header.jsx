import { useContext } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import styles from "./Header.module.css";
import { AuthContext } from "../../utils/authContextValue";
import Wordmark from "../ui/Wordmark";

const Header = () => {
  const navigate = useNavigate();
  const { userInfo, logout } = useContext(AuthContext);

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const linkClass = ({ isActive }) => (isActive ? `${styles.Link} ${styles.Active}` : styles.Link);

  return (
    <header className={styles.Header}>
      <div className={styles.Inner}>
        <NavLink to="/dashboard" className={styles.Brand} aria-label="Resume Scorer home">
          <Wordmark />
        </NavLink>

        <nav className={styles.Nav} aria-label="Main">
          <NavLink to="/dashboard" className={linkClass}>
            Check a resume
          </NavLink>
          <NavLink to="/history" className={linkClass}>
            History
          </NavLink>
          {userInfo?.role === "admin" && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className={styles.User}>
          {userInfo?.photoUrl && (
            <img className={styles.Avatar} src={userInfo.photoUrl} alt="" referrerPolicy="no-referrer" />
          )}
          <span className={styles.Name}>{userInfo?.name}</span>
          <button type="button" className={styles.SignOut} onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
