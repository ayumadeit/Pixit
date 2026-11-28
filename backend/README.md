# PIXIT — Backend Engine

> **Less weight. More pixels.**  
> Production-ready, high-performance image compression and optimization backend built with Node.js, TypeScript, Express, and Sharp.

---

## 🏗️ Architecture

```
backend/
├── src/
│   ├── config/             # Typed environment & dynamic CORS configurations
│   │   ├── env.ts
│   │   └── cors.ts
│   ├── controllers/        # Request controllers
│   │   ├── upload.controller.ts
│   │   ├── compression.controller.ts
│   │   ├── download.controller.ts
│   │   └── job.controller.ts
│   ├── routes/             # REST API routes
│   │   ├── image.routes.ts
│   │   └── job.routes.ts
│   ├── services/           # Core domain logic
│   │   ├── image-upload.service.ts
│   │   ├── compression.service.ts
│   │   ├── batch.service.ts
│   │   ├── download.service.ts
│   │   └── job.service.ts
│   ├── middleware/         # Security, validation, rate limiting & error handlers
│   │   ├── error.middleware.ts
│   │   ├── rate-limit.middleware.ts
│   │   └── upload.middleware.ts
│   ├── validators/         # Zod schemas for request validation
│   │   └── image.validator.ts
│   ├── utils/              # File I/O, signatures & automated cleanup
│   │   ├── cleanup.ts
│   │   ├── file-utils.ts
│   │   └── image-metadata.ts
│   ├── types/              # TypeScript interface definitions
│   │   ├── image.types.ts
│   │   └── job.types.ts
│   ├── app.ts              # Express application factory & middleware stack
│   └── server.ts           # Process bootstrap & graceful shutdown
├── storage/                # Local staging storage (ephemeral)
│   ├── originals/          # Uploaded original files
│   ├── processed/          # Compressed output files
│   └── archives/           # Generated batch ZIP archives
├── tests/                  # Integration tests with Vitest & Supertest
│   ├── fixtures/
│   │   └── sample-images.ts
│   └── image.test.ts
├── .env.example            # Environment configuration template
├── package.json
└── tsconfig.json
```

---

## ⚡ Prerequisites

- **Node.js**: v18.0.0 or later (v20+ / v22+ recommended)
- **npm** or **pnpm**

---

## 📦 Installation

```bash
cd backend
npm install
```

---

## ⚙️ Environment Configuration

Create a `.env` file in the `backend/` directory from `.env.example`:

```bash
cp .env.example .env
```

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | `number` | `5000` | Port on which the HTTP server listens |
| `NODE_ENV` | `string` | `development` | Environment mode (`development`, `production`, `test`) |
| `API_PREFIX` | `string` | `/api/v1` | URL prefix for REST endpoints |
| `CORS_ORIGIN` | `string` | `*` | Allowed CORS origins (comma-separated or `*`) |
| `RATE_LIMIT_WINDOW_MS` | `number` | `900000` | Rate limit sliding window in milliseconds (15 mins) |
| `RATE_LIMIT_MAX_REQUESTS` | `number` | `500` | Max requests per IP in the rate-limit window |
| `MAX_FILE_SIZE_BYTES` | `number` | `52428800` | Max upload size per file (50 MB) |
| `MAX_FILES_PER_REQUEST` | `number` | `20` | Max images per upload request |
| `STORAGE_ROOT` | `string` | `./storage` | Base filesystem path for temporary storage |
| `TEMP_FILE_EXPIRATION_MS` | `number` | `3600000` | File retention lifetime before deletion (1 hour) |
| `CLEANUP_INTERVAL_MS` | `number` | `600000` | Periodic background cleanup interval (10 mins) |
| `BATCH_CONCURRENCY` | `number` | `4` | Max parallel image compression workers |
| `MAX_IMAGE_DIMENSION` | `number` | `16384` | Max allowed width or height in pixels |
| `DEFAULT_QUALITY` | `number` | `75` | Default compression quality (1–100) |
| `LOG_LEVEL` | `string` | `info` | Pino log level (`info`, `debug`, `error`, etc.) |

---

## 🛠️ Development & Production Commands

### Start in Development Mode:
```bash
npm run dev
```

### Run Tests:
```bash
npm test
```

### Build for Production:
```bash
npm run build
```

### Run Production Server:
```bash
npm start
```

---

## 📡 API Endpoints

### 1. Health Checks
- **`GET /health`** or **`GET /api/v1/health`**
- **Response:**
  ```json
  {
    "status": "UP",
    "service": "PIXIT Backend API",
    "version": "1.0.0",
    "timestamp": "2026-11-28T18:15:00.000Z"
  }
  ```

---

