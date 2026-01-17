import axios from "axios";

const API_BASE = "http://localhost:4000";

export async function handshakeUpload(payload) {
  const res = await axios.post(`${API_BASE}/uploads/handshake`, payload);
  return res.data;
}

export async function uploadChunk(uploadId, chunkIndex, chunkBlob) {
  const formData = new FormData();
  formData.append("chunk", chunkBlob);
  formData.append("uploadId", uploadId);
  formData.append("chunkIndex", chunkIndex);

  const res = await axios.post(`${API_BASE}/uploads/chunk`, formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  });
  return res.data;
}