const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const multer = require("multer");
const { MAX_SIZE_MB } = require("./utils/multer");
const { globalLimiter } = require("./middleware/rateLimits");

const app = express();

// Behind Render's proxy, trust exactly one hop so rate limits see the real
// client IP. Elsewhere trust none, so X-Forwarded-For can't be spoofed.
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? (process.env.RENDER ? 1 : 0)));

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,https://resume-score-gamma.vercel.app")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

// Security headers (no X-Powered-By, nosniff, HSTS, frame denial, strict CSP for API responses).
app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    allowedHeaders: ["Authorization", "Content-Type"],
    maxAge: 600,
  })
);
app.use(express.json({ limit: "20kb" }));

// Lightweight endpoint the frontend pings on page load to wake the server
// (Render's free tier sleeps after 15 min idle — the main cause of slow logins).
app.get("/health", (req, res) => res.status(200).json({ ok: true }));

app.use("/api", globalLimiter);
app.use("/api/user", require("./Routes/user"));
app.use("/api/resume", require("./Routes/resume"));

app.use((req, res) => res.status(404).json({ success: false, message: "Not found" }));

// Central error handler: JSON only, never stack traces or internal messages.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? `PDF must be under ${MAX_SIZE_MB} MB`
        : "Upload rejected. Send one PDF and the job post only.";
    return res.status(400).json({ success: false, message });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request is too large" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Request body isn't valid JSON" });
  }
  const status = err.status && err.status < 500 ? err.status : 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({ success: false, message: status >= 500 ? "Server error" : err.message });
});

module.exports = app;
