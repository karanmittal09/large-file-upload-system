const mongoose = require("mongoose");

const uploadSchema = new mongoose.Schema(
  {
    fileId: { type: String, required: true, unique: true },
    filename: String,
    totalSize: Number,
    totalChunks: Number,
    status: {
      type: String,
      enum: ["UPLOADING", "PROCESSING", "COMPLETED", "FAILED"],
      default: "UPLOADING"
    },
    finalHash: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("Upload", uploadSchema);
