const Chunk = require("../models/Chunk");
const Upload = require("../models/Upload");
const multer = require("multer");
const path = require("path");
const fs = require("fs").promises;

// Configure multer for chunk storage
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../../uploads");
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const { uploadId, chunkIndex } = req.body;
    const ext = path.extname(file.originalname) || ".chunk";
    cb(null, `${uploadId}_${chunkIndex}${ext}`);
  }
});

const upload = multer({ storage });

exports.handshake = async (req, res) => {
  try {
    const { fileId, filename, totalSize, chunkSize } = req.body;

    if (!fileId || !totalSize || !chunkSize) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    let uploadRecord = await Upload.findOne({ fileId });

    if (!uploadRecord) {
      const totalChunks = Math.ceil(totalSize / chunkSize);

      uploadRecord = await Upload.create({
        fileId,
        filename,
        totalSize,
        totalChunks
      });
    }

    const chunks = await Chunk.find({ uploadId: uploadRecord._id }).select("chunkIndex");

    res.json({
      uploadId: uploadRecord._id,
      totalChunks: uploadRecord.totalChunks,
      receivedChunks: chunks.map(c => c.chunkIndex)
    });
  } catch (err) {
    console.error("Handshake error:", err);
    res.status(500).json({ message: "Handshake failed", error: err.message });
  }
};

exports.uploadChunk = async (req, res) => {
  try {
    const { uploadId, chunkIndex } = req.body;

    if (!uploadId || chunkIndex === undefined) {
      return res.status(400).json({ message: "Missing uploadId or chunkIndex" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Check if upload exists
    const uploadRecord = await Upload.findById(uploadId);
    if (!uploadRecord) {
      return res.status(404).json({ message: "Upload not found" });
    }

    // Check if chunk already exists
    const existingChunk = await Chunk.findOne({ uploadId, chunkIndex });
    if (existingChunk) {
      return res.json({ message: "Chunk already uploaded", chunkIndex });
    }

    // Save chunk record
    await Chunk.create({
      uploadId,
      chunkIndex: parseInt(chunkIndex),
      status: "RECEIVED"
    });

    // Check if all chunks are uploaded
    const totalChunks = await Chunk.countDocuments({ uploadId });
    if (totalChunks === uploadRecord.totalChunks) {
      await Upload.findByIdAndUpdate(uploadId, { status: "COMPLETED" });
    }

    res.json({ message: "Chunk uploaded successfully", chunkIndex: parseInt(chunkIndex) });
  } catch (err) {
    console.error("Chunk upload error:", err);
    res.status(500).json({ message: "Chunk upload failed", error: err.message });
  }
};

exports.uploadChunkMiddleware = upload.single("chunk");
