import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./authContextValue";
import { DraftContext } from "./draftContextValue";
import { loadDraftFile, loadDraftText, saveDraftFile, saveDraftText } from "./draftStore";

// Holds the Check page's job post, PDF and latest result above the router,
// so switching pages doesn't wipe them, and saves them for page reloads.
const DraftState = ({ children }) => {
  const [jobDesc, setJobDesc] = useState(() => loadDraftText().jobDesc || "");
  const [result, setResult] = useState(() => loadDraftText().result || null);
  const [file, setFileState] = useState(null);
  const [fileLoaded, setFileLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadDraftFile().then((saved) => {
      if (cancelled) return;
      if (saved) setFileState((current) => current || saved);
      setFileLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    saveDraftText({ jobDesc, result });
  }, [jobDesc, result]);

  const setFile = useCallback((next) => {
    setFileState(next);
    saveDraftFile(next);
  }, []);

  const value = useMemo(
    () => ({ jobDesc, setJobDesc, file, setFile, fileLoaded, result, setResult, loading, setLoading, error, setError }),
    [jobDesc, file, setFile, fileLoaded, result, loading, error]
  );

  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
};

// Remount (fresh, empty state) whenever the signed-in user changes.
// Sign-out clears the saved copy first (see AuthContext.logout).
const DraftProvider = ({ children }) => {
  const { userInfo } = useContext(AuthContext);
  return <DraftState key={userInfo?._id || "signed-out"}>{children}</DraftState>;
};

export default DraftProvider;
