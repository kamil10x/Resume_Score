import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./History.module.css";
import axios, { getErrorMessage } from "../../utils/axios";
import { formatDate } from "../ui/score";
import TrendChart from "../ui/TrendChart";
import Modal from "../ui/Modal";
import ResultView from "../ui/ResultView";

const History = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let cancelled = false;
    axios
      .get("/api/resume/get")
      .then(({ data }) => !cancelled && setData(data.resumes))
      .catch((err) => !cancelled && setError(getErrorMessage(err, "Your history didn't load. Refresh the page to try again.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const chronological = [...data].reverse().map((r) => r.score);
  const latest = data[0]?.score;
  const first = data.at(-1)?.score;
  const delta = data.length > 1 ? latest - first : 0;

  return (
    <div>
      <h1 className={styles.Title}>History</h1>

      {loading && <p className={`muted ${styles.Status}`}>Loading your past checks…</p>}
      {error && (
        <p className={`error ${styles.Status}`} role="alert">
          {error}
        </p>
      )}

      {!loading && !error && data.length === 0 && (
        <div className={styles.Empty}>
          <p>You haven't checked a resume yet. Each check you run is saved here so you can compare versions.</p>
          <Link to="/dashboard" className="btn">
            Check a resume
          </Link>
        </div>
      )}

      {!loading && data.length > 0 && (
        <>
          <p className={`muted ${styles.Summary}`}>
            {data.length} {data.length === 1 ? "check" : "checks"}.{" "}
            {delta > 0 && `Your latest score is ${delta} points higher than your first.`}
            {delta < 0 && `Your latest score is ${-delta} points lower than your first.`}
          </p>

          {chronological.length > 1 && (
            <figure className={styles.Chart}>
              <TrendChart scores={chronological} />
              <figcaption className="muted">
                Scores from your first check (left) to your latest (right)
              </figcaption>
            </figure>
          )}

          <table className={styles.Table}>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Resume</th>
                <th scope="col">Job</th>
                <th scope="col" className={styles.Num}>
                  Score
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item._id}>
                  <td className="muted">{formatDate(item.createdAt)}</td>
                  <td>
                    <button type="button" className={styles.RowLink} onClick={() => setSelected(item)}>
                      {item.resume_name}
                    </button>
                  </td>
                  <td className="muted">{item.job_title || "Not recorded"}</td>
                  <td className={`pen ${styles.Num} ${styles.Score}`}>{item.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {selected && (
        <Modal label="Check details" onClose={() => setSelected(null)}>
          <ResultView result={selected} />
        </Modal>
      )}
    </div>
  );
};

export default History;
