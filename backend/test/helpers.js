// Test doubles for Google sign-in (Firebase) and Cohere, installed before the
// app is loaded so the real code paths run without network access or cost.
const path = require("path");

const tokens = new Map(); // token -> decoded claims
const cohere = { calls: [], reply: null, fail: false };

const stub = (request, exports) => {
  const resolved = require.resolve(request, { paths: [path.join(__dirname, "..")] });
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
};

stub("firebase-admin/auth", {
  getAuth: () => ({
    verifyIdToken: async (token) => {
      if (!tokens.has(token)) throw new Error("invalid token");
      return tokens.get(token);
    },
  }),
});

stub("cohere-ai", {
  CohereClient: class {
    async chat(args) {
      cohere.calls.push(args);
      if (cohere.fail) throw new Error("upstream exploded with secret details");
      return {
        text:
          cohere.reply ??
          JSON.stringify({
            score: 84,
            job_title: "Full Stack Developer",
            summary: "Strong React and Node.js match.",
            matched_keywords: ["React", "Node.js"],
            missing_keywords: ["Docker"],
            fixes: ["Add Docker.", "Add AWS.", "Quantify impact."],
          }),
      };
    }
  },
});

let n = 0;
// Creates a token that the fake verifier accepts, for a Google account.
const makeToken = (email, overrides = {}) => {
  const token = `test-token-${++n}-${"x".repeat(24)}`;
  tokens.set(token, {
    uid: `uid-${n}`,
    email,
    email_verified: true,
    name: email.split("@")[0],
    picture: "https://lh3.googleusercontent.com/a/test",
    firebase: { sign_in_provider: "google.com" },
    ...overrides,
  });
  return token;
};

module.exports = { makeToken, cohere };