### 2. Image Upload
- **`POST /api/v1/images/upload`**
- **Content-Type:** `multipart/form-data`
- **Fields:** `images` (array of files, max 20)
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "totalUploaded": 1,
      "successfulCount": 1,
      "images": [
        {
          "id": "e81d89b0-9f5b-4c07-b379-99426f8d3810",
          "originalFilename": "hero-banner.jpg",
          "fileSize": 2458900,
          "width": 1920,
          "height": 1080,
          "format": "jpeg",
          "mimeType": "image/jpeg",
          "uploadStatus": "SUCCESS"
        }
      ]
    }
  }
  ```

---

### 3. Single Image Compression
- **`POST /api/v1/images/compress`**
- **Content-Type:** `application/json`
- **Request Body:**
  ```json
  {
    "imageId": "e81d89b0-9f5b-4c07-b379-99426f8d3810",
    "outputFormat": "webp",
    "quality": 80,
    "preset": "BALANCED",
    "width": 1280,
    "height": 720,
    "stripMetadata": true,
    "preventEnlargement": true
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "jobId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "imageId": "e81d89b0-9f5b-4c07-b379-99426f8d3810",
      "original": {
        "filename": "hero-banner.jpg",
        "size": 2458900,
        "width": 1920,
        "height": 1080,
        "format": "jpeg"
      },
      "optimized": {
        "filename": "hero-banner-pixit.webp",
        "size": 412500,
        "width": 1280,
        "height": 720,
        "format": "webp"
      },
      "bytesSaved": 2046400,
      "percentageSaved": 83.22,
      "processingTimeMs": 68,
      "downloadReference": "d9834271-9874-4b5f-a621-c42bc65476a2",
      "downloadUrl": "/api/v1/images/d9834271-9874-4b5f-a621-c42bc65476a2/download",
      "status": "COMPLETED",
      "isOriginalRetained": false
    }
  }
  ```

---

### 4. Batch Compression
- **`POST /api/v1/images/compress/batch`**
- **Content-Type:** `application/json`
- **Request Body:**
  ```json
  {
    "imageIds": [
      "e81d89b0-9f5b-4c07-b379-99426f8d3810",
      "b53a79d0-1b2c-4903-88ff-42095f6c8231"
    ],
    "outputFormat": "webp",
    "preset": "HIGH_COMPRESSION"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "jobId": "23d387f2-1a20-4ff6-8c8f-bf7511b052aa",
      "totalImages": 2,
      "successfullyCompressed": 2,
      "failedImages": 0,
      "totalOriginalSize": 4917800,
      "totalOptimizedSize": 825000,
      "totalBytesSaved": 4092800,
      "overallPercentageReduction": 83.22,
      "items": [ ... ]
    }
  }
  ```

---

### 5. Download Image
- **`GET /api/v1/images/:id/download`**
- Downloads the compressed file with safe `Content-Disposition: attachment; filename="<filename>-pixit.<ext>"` headers.

---

### 6. Download ZIP Archive
- **`POST /api/v1/images/download/zip`**
- **Content-Type:** `application/json`
- **Request Body:**
  ```json
  {
    "imageIds": ["d9834271-9874-4b5f-a621-c42bc65476a2"],
    "archiveName": "pixit-bundle.zip"
  }
  ```
- Streams a compressed `.zip` archive on the fly and safely unlinks the temporary file upon completion.

---

### 7. Job Status
- **`GET /api/v1/jobs/:jobId`**
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "jobId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "type": "single",
      "status": "COMPLETED",
      "progress": { "total": 1, "processed": 1, "failed": 0 },
      "startTime": "2026-11-28T18:15:00.000Z",
      "completionTime": "2026-11-28T18:15:00.068Z",
      "downloadReference": "d9834271-9874-4b5f-a621-c42bc65476a2"
    }
  }
  ```

---

## 🔒 Security & Reliability

1. **Magic Byte Inspection**: Every uploaded file is inspected via byte signature checks (magic bytes) to prevent executable spoofing or misleading extensions.
2. **Path Traversal Protection**: Storage lookups are strictly confined within their respective root directories using path canonicalization.
3. **Automatic Cleanup**: A background timer runs every 10 minutes to delete original files, processed images, and archives older than 1 hour.
4. **Intelligent Optimization Safeguard**: If a processed file ends up larger than the original image without format conversion or resizing, PIXIT preserves the original image to prevent negative savings.
5. **Transparency Preservation**: Transparent PNGs converted to JPEG are automatically flattened onto a clean white background rather than turning pitch black.
6. **EXIF Orientation**: Images are auto-rotated based on EXIF orientation tags before metadata is stripped, ensuring vertical photos retain their orientation.
7. **Rate Limiting & Helmet**: Prevents denial of service, brute force attacks, and enforces modern browser security headers.

---

## 📄 License

MIT
