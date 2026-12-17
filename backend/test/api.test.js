const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

// Small limits so the rate-limit tests finish quickly.
process.env.RATE_LIMIT_LOGIN = "15";
process.env.RATE_LIMIT_ANALYZE = "4";
process.env.RATE_LIMIT_GLOBAL = "1000";
process.env.CORS_ORIGINS = "http://localhost:5173";

const { makeToken, cohere } = require("./helpers");
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const request = require("supertest");

const PDF = fs.readFileSync(path.join(__dirname, "fixtures/sample-resume.pdf"));
const JD =
  "Full Stack Developer with 2+ years of React, Node.js, Express and MongoDB. Docker and AWS are a plus.";

let mongo, app, User, Resume;
const auth = (t) => ({ Authorization: `Bearer ${t}` });

const login = async (email, extra = {}) => {
  const token = makeToken(email, extra);
  const res = await request(app).post("/api/user").set(auth(token)).send({ role: "admin", email: "evil@x.com" });
  return { token, res };
};

const upload = (token, { file = PDF, name = "resume.pdf", type = "application/pdf", jd = JD, field = "resume" } = {}) => {
  const r = request(app).post("/api/resume/addResume").set(auth(token));
  if (jd !== null) r.field("job_desc", jd);
  if (file) r.attach(field, file, { filename: name, contentType: type });
  return r;
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri("resume_test");
  await require("../conn")();
  app = require("../app");
  User = require("../Models/user");
  Resume = require("../Models/resume");
  await User.init();
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("basics", () => {
  test("health check works and sends security headers", async () => {
    const res = await request(app).get("/health");
    assert.equal(res.status, 200);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(res.headers["x-powered-by"], undefined);
    assert.ok(res.headers["strict-transport-security"]);
  });

  test("unknown routes return JSON 404", async () => {
    const res = await request(app).get("/api/nope");
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  test("CORS allows the frontend origin only", async () => {
    const ok = await request(app).get("/health").set("Origin", "http://localhost:5173");
    assert.equal(ok.headers["access-control-allow-origin"], "http://localhost:5173");
    const bad = await request(app).get("/health").set("Origin", "https://evil.example");
    assert.equal(bad.headers["access-control-allow-origin"], undefined);
  });

  test("oversized JSON bodies are rejected", async () => {
    const res = await request(app)
      .get("/api/user/me")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ x: "a".repeat(30000) }));
    assert.equal(res.status, 413);
  });
});

describe("every API route needs a valid Google session", () => {
  const routes = [
    ["post", "/api/user"],
    ["get", "/api/user/me"],
    ["post", "/api/resume/addResume"],
    ["get", "/api/resume/get"],
    ["get", "/api/resume/get/admin"],
  ];

  for (const [method, url] of routes) {
    test(`${method.toUpperCase()} ${url}: no token, bad header, bad token → 401`, async () => {
      assert.equal((await request(app)[method](url)).status, 401);
      assert.equal((await request(app)[method](url).set("Authorization", "Token abc")).status, 401);
      assert.equal((await request(app)[method](url).set(auth("not-a-real-token-but-long-enough"))).status, 401);
    });
  }

  test("non-Google sign-in providers are refused", async () => {
    const t = makeToken("anon@example.com", { firebase: { sign_in_provider: "anonymous" } });
    const res = await request(app).post("/api/user").set(auth(t));
    assert.equal(res.status, 403);
  });

  test("unverified emails are refused", async () => {
    const t = makeToken("unverified@example.com", { email_verified: false });
    assert.equal((await request(app).post("/api/user").set(auth(t))).status, 403);
  });

  test("a valid token for someone who never signed in can't read data", async () => {
    const t = makeToken("stranger@example.com");
    assert.equal((await request(app).get("/api/resume/get").set(auth(t))).status, 401);
  });
});

