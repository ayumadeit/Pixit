<p align="center">
  <img src="assets/logo.png" alt="Pixit Logo" width="260" />
</p>

<p align="center">
  <strong>Less weight. More pixels.</strong><br>
  A high-performance image compression and optimization platform powered by Express, Sharp, and TypeScript.
</p>

<p align="center">
  <a href="https://trypixit.vercel.app" target="_blank">
    <img src="https://img.shields.io/badge/Deployed%20on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Deployed on Vercel" />
  </a>
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Sharp-99CC00?style=flat-square&logo=sharp&logoColor=white" alt="Sharp" />
  <img src="https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square" alt="License" />
</p>

<p align="center">
  <a href="https://trypixit.vercel.app"><strong>🌐 Live Web App: trypixit.vercel.app</strong></a>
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
- **Privacy-First Architecture**: Client-side execution with zero permanent data retention, no tracking cookies, and ephemeral server processing.
- **Aesthetic Appearance System**:
  - 🌙 **Dark Mode (Signature)**: Deep obsidian night mode with animated red-black fluid gradient mesh, frosted glassmorphism, and ruby-rose glow accents.
  - ❄️ **Winter Frost**: Atmospheric glacial cyan aesthetic with cascading CSS snowfall particle animations.
  - ☀️ **Light Mode**: Clean, warm editorial aesthetic with high contrast and subtle parchment warmth.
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
├── client-api.js            # Client library for backend API communication
├── index.html               # Frontend interface
└── README.md
```

## Privacy & Data Security

Privacy is a core architectural pillar of PIXIT:

- **Client-Side Privacy by Default**: In *Browser Engine* mode, all image compression, resizing, and format conversions happen locally in your device's memory using the Canvas API. Your photos never leave your machine.
- **Ephemeral Backend Processing**: When utilizing the optional high-speed Sharp engine, image files are processed transiently in temporary volatile storage (`/tmp`) and are wiped immediately afterward. Original media is never permanently logged or stored.
- **Zero Tracking & No Cookies**: PIXIT does not use tracking cookies, analytics trackers, advertising beacons, or third-party profiling. Appearance preferences (such as your chosen theme) are saved solely in your browser's `localStorage`.
- **100% Transparent & Open Source**: The entire pipeline—from frontend client logic to backend controllers—is open source and freely auditable on GitHub.

## Deployment

Pixit is deployed and hosted on **Vercel** with continuous deployment from the `main` branch:
- **Production URL**: [https://trypixit.vercel.app](https://trypixit.vercel.app)

## License & Copyright

Distributed under the MIT License. See [LICENSE](LICENSE) for details.

Copyright © 2026 [ayumadeit](https://github.com/ayumadeit). All rights reserved.

> *PIXIT is an independent open-source project built for private, client-side and high-performance image compression.*
