const Wordmark = () => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: "1.05rem" }}>
    <svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true">
      <rect x="1" y="1" width="20" height="24" rx="1.5" fill="#fff" stroke="currentColor" strokeWidth="2" />
      <rect x="5" y="7" width="12" height="4" fill="#FFE94D" />
      <path d="M5 15h12M5 19h8" stroke="currentColor" strokeWidth="2" />
    </svg>
    Resume Scorer
  </span>
);

export default Wordmark;
