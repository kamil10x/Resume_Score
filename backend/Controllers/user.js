const userModel = require("../Models/user");

// Called after Google sign-in. Identity comes from the verified Firebase token,
// never from the request body, so nobody can log in as someone else.
// A single upsert = one DB round trip (was findOne + save = two).
exports.login = async (req, res) => {
  try {
    const { email, name, picture } = req.firebaseUser;
    if (!email) {
      return res.status(400).json({ success: false, message: "Google account has no email" });
    }

    const user = await userModel
      .findOneAndUpdate(
        { email: email.toLowerCase() },
        {
          $set: { name: name || email.split("@")[0], photoUrl: picture },
          $setOnInsert: { role: "user" },
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      )
      .lean();

    return res.status(200).json({ success: true, message: "Login successful", user });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ success: false, message: "Could not log in. Please try again." });
  }
};

exports.me = (req, res) => res.status(200).json({ success: true, user: req.user });
