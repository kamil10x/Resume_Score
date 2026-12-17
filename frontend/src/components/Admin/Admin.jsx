import { useEffect, useMemo, useState } from "react";
import styles from "./Admin.module.css";
import axios, { getErrorMessage } from "../../utils/axios";
import { formatDate } from "../ui/score";
import Modal from "../ui/Modal";
import ResultView from "../ui/ResultView";

const Admin = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let cancelled = false;
    axios
      .get("/api/resume/get/admin")
      .then(({ data }) => !cancelled && setData(data.resumes))
      .catch((err) => !cancelled && setError(getErrorMessage(err, "Submissions didn't load. Refresh the page to try again.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((r) =>
      [r.user?.name, r.user?.email, r.resume_name, r.job_title].some((v) => v?.toLowerCase().includes(q))
    );
  }, [data, query]);

  const users = new Set(data.map((r) => r.user?._id)).size;
  const avg = data.length ? Math.round(data.reduce((s, r) => s + (Number(r.score) || 0), 0) / data.length) : 0;

  return (
    <div>
      <div className={styles.Head}>
        <div>
          <h1 className={styles.Title}>All checks</h1>
          {!loading && !error && (
            <p className="muted">
              {data.length} checks from {users} {users === 1 ? "person" : "people"}. Average score {avg}.
            </p>
          )}
        </div>
        <label className={styles.SearchLabel}>
          <span className="visually-hidden">Search checks</span>
          <input
            className={styles.Search}
            type="search"
            placeholder="Search by name, email, or file"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>

      {loading && <p className="muted">Loading checks…</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!loading && !error && data.length > 0 && filtered.length === 0 && (
        <p className="muted">No checks match “{query}”.</p>
      )}

      {filtered.length > 0 && (
        <table className={styles.Table}>
          <thead>
            <tr>
              <th scope="col">Person</th>
              <th scope="col">Resume and job</th>
              <th scope="col">Date</th>
              <th scope="col" className={styles.Num}>
                Score
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item._id}>
                <td>
                  <div className={styles.Strong}>{item.user?.name ?? "Deleted account"}</div>
                  <div className="muted">{item.user?.email}</div>
                </td>
                <td>
                  <button type="button" className={styles.RowLink} onClick={() => setSelected(item)}>
                    {item.resume_name}
                  </button>
                  <div className="muted">{item.job_title}</div>
                </td>
                <td className="muted">{formatDate(item.createdAt)}</td>
                <td className={`pen ${styles.Num} ${styles.Score}`}>{item.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {selected && (
        <Modal label="Check details" onClose={() => setSelected(null)}>
          <p className="muted" style={{ marginBottom: 16 }}>
            Checked by {selected.user?.name} ({selected.user?.email})
          </p>
          <ResultView result={selected} />
        </Modal>
      )}
    </div>
  );
};

export default Admin;
