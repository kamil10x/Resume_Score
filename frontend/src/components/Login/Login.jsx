import { useContext, useState } from "react";
import { signInWithPopup, signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import styles from "./Login.module.css";
import { auth, provider } from "../../utils/firebase";
import { AuthContext } from "../../utils/authContextValue";
import axios, { getErrorMessage, warmUpServer } from "../../utils/axios";
import { GoogleIcon } from "../ui/Icons";
import Wordmark from "../ui/Wordmark";
import GradeMark from "../ui/GradeMark";

const Login = () => {
  const { setUserInfo } = useContext(AuthContext);
  const navigate = useNavigate();
  const [status, setStatus] = useState("idle"); // idle | popup | server
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (status !== "idle") return;
    setError("");
    setStatus("popup");
    warmUpServer();
    try {
      await signInWithPopup(auth, provider);
      setStatus("server");
      const { data } = await axios.post("/api/user");
      setUserInfo(data.user);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err?.code === "auth/popup-closed-by-user" || err?.code === "auth/cancelled-popup-request") {
        setStatus("idle");
        return;
      }
      console.error(err);
      await signOut(auth).catch(() => {});
      setError(getErrorMessage(err, "Sign-in didn't finish. Try again."));
      setStatus("idle");
    }
  };

  const busy = status !== "idle";

  return (
    <div className={styles.Page}>
      <div className={styles.Brand}>
        <Wordmark />
      </div>

      <div className={styles.Layout}>
        <section className={styles.Copy}>
          <h1 className={styles.Title}>Check your resume against a job before you apply.</h1>
          <p className={styles.Lede}>
            Upload your resume as a PDF and paste the job post. You get a score out of 100, the skills the post asks for
            that your resume doesn't mention, and three changes to make.
          </p>

          <button type="button" className={`btn ${styles.Google}`} onClick={handleLogin} disabled={busy}>
            <span className={styles.GoogleBadge}>
              <GoogleIcon width={18} height={18} />
            </span>
            {status === "server" ? "Signing you in…" : status === "popup" ? "Finish signing in with Google…" : "Sign in with Google"}
          </button>

          {status === "server" && (
            <p className={`muted ${styles.Note}`}>
              The first sign-in after a quiet spell can take up to a minute while the server starts.
            </p>
          )}
          {status === "idle" && !error && (
            <p className={`muted ${styles.Note}`}>Free. Your Google account keeps your past checks in one place.</p>
          )}
          {error && (
            <p className={`error ${styles.Note}`} role="alert">
              {error}
            </p>
          )}
        </section>

        <figure className={styles.Figure} aria-label="Example: a resume marked up with a score of 78">
          <div className={`sheet ${styles.Resume}`}>
            <div className={styles.Grade}>
              <GradeMark score={78} />
            </div>
            <p className={styles.ResName}>Priya Raman</p>
            <p className={styles.ResRole}>Frontend developer, Pune</p>

            <p className={styles.ResHeading}>Experience</p>
            <ul className={styles.ResList}>
              <li>
                Built a booking dashboard in <mark className="mark-found">React</mark> used by 40 clinics
              </li>
              <li>
                Wrote <mark className="mark-found">REST APIs</mark> in <mark className="mark-found">Node.js</mark> with
                MongoDB
              </li>
              <li>Cut page load time from 4.1s to 1.6s</li>
            </ul>

            <p className={styles.ResHeading}>Skills</p>
            <p className={styles.ResText}>
              <mark className="mark-found">TypeScript</mark>, Git, Figma, <span className="mark-missing">Testing</span>
            </p>

            <p className={`pen ${styles.Margin}`}>add Docker + AWS?</p>
          </div>
          <figcaption className="muted">An example of what a checked resume looks like.</figcaption>
        </figure>
      </div>
    </div>
  );
};

export default Login;
