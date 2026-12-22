const mongoose = require("mongoose");

const ActivitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, required: true, enum: ["repository", "issue", "star", "follow"] },
    repository: { type: mongoose.Schema.Types.ObjectId, ref: "Repository" },
    message: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Activity", ActivitySchema);
