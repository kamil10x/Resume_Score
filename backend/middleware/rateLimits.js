const { rateLimit, ipKeyGenerator } = require("express-rate-limit");

const json = (message) => (req, res, next, options) =>
  res.status(options.statusCode).json({ success: false, message });

// Per signed-in user when we know who they are, otherwise per IP.
const userOrIp = (req) => (req.user?._id ? `user:${req.user._id}` : `ip:${ipKeyGenerator(req.ip)}`);

const env = (name, fallback) => Number(process.env[name]) || fallback;

// Every /api request: generous ceiling to stop floods and scraping.
exports.globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env("RATE_LIMIT_GLOBAL", 300),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: json("Too many requests. Wait a few minutes and try again."),
});

// Sign-in: stops token guessing. Only failed attempts count, so people
// sharing one network (a college, an office) don't lock each other out.
exports.loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env("RATE_LIMIT_LOGIN", 20),
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: json("Too many sign-in attempts. Wait 15 minutes and try again."),
});

// Resume checks call the paid Cohere API, so they get the tightest limit.
exports.analyzeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env("RATE_LIMIT_ANALYZE", 15),
  keyGenerator: userOrIp,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: json("You've reached the limit of resume checks for this hour. Try again later."),
});
