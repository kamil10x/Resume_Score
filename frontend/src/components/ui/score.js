export const scoreVerdict = (score) =>
  score >= 75
    ? "A strong match for this job."
    : score >= 50
      ? "A partial match. A few changes would help."
      : "A weak match. This resume needs work for this job.";

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
