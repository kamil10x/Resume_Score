const mongoose = require("mongoose");
const { rowLevelSecurity } = require("../utils/rowLevelSecurity");

const ResumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true, immutable: true },
    resume_name: { type: String, required: true, maxlength: 120 },
    job_desc: { type: String, required: true, maxlength: 20000 },
    score: { type: Number, min: 0, max: 100, default: 0 },
    feedback: { type: String, maxlength: 5000 },
    job_title: { type: String, maxlength: 80 },
    summary: { type: String, maxlength: 2000 },
    matched_keywords: { type: [String], default: [] },
    missing_keywords: { type: [String], default: [] },
    fixes: { type: [String], default: [] },
  },
  { timestamps: true }
);

ResumeSchema.index({ user: 1, createdAt: -1 });

// Each resume belongs to one user; queries must be scoped to that user.
ResumeSchema.plugin(rowLevelSecurity, { ownerField: "user" });

module.exports = mongoose.model("resume", ResumeSchema);
