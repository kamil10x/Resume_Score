import ReactMarkdown from "react-markdown";
import GradeMark from "./GradeMark";
import { scoreVerdict } from "./score";
import styles from "./ResultView.module.css";

// Shows one check. Older checks (before keywords were saved) only have
// `feedback`, so we fall back to rendering that as Markdown.
const ResultView = ({ result }) => {
  const hasStructured = result.matched_keywords?.length || result.missing_keywords?.length || result.fixes?.length;

  return (
    <div>
      <div className={styles.Top}>
        <div className={styles.Heading}>
          <p className="muted">{result.resume_name}</p>
          <h2 className={styles.Title}>{result.job_title || "Your result"}</h2>
          <p className={styles.Verdict}>{scoreVerdict(result.score)}</p>
        </div>
        <GradeMark score={result.score} />
      </div>

      {hasStructured ? (
        <>
          {result.summary && <p className={styles.Summary}>{result.summary}</p>}

          {result.matched_keywords?.length > 0 && (
            <section className={styles.Block}>
              <h3>Already in your resume</h3>
              <p className={styles.Words}>
                {result.matched_keywords.map((k) => (
                  <mark key={k} className="mark-found">
                    {k}
                  </mark>
                ))}
              </p>
            </section>
          )}

          {result.missing_keywords?.length > 0 && (
            <section className={styles.Block}>
              <h3>Missing from your resume</h3>
              <p className={styles.Words}>
                {result.missing_keywords.map((k) => (
                  <span key={k} className="mark-missing">
                    {k}
                  </span>
                ))}
              </p>
            </section>
          )}

          {result.fixes?.length > 0 && (
            <section className={styles.Block}>
              <h3>What to change</h3>
              <ul className={styles.Fixes}>
                {result.fixes.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : (
        <div className={styles.Markdown}>
          <ReactMarkdown>{result.feedback}</ReactMarkdown>
        </div>
      )}
    </div>
  );
};

export default ResultView;
