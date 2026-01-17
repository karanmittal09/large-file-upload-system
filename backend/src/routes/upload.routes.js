const express = require("express");
const router = express.Router();
const { handshake, uploadChunk, uploadChunkMiddleware } = require("../controllers/upload.controller");

router.post("/handshake", handshake);
router.post("/chunk", uploadChunkMiddleware, uploadChunk);

module.exports = router;
