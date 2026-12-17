import { useContext, useRef, useState } from "react";
import styles from "./Dashboard.module.css";
import axios, { getErrorMessage } from "../../utils/axios";
import { CloseIcon, FileIcon, UploadIcon } from "../ui/Icons";
import ResultView from "../ui/ResultView";
import { DraftContext } from "../../utils/draftContextValue";

const MAX_SIZE_MB = 5;

const formatSize = (bytes) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;

const Dashboard = () => {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  // Kept in DraftContext so it survives page switches and reloads.
  const { file, setFile, fileLoaded, jobDesc, setJobDesc, result, setResult, loading, setLoading, error, setError } =
    useContext(DraftContext);

  const pickFile = (picked) => {
    setError("");
    if (!picked) return;
    if (picked.type !== "application/pdf") {
      setError("That file isn't a PDF. Save your resume as a PDF and try again.");
      return;
    }
    if (picked.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`That PDF is over ${MAX_SIZE_MB} MB. Export a smaller copy and try again.`);
      return;
    }
    setFile(picked);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files?.[0]);
  };

  const clearFile = () => {
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleCheck = async () => {
    if (loading) return;
    setError("");
    if (!file) {
      setError("Add your resume first.");
      return;
    }
    if (jobDesc.trim().length < 30) {
      setError("Paste the whole job post, including the requirements.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("job_desc", jobDesc);

    setResult(null);
    setLoading(true);
    try {
      const { data } = await axios.post("/api/resume/addResume", formData);
      setResult(data.data);
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, "The check didn't finish. Try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.Layout}>
      <section className={styles.Form} aria-labelledby="check-title">
        <h1 id="check-title" className={styles.Title}>
          Check a resume
        </h1>
        <p className={`muted ${styles.Intro}`}>Add your resume and the job post you're applying to.</p>

        <h2 className={styles.Label}>Your resume</h2>
        {!fileLoaded ? (
          <div className={styles.File} aria-busy="true">
            <span className="muted">Loading your saved resume…</span>
          </div>
        ) : file ? (
          <div className={styles.File}>
            <FileIcon width={22} height={22} />
            <div className={styles.FileText}>
              <span className={styles.FileName}>{file.name}</span>
              <span className="muted">{formatSize(file.size)}</span>
            </div>
            <button type="button" className={styles.Remove} onClick={clearFile}>
              <CloseIcon width={16} height={16} />
              Remove
            </button>
          </div>
        ) : (
          <label
            className={`${styles.Drop} ${dragging ? styles.Dragging : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="visually-hidden"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
            <UploadIcon width={22} height={22} />
            <span>
              Drop your PDF here or <u>browse files</u>
            </span>
            <span className={`muted ${styles.Hint}`}>PDF, up to {MAX_SIZE_MB} MB</span>
          </label>
        )}

        <label className={styles.Label} htmlFor="jobDesc">
          The job post
        </label>
        <textarea
          id="jobDesc"
          className={styles.TextArea}
          value={jobDesc}
          onChange={(e) => setJobDesc(e.target.value)}
          placeholder="Paste the full post: responsibilities, requirements, and nice-to-haves."
          rows={10}
        />

        <button type="button" className={`btn ${styles.Submit}`} onClick={handleCheck} disabled={loading}>
          {loading ? "Checking…" : "Check my resume"}
        </button>
        {error && (
          <p className={`error ${styles.Error}`} role="alert">
            {error}
          </p>
        )}
      </section>

      <section className={`sheet ${styles.Result}`} aria-live="polite" aria-busy={loading}>
        {loading && (
          <div className={styles.Placeholder}>
            <div className={styles.Progress} aria-hidden="true">
              <i />
            </div>
            <p>Reading your resume and comparing it with the job post. This usually takes 10 to 20 seconds.</p>
          </div>
        )}
        {!loading && result && <ResultView result={result} />}
        {!loading && !result && (
          <div className={styles.Placeholder}>
            <p className="muted">
              Your score, the skills you're missing, and three suggested changes will show here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
