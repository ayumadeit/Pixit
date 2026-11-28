<p align="center">
  <img src="../assets/logo.png" alt="Pixit Logo" width="220" />
</p>

<p align="center">
  <strong>Pixit Backend API</strong><br>
  Production image compression engine built with Express, Sharp, and TypeScript.
</p>

---

## Architecture

```
backend/
├── src/
│   ├── app.ts                          # Express application configuration
│   ├── server.ts                       # Server bootstrap and graceful shutdown
│   ├── config/
│   │   ├── env.ts                      # Environment validation with Zod
│   │   └── cors.ts                     # CORS setup
│   ├── controllers/
│   │   ├── upload.controller.ts        # Image upload handler
│   │   ├── compression.controller.ts   # Compression handlers (single and batch)
│   │   ├── download.controller.ts      # File and ZIP streaming handlers
│   │   └── job.controller.ts           # Job status tracking
│   ├── services/
│   │   ├── compression.service.ts      # Sharp processing pipeline
│   │   ├── batch.service.ts            # Concurrency-controlled batch queue
│   │   ├── image-upload.service.ts     # Upload validation and storage
│   │   ├── download.service.ts         # ZIP archive generation with Archiver
│   │   └── job.service.ts              # In-memory job tracking
│   ├── middleware/
│   │   ├── upload.middleware.ts        # Multer configuration
│   │   ├── rate-limit.middleware.ts    # Rate limiting
│   │   └── error.middleware.ts         # Sanitized error response handler
│   ├── utils/
│   │   ├── image-metadata.ts           # Magic-byte file signature validation
│   │   ├── file-utils.ts               # Path traversal protection
│   │   └── cleanup.ts                  # Background garbage collection
│   ├── validators/
│   │   └── image.validator.ts          # Request validation schemas
│   └── types/
│       ├── image.types.ts
│       └── job.types.ts
├── tests/
│   ├── fixtures/sample-images.ts
│   └── image.test.ts
├── storage/
│   ├── originals/
│   ├── processed/
│   └── archives/
├── .env.example
├── package.json
└── tsconfig.json
```

## Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy environment file:
   ```bash
   cp .env.example .env
   ```

3. Start development server:
   ```bash
   npm run dev
   ```

4. Run tests:
   ```bash
   npm test
   ```

5. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Configuration Reference

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | number | `5000` | HTTP server listening port |
| `NODE_ENV` | string | `development` | Runtime environment |
| `API_PREFIX` | string | `/api/v1` | Base route prefix |
| `CORS_ORIGIN` | string | `*` | Allowed CORS origins |
| `RATE_LIMIT_WINDOW_MS` | number | `900000` | Rate limit window in ms (15 mins) |
| `RATE_LIMIT_MAX_REQUESTS` | number | `500` | Max requests per IP in the window |
| `MAX_FILE_SIZE_BYTES` | number | `52428800` | Max file upload size (50 MB) |
| `MAX_FILES_PER_REQUEST` | number | `20` | Max files per upload request |
| `STORAGE_ROOT` | string | `./storage` | Directory for staging files |
| `TEMP_FILE_EXPIRATION_MS` | number | `3600000` | File retention period (1 hour) |
| `CLEANUP_INTERVAL_MS` | number | `600000` | Cleanup check interval (10 mins) |
| `BATCH_CONCURRENCY` | number | `4` | Max parallel image tasks |
| `MAX_IMAGE_DIMENSION` | number | `16384` | Max allowed pixel width/height |
| `DEFAULT_QUALITY` | number | `75` | Default quality setting (1–100) |

## API Endpoints

### Health Check
- `GET /health` or `GET /api/v1/health`
- Response:
  ```json
  {
    "status": "UP",
    "service": "PIXIT Backend API",
    "version": "1.0.0",
    "timestamp": "2026-11-28T18:15:00.000Z"
  }
  ```

### Image Upload
- `POST /api/v1/images/upload`
- Multipart form-data with `images` field.
- Validates file signatures, enforces limits, and returns image metadata.

### Single Compression
- `POST /api/v1/images/compress`
- Parameters:
  - `imageId` (string, required)
  - `outputFormat` (`jpeg` | `png` | `webp` | `avif` | `original`)
  - `quality` (number, 1–100)
  - `preset` (`BALANCED` | `HIGH_COMPRESSION` | `BEST_QUALITY`)
  - `width` (number, optional)
  - `height` (number, optional)
  - `stripMetadata` (boolean, optional)

### Batch Compression
- `POST /api/v1/images/compress/batch`
- Accepts an array of `imageIds` with shared settings, or an `images` array with individual configurations.
- Returns per-image results and summary statistics.

### Download Image
- `GET /api/v1/images/:id/download`
- Streams the compressed image with safe `Content-Disposition` attachment headers.

### Download ZIP Archive
- `POST /api/v1/images/download/zip`
- Accepts `imageIds` array and optional `archiveName`.
- Streams a generated ZIP file and cleans up the temporary archive on completion.

### Job Status
- `GET /api/v1/jobs/:jobId`
- Returns status (`QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`, `EXPIRED`) and progress counters.

## Security Controls

- **Magic Byte Inspection**: Verifies actual binary headers to prevent file extension spoofing.
- **Path Traversal Defense**: All file paths are validated against storage directory roots.
- **Automated Cleanup**: A background worker deletes temporary files older than 1 hour.
- **Negative Savings Prevention**: If compression produces a larger file without format conversion or resize, the original file is preserved.
- **Alpha Channel Handling**: Transparent PNGs converted to JPEG are automatically flattened against white.
- **EXIF Auto-Orientation**: Preserves correct orientation prior to stripping metadata.