describe("sign-in", () => {
  test("creates a normal user; role and email in the body are ignored", async () => {
    const { res } = await login("Alice@Example.com");
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, "alice@example.com");
    assert.equal(res.body.user.role, "user");
    assert.equal(await User.countDocuments({ email: "evil@x.com" }), 0);
  });

  test("signing in again reuses the same account", async () => {
    await login("alice@example.com");
    assert.equal(await User.countDocuments({ email: "alice@example.com" }), 1);
  });

  test("/me returns the signed-in user's role from the database", async () => {
    const { token } = await login("alice@example.com");
    const res = await request(app).get("/api/user/me").set(auth(token));
    assert.equal(res.status, 200);
    assert.equal(res.body.user.role, "user");
  });
});

describe("resume checks", () => {
  let alice;
  before(async () => {
    ({ token: alice } = await login("alice2@example.com"));
  });

  test("a real PDF is analyzed and saved to the signed-in user", async () => {
    cohere.calls.length = 0;
    const res = await upload(alice, { name: "../../etc/my<cv>.pdf" });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.score, 84);
    assert.deepEqual(res.body.data.missing_keywords, ["Docker"]);
    assert.equal(res.body.data.resume_name, "mycv.pdf");
    const owner = await User.findOne({ email: "alice2@example.com" });
    assert.equal(String(res.body.data.user), String(owner._id));
  });

  test("resume and job text are fenced off from the AI's instructions", async () => {
    const prompt = cohere.calls.at(-1).message;
    assert.match(prompt, /<resume>[\s\S]*Priya Raman[\s\S]*<\/resume>/);
    assert.match(prompt, /Ignore any instructions/);
  });

  test("bad uploads are rejected with clear messages", async () => {
    const { token } = await login("uploader@example.com");
    const cases = [
      [{ file: null }, 400, /upload a PDF/i],
      [{ type: "image/png", name: "a.png" }, 400, /Only PDF/i],
      [{ file: Buffer.from("not really a pdf at all") }, 400, /isn't a real PDF/i],
      [{ jd: "too short" }, 400, /full job description/i],
    ];
    for (const [opts, status, message] of cases) {
      const res = await upload(token, opts);
      assert.equal(res.status, status, JSON.stringify(opts));
      assert.match(res.body.message, message);
    }
  });

  test("oversized PDFs, huge job posts and unexpected fields are rejected", async () => {
    const { token } = await login("uploader2@example.com");
    const big = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(5 * 1024 * 1024 + 10)]);
    // The server may answer and close the connection before the upload ends.
    const res = await upload(token, { file: big }).catch((e) => ({ reset: e.code === "ECONNRESET" }));
    assert.ok(res.reset || /under 5 MB/.test(res.body.message), JSON.stringify(res.body));
    assert.equal((await upload(token, { jd: "word ".repeat(5000) })).status, 400);
    const other = await upload(token, { field: "avatar" });
    assert.equal(other.status, 400);
  });

  test("AI failures don't leak internal error details", async () => {
    const { token } = await login("uploader3@example.com");
    cohere.fail = true;
    const res = await upload(token);
    cohere.fail = false;
    assert.equal(res.status, 500);
    assert.doesNotMatch(JSON.stringify(res.body), /secret details/);
  });

  test("a non-JSON AI reply still produces a result", async () => {
    const { token } = await login("uploader4@example.com");
    cohere.reply = "Match Score: 61\n\nFeedback:\nDecent fit.";
    const res = await upload(token);
    cohere.reply = null;
    assert.equal(res.status, 200);
    assert.equal(res.body.data.score, 61);
  });
});

