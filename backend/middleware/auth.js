const { initializeApp, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const userModel = require("../Models/user");

// Verifying Firebase ID tokens only needs the project id (Google's public keys
// are fetched and cached automatically) — no service-account file required.
if (!getApps().length) {
  initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || "resume-ai-scorer-2f685" });
}

// Only Google sign-in is offered. Rejecting other providers stops someone
// creating accounts through Firebase's API with e.g. anonymous auth if it is
// ever switched on in the console.
const ALLOWED_PROVIDERS = new Set(["google.com"]);

const getBearerToken = (req) => {
  const header = req.headers.authorization || "";
  const match = /^Bearer ([A-Za-z0-9._-]{20,4096})$/.exec(header);
  return match ? match[1] : null;
};

// Verifies the Firebase ID token (signature, expiry, audience, issuer) and
// attaches the decoded claims as req.firebaseUser.
exports.verifyToken = async (req, res, next) => {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }
  let decoded;
  try {
    decoded = await getAuth().verifyIdToken(token);
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired session" });
  }
  if (!ALLOWED_PROVIDERS.has(decoded.firebase?.sign_in_provider)) {
    return res.status(403).json({ success: false, message: "Sign in with Google to use this app" });
  }
  if (!decoded.email || decoded.email_verified !== true) {
    return res.status(403).json({ success: false, message: "Your Google account email isn't verified" });
  }
  req.firebaseUser = { ...decoded, email: decoded.email.toLowerCase() };
  return next();
};

// Loads the database user for the verified email as req.user.
exports.loadUser = async (req, res, next) => {
  try {
    const user = await userModel.findOne({ email: req.firebaseUser.email }).lean();
    if (!user) {
      return res.status(401).json({ success: false, message: "Your session has ended. Sign in again." });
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
