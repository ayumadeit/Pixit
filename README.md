<p align="center">
  <img src="assets/logo.png" alt="Pixit Logo" width="260" />
</p>

<p align="center">
  <strong>Less weight. More pixels.</strong><br>
  A high-performance image compression and optimization platform powered by Express, Sharp, and TypeScript.
</p>

---

## Overview

Pixit is an image compression tool designed to optimize image files without compromising visual quality. It features a Node.js/Sharp backend for high-throughput image processing and an interactive frontend with a before-and-after split comparison slider.

## Features

- **Multi-Format Support**: Compression and format conversion for JPEG, PNG, WebP, and AVIF.
- **Sharp Processing Engine**: Fast, multi-threaded image transformation using libvips.
- **Smart Presets**: Predefined configurations (`BALANCED`, `HIGH_COMPRESSION`, `BEST_QUALITY`) along with custom quality and dimension adjustments.
- **Safeguard Optimization**: Detects and retains the original file if compression results in a larger file.
- **Batch Processing & ZIP Export**: Parallel compression with controlled concurrency and archive generation.
- **Interactive Comparison**: Side-by-side visual inspection of original and compressed results.
- **Dual-Engine Architecture**: Operates against the Sharp backend API with automatic fallback to in-browser Canvas processing if offline.

## Getting Started

### Prerequisites

- Node.js (v18 or later)
- npm or pnpm

### 1. Run the Backend

```bash
cd backend
npm install
npm run dev
```

The API server runs on `http://localhost:5000` with endpoints available at `/api/v1`.

### 2. Run the Frontend

Open `index.html` directly in your browser, or access it via `http://localhost:5000` when the backend server is running.

## Testing

Run the integration test suite:

```bash
cd backend
npm test
```

## Project Structure

```
Pixit/
├── assets/
│   └── logo.png             # Project branding
├── backend/
│   ├── src/                 # Express, Sharp, controllers, and services
│   ├── tests/               # Vitest integration tests
│   ├── storage/             # Temporary staging storage
│   ├── package.json
│   └── README.md            # Backend API documentation
├── api.js                   # Client library for backend API communication
├── index.html               # Frontend interface
└── README.md
```

## License

MIT License. See [LICENSE](LICENSE) for details.
