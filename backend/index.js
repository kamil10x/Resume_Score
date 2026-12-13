require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const connectDB = require("./conn");
const { MAX_SIZE_MB } = require("./utils/multer");

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS ||
  "http://localhost:5173,https://resume-score-gamma.vercel.app")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));

// Lightweight endpoint the frontend pings on page load to wake the server
// (Render's free tier sleeps after 15 min idle — the main cause of slow logins).
app.get("/health", (req, res) => res.status(200).json({ ok: true }));

app.use("/api/user", require("./Routes/user"));
app.use("/api/resume", require("./Routes/resume"));

app.use((req, res) => res.status(404).json({ success: false, message: "Not found" }));

// Central error handler: returns JSON instead of Express's HTML error page.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE" ? `PDF must be under ${MAX_SIZE_MB} MB` : err.message;
    return res.status(400).json({ success: false, message });
  }
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({ success: false, message: status >= 500 ? "Server error" : err.message });
});

const PORT = process.env.PORT || 4000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Backend is running on port ${PORT}`)))
  .catch((err) => {
    console.error("Failed to start:", err.message);
    process.exit(1);
  });
