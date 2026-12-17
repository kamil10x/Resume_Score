const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    name: { type: String, required: true, maxlength: 120 },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    photoUrl: { type: String, maxlength: 2048 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("user", UserSchema);
