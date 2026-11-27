# Pixit 🖼️⚡

> **Less weight. More pixels.**  
> A playful, lightweight, privacy-first in-browser image compressor and optimizer.

---

## ✨ Features

- **🔒 100% Client-Side Privacy**: Runs entirely in your browser using the HTML5 Canvas API. Your images never leave your computer or touch any external server.
- **🎯 Multiple Formats**: Supports input and output for **JPEG**, **PNG**, **WebP**, and **AVIF** (with automatic fallback where browser encoding isn't supported).
- **🎚️ Interactive Comparison Slider**: Compare the original image side-by-side with the compressed output before saving.
- **⚡ Flexible Compression Settings**:
  - Fine-grained quality slider (1–100%)
  - Compression presets: *Balanced*, *Smaller* (high compression), or *Sharper* (maximum fidelity)
  - Custom dimension resizing (maintains aspect ratio or custom width/height)
- **📦 Batch Compression & ZIP Export**: Compress multiple images at once and download them individually or bundled together in a `.zip` archive.
- **🎨 Handcrafted UI**: Lightweight styling with dark mode support, smooth animations, and playful doodle accents.

---

## 🚀 Getting Started

Pixit requires no build steps, backend servers, or heavy frameworks.

### Run locally:

1. Clone the repository:
   ```bash
   git clone https://github.com/ayumadeit/Pixit.git
   cd Pixit
   ```

2. Open `index.html` in your favorite modern browser:
   - On Windows: double-click `index.html` or run `start index.html`
   - On macOS: `open index.html`
   - On Linux: `xdg-open index.html`
   - Or serve with any static server: `npx serve .` / `python -m http.server`

---

## 🛠️ How It Works

1. **Intake**: Drop images (JPG, PNG, WebP, AVIF up to 50MB each) or use the file picker.
2. **Processing**: Uses `createImageBitmap` and `HTMLCanvasElement.toBlob()` to resample and re-encode images client-side.
3. **Packaging**: Generates compliant ZIP archives on the fly in pure JavaScript without external library dependencies using raw byte-level stream construction and CRC-32 checksums.

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
