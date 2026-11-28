# Pixit 🖼️⚡

> **Less weight. More pixels.**  
> A playful, high-performance image compression and optimization platform powered by an Express/Sharp backend and a responsive, interactive frontend.

---

## ✨ Features

- **🚀 Sharp Compression Engine**: Enterprise-grade compression using Node.js & Sharp with multi-threaded libvips image processing.
- **🎯 Multiple Formats**: Supports input and output for **JPEG**, **PNG**, **WebP**, and **AVIF** (with smart fallback and transparent PNG preservation).
- **🎚️ Interactive Comparison Slider**: Compare the original image side-by-side with the compressed output before saving.
- **⚡ Smart Presets & Quality Tuning**:
  - `BALANCED`: Ideal trade-off between file size and perceptual quality
  - `HIGH_COMPRESSION`: Aggressive size reduction for web publishing
  - `BEST_QUALITY`: Maximum visual fidelity with clean details
  - Custom quality slider (1–100%) and custom width/height resizing
- **📦 Batch Compression & ZIP Streaming**: Process multiple images simultaneously with controlled concurrency and download a bundled `.zip` archive.
- **🛡️ Intelligent File Safeguards**: Automatically prevents negative compression savings by retaining the original file if the output is larger.
- **🔒 Privacy & Security First**: Magic-byte signature verification, path traversal prevention, rate limiting, and automated 1-hour temp file garbage collection.
- **🌐 Dual-Engine Architecture**: Seamlessly connects to the Sharp backend API (`/api/v1`) or gracefully falls back to client-side HTML5 Canvas processing when offline.

---

## 🚀 Getting Started

### 1. Run the Backend API:

```bash
cd backend
npm install
npm run dev
```

The backend server starts on `http://localhost:5000` with API endpoints mounted at `http://localhost:5000/api/v1`.

### 2. Open the Frontend:

Open `index.html` in your browser, or let the backend serve it automatically at `http://localhost:5000`.

The frontend navigation badge will indicate:
- **`⚡ Sharp Engine (Active)`** when the backend is connected.
- **`Browser Engine (Offline)`** with automatic Canvas fallback if the backend is stopped.

---

## 🧪 Testing

Execute the comprehensive Vitest integration test suite (covering uploads, Sharp compression, batch processing, ZIP streaming, and storage cleanup):

```bash
cd backend
npm test
```

---

## 📁 Repository Structure

```
Pixit/
├── index.html              # Frontend user interface & comparison slider
├── api.js                  # Frontend API client for backend integration
├── backend/                # Production-ready TypeScript / Express / Sharp backend
│   ├── src/                # Controllers, services, routes, middleware, validators
│   ├── storage/            # Temporary directories for originals, processed & archives
│   ├── tests/              # Full Vitest integration test suite
│   ├── .env.example
│   ├── package.json
│   └── README.md           # In-depth backend API documentation
└── README.md
```

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
