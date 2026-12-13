const { initializeApp, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const userModel = require("../Models/user");

// Verifying Firebase ID tokens only needs the project id (Google's public keys
// are fetched and cached automatically) — no service-account file required.
if (!getApps().length) {
  initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || "resume-ai-scorer-2f685" });
}

const getBearerToken = (req) => {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
};

// Verifies the Firebase token and attaches the decoded claims as req.firebaseUser.
exports.verifyToken = async (req, res, next) => {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }
  try {
    req.firebaseUser = await getAuth().verifyIdToken(token);
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired session" });
  }
};

// Loads the Mongo user for the verified email as req.user.
exports.loadUser = async (req, res, next) => {
  try {
    const user = await userModel.findOne({ email: req.firebaseUser.email }).lean();
    if (!user) {
      return res.status(401).json({ success: false, message: "User not found. Please log in again." });
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
};

exports.requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin access only" });
  }
  return next();
};
