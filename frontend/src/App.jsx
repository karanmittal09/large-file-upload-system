import { useState } from "react";
import { generateFileId } from "./utils/fileHash";
import { createFileChunks } from "./utils/chunkFile";
import { handshakeUpload, uploadChunk } from "./api/uploadApi";

function App() {
  const [file, setFile] = useState(null);
  const [fileId, setFileId] = useState(null);
  const [uploadId, setUploadId] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [chunkStatus, setChunkStatus] = useState({});
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(e) {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    setFile(selectedFile);

    // 1️⃣ Generate file ID
    const id = await generateFileId(selectedFile);
    setFileId(id);

    const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB

    // 2️⃣ Slice file into chunks
    const fileChunks = createFileChunks(selectedFile, CHUNK_SIZE);
    setChunks(fileChunks);

    // 3️⃣ Initialize chunk status
    const statusMap = {};
    fileChunks.forEach(chunk => {
      statusMap[chunk.index] = "PENDING";
    });

    // 4️⃣ Handshake with backend
    try {
      const response = await handshakeUpload({
        fileId: id,
        filename: selectedFile.name,
        totalSize: selectedFile.size,
        chunkSize: CHUNK_SIZE
      });

      console.log("Handshake response:", response);

      setUploadId(response.uploadId);

      // 5️⃣ Mark already uploaded chunks as SUCCESS (resume support)
      response.receivedChunks.forEach(idx => {
        statusMap[idx] = "SUCCESS";
      });

      setChunkStatus(statusMap);

      console.log("File ID:", id);
      console.log("Upload ID:", response.uploadId);
      console.log("Total chunks:", fileChunks.length);
    } catch (error) {
      console.error("Handshake failed:", error);
      alert(`Failed to connect to backend: ${error.message || "Unknown error"}`);
      setFile(null);
      setFileId(null);
      setChunks([]);
      setChunkStatus({});
    }
  }

  // ---- Start upload with max 3 concurrent uploads ----
  async function startUpload() {
    if (uploading || !uploadId) {
      console.error("Cannot start upload: missing uploadId");
      return;
    }

    setUploading(true);

    const MAX_CONCURRENT = 3;
    let active = 0;

    // Upload only PENDING chunks
    const queue = chunks
      .filter(chunk => chunkStatus[chunk.index] === "PENDING")
      .map(chunk => chunk.index);

    function processQueue() {
      if (queue.length === 0 && active === 0) {
        setUploading(false);
        console.log("All chunks uploaded");
        return;
      }

      while (active < MAX_CONCURRENT && queue.length > 0) {
        const chunkIndex = queue.shift();
        active++;

        setChunkStatus(prev => ({
          ...prev,
          [chunkIndex]: "UPLOADING"
        }));

        uploadChunk(uploadId, chunkIndex, chunks[chunkIndex].blob)
          .then(() => {
            setChunkStatus(prev => ({
              ...prev,
              [chunkIndex]: "SUCCESS"
            }));
          })
          .catch((error) => {
            console.error(`Chunk ${chunkIndex} upload failed:`, error);
            setChunkStatus(prev => ({
              ...prev,
              [chunkIndex]: "ERROR"
            }));
          })
          .finally(() => {
            active--;
            processQueue();
          });
      }
    }

    processQueue();
  }

  return (
    <div style={{ padding: "40px" }}>
      <h2>Large ZIP File Uploader</h2>

      <input type="file" accept=".zip" onChange={handleFileChange} />

      {file && (
        <div style={{ marginTop: "20px" }}>
          <p><b>Filename:</b> {file.name}</p>
          <p><b>Size:</b> {(file.size / (1024 * 1024)).toFixed(2)} MB</p>
          <p><b>File ID:</b> {fileId}</p>
          <p><b>Upload ID:</b> {uploadId}</p>
          <p><b>Total Chunks:</b> {chunks.length}</p>

          <button
            style={{ marginTop: "10px" }}
            onClick={startUpload}
            disabled={uploading}
          >
            {uploading ? "Uploading..." : "Start Upload"}
          </button>

          <div style={{ marginTop: "20px" }}>
            <p><b>Chunk Status</b></p>
            {Object.entries(chunkStatus).map(([idx, status]) => (
              <div key={idx}>
                Chunk {idx}: {status}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
