import styles from "./GradeMark.module.css";

// The score, written in red pen with a hand-drawn circle around it.
// The circle draws itself once when the result appears.
const GradeMark = ({ score, size = "lg" }) => (
  <div className={`${styles.Grade} ${styles[size]}`} role="img" aria-label={`Score: ${score} out of 100`}>
    <svg className={styles.Circle} viewBox="0 0 200 140" preserveAspectRatio="none" aria-hidden="true">
      <path
        pathLength="1"
        d="M152 20C112 2 42 8 20 50C2 90 52 132 112 126C172 120 198 84 182 46C170 20 136 12 92 16"
      />
    </svg>
    <span className={`pen ${styles.Number}`}>{score}</span>
    <span className={`pen ${styles.Out}`}>/100</span>
  </div>
);

export default GradeMark;
