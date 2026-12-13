const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    photoUrl: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("user", UserSchema);
