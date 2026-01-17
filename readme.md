# File Upload System

A robust, production-ready file upload system that supports chunked uploads for large files with resume capability. Built with React frontend and Node.js/Express backend, featuring MongoDB for data persistence.

## 🚀 Features

- **Chunked File Upload**: Large files are split into 5MB chunks for efficient upload
- **Resume Capability**: Automatically resumes interrupted uploads by tracking uploaded chunks
- **Concurrent Uploads**: Uploads up to 3 chunks simultaneously for faster performance
- **Progress Tracking**: Real-time status updates for each chunk (PENDING, UPLOADING, SUCCESS, ERROR)
- **File Deduplication**: Uses SHA-256 hash to identify files and prevent duplicate uploads
- **MongoDB Integration**: Persistent storage of upload metadata and chunk information
- **RESTful API**: Clean API design for handshake and chunk upload endpoints

## 🛠️ Tech Stack

### Frontend
- **React 19** - UI framework
- **Vite** - Build tool and dev server
- **Axios** - HTTP client for API requests

### Backend
- **Node.js** - Runtime environment
- **Express 5** - Web framework
- **MongoDB** - Database (MongoDB Atlas or local)
- **Mongoose** - MongoDB ODM
- **Multer** - File upload middleware
- **CORS** - Cross-origin resource sharing

## 📁 Project Structure

```
File Upload System/
├── backend/
│   ├── src/
│   │   ├── app.js              # Express app configuration
│   │   ├── config/
│   │   │   └── db.js           # MongoDB connection
│   │   ├── controllers/
│   │   │   └── upload.controller.js  # Upload logic
│   │   ├── models/
│   │   │   ├── Upload.js       # Upload schema
│   │   │   └── Chunk.js        # Chunk schema
│   │   └── routes/
│   │       └── upload.routes.js # API routes
│   ├── uploads/                # Uploaded chunk storage
│   ├── server.js               # Server entry point
│   ├── package.json
│   └── .env                    # Environment variables
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── uploadApi.js    # API client functions
│   │   ├── utils/
│   │   │   ├── chunkFile.js    # File chunking utility
│   │   │   └── fileHash.jsx    # SHA-256 hash generator
│   │   ├── App.jsx             # Main component
│   │   └── main.jsx            # React entry point
│   ├── package.json
│   └── vite.config.js
│
└── docker-compose.yml          # Docker orchestration
```

## 🚦 Getting Started

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **MongoDB** (local installation or MongoDB Atlas account)

### Local Development Setup

#### 1. Clone the Repository

```bash
git clone <repository-url>
cd "File Upload System"
```

#### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory:

```env
MONGO_URI=mongodb://localhost:27017/file-upload-system
# OR for MongoDB Atlas:
# MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/file_upload_system?retryWrites=true&w=majority
PORT=4000
```

Start the backend server:

```bash
npm start
# or
npm run dev
```

The backend will run on `http://localhost:4000`

#### 3. Frontend Setup

```bash
cd frontend
npm install
```

Start the development server:

```bash
npm run dev
```

The frontend will run on `http://localhost:5173` (or the next available port)

### Docker Setup

#### Using Docker Compose

1. Ensure you have a `.env` file in the `backend` directory with your MongoDB connection string

2. Start all services:

```bash
docker-compose up -d
```

This will start:
- MongoDB on port `27017`
- Backend on port `4000`
- Frontend on port `5173`

3. Stop all services:

```bash
docker-compose down
```

## 📡 API Endpoints

### Base URL
```
http://localhost:4000
```

### Endpoints

#### 1. Health Check
```http
GET /health
```

**Response:**
```json
{
  "status": "OK"
}
```

#### 2. Handshake (Initialize Upload)
```http
POST /uploads/handshake
```

**Request Body:**
```json
{
  "fileId": "string (SHA-256 hash)",
  "filename": "example.zip",
  "totalSize": 52428800,
  "chunkSize": 5242880
}
```

**Response:**
```json
{
  "uploadId": "507f1f77bcf86cd799439011",
  "totalChunks": 10,
  "receivedChunks": [0, 1, 2]
}
```

#### 3. Upload Chunk
```http
POST /uploads/chunk
Content-Type: multipart/form-data
```

**Form Data:**
- `chunk`: File blob (binary)
- `uploadId`: String (MongoDB ObjectId)
- `chunkIndex`: Number

**Response:**
```json
{
  "message": "Chunk uploaded successfully",
  "chunkIndex": 3
}
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
- `MONGO_URI` - MongoDB connection string (required)
- `PORT` - Server port (default: 4000)

### Frontend Configuration

The API base URL is configured in `frontend/src/api/uploadApi.js`:

```javascript
const API_BASE = "http://localhost:4000";
```

Update this if your backend runs on a different host/port.

## 📖 Usage

1. **Start the backend server** (ensure MongoDB is running)
2. **Start the frontend development server**
3. **Open the application** in your browser (typically `http://localhost:5173`)
4. **Select a ZIP file** using the file input
5. **Wait for handshake** - The system will:
   - Generate a file ID (SHA-256 hash)
   - Split the file into chunks
   - Initialize the upload with the backend
   - Check for previously uploaded chunks (resume support)
6. **Click "Start Upload"** to begin uploading chunks
7. **Monitor progress** - Watch chunk statuses update in real-time

## 🔍 How It Works

### Upload Flow

1. **File Selection**: User selects a file
2. **File Hashing**: Frontend generates SHA-256 hash from filename, size, and lastModified
3. **Chunking**: File is split into 5MB chunks
4. **Handshake**: Frontend sends file metadata to backend
   - Backend creates/retrieves upload record
   - Returns list of already uploaded chunks (for resume)
5. **Chunk Upload**: Frontend uploads chunks concurrently (max 3 at a time)
   - Each chunk is uploaded as multipart/form-data
   - Backend saves chunk metadata and file to disk
6. **Completion**: When all chunks are uploaded, backend marks upload as COMPLETED

### Data Models

#### Upload Model
```javascript
{
  fileId: String (unique),
  filename: String,
  totalSize: Number,
  totalChunks: Number,
  status: "UPLOADING" | "PROCESSING" | "COMPLETED" | "FAILED",
  finalHash: String,
  timestamps: { createdAt, updatedAt }
}
```

#### Chunk Model
```javascript
{
  uploadId: ObjectId (ref: Upload),
  chunkIndex: Number,
  status: "RECEIVED",
  receivedAt: Date
}
```

## 🐛 Troubleshooting

### Backend won't start
- Check if MongoDB is running and accessible
- Verify `.env` file exists with correct `MONGO_URI`
- Ensure port 4000 is not already in use

### Frontend can't connect to backend
- Verify backend is running on port 4000
- Check CORS configuration in `backend/src/app.js`
- Verify API_BASE URL in `frontend/src/api/uploadApi.js`

### Upload fails
- Check browser console for error messages
- Verify MongoDB connection is stable
- Ensure `backend/uploads` directory exists and is writable
- Check network tab for failed requests

### Chunks not resuming
- Verify MongoDB is persisting chunk records
- Check that `fileId` generation is consistent (same file = same hash)

"# large-file-upload-system" 
