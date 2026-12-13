const mongoose = require("mongoose");

const ResumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },
    resume_name: { type: String, required: true },
    job_desc: { type: String, required: true },
    score: { type: Number, min: 0, max: 100, default: 0 },
    feedback: { type: String },
    job_title: { type: String },
    summary: { type: String },
    matched_keywords: { type: [String], default: [] },
    missing_keywords: { type: [String], default: [] },
    fixes: { type: [String], default: [] },
  },
  { timestamps: true }
);

ResumeSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("resume", ResumeSchema);