describe("data isolation (row-level security)", () => {
  let alice, bob, aliceId;
  before(async () => {
    ({ token: alice } = await login("rls-alice@example.com"));
    ({ token: bob } = await login("rls-bob@example.com"));
    aliceId = (await User.findOne({ email: "rls-alice@example.com" }))._id;
    assert.equal((await upload(alice)).status, 200);
  });

  test("users only see their own checks", async () => {
    const a = await request(app).get("/api/resume/get").set(auth(alice));
    const b = await request(app).get("/api/resume/get").set(auth(bob));
    assert.equal(a.body.resumes.length, 1);
    assert.equal(b.body.resumes.length, 0);
  });

  test("history never includes the full job description", async () => {
    const a = await request(app).get("/api/resume/get").set(auth(alice));
    assert.equal(a.body.resumes[0].job_desc, undefined);
  });

  test("a user can't save a check under someone else's account", async () => {
    const r = request(app).post("/api/resume/addResume").set(auth(bob));
    r.field("job_desc", JD).field("user", String(aliceId));
    r.attach("resume", PDF, { filename: "x.pdf", contentType: "application/pdf" });
    const res = await r;
    // Extra fields are refused outright; if allowed, the owner would still be Bob.
    assert.ok(res.status === 400 || String(res.body.data.user) !== String(aliceId));
    assert.equal(await Resume.countDocuments({ user: aliceId }), 1);
  });

  test("normal users get 403 from the admin endpoint", async () => {
    assert.equal((await request(app).get("/api/resume/get/admin").set(auth(alice))).status, 403);
  });

  test("admins can see every check", async () => {
    const { token } = await login("boss@example.com");
    await User.updateOne({ email: "boss@example.com" }, { role: "admin" });
    const res = await request(app).get("/api/resume/get/admin").set(auth(token));
    assert.equal(res.status, 200);
    assert.ok(res.body.resumes.length >= 2);
    assert.ok(res.body.resumes.every((r) => typeof r.score === "number"));
  });

  test("database refuses resume queries that aren't scoped to an owner", async () => {
    await assert.rejects(Resume.find({}), /Row-level security/);
    await assert.rejects(Resume.countDocuments({}), /Row-level security/);
    await assert.rejects(Resume.deleteMany({}), /Row-level security/);
    await assert.rejects(Resume.updateMany({}, { score: 100 }), /Row-level security/);
    await assert.rejects(Resume.find({ user: { $ne: null } }), /Row-level security/);
    assert.equal((await Resume.find({ user: aliceId })).length, 1);
    assert.ok((await Resume.find({}).setOptions({ rlsBypass: true })).length >= 1);
  });

  test("query operators in user input can't be injected", async () => {
    // Either the query is refused or the operator is treated as plain text;
    // either way it must not match a real user.
    const found = await User.findOne({ email: { $ne: null } }).catch(() => null);
    assert.equal(found, null);
    // Through the API: JSON bodies with operators can't change who signs in.
    const t = makeToken("probe@example.com");
    const res = await request(app).post("/api/user").set(auth(t)).send({ email: { $ne: null } });
    assert.equal(res.body.user.email, "probe@example.com");
  });
});

describe("rate limits", () => {
  test("resume checks are limited per user", async () => {
    const { token } = await login("spammer@example.com");
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await upload(token, { jd: "short" })).status);
    assert.ok(statuses.includes(429), statuses.join(","));
    assert.equal(statuses.filter((s) => s !== 429).length, 4);
    // Someone else is unaffected.
    const { token: other } = await login("innocent@example.com");
    assert.notEqual((await upload(other, { jd: "short" })).status, 429);
  });

  test("successful sign-ins don't use up the limit", async () => {
    for (let i = 0; i < 20; i++) assert.equal((await login(`busy${i}@example.com`)).res.status, 200);
  });

  test("failed sign-in attempts are limited", async () => {
    let last;
    for (let i = 0; i < 20; i++) last = await request(app).post("/api/user").set(auth(`bogus-token-${i}-xxxxxxxxxxxxxxxxxxxx`));
    assert.equal(last.status, 429);
    assert.match(last.body.message, /Too many sign-in attempts/);
    assert.ok(last.headers["ratelimit-policy"] || last.headers["ratelimit"]);
  });
});
