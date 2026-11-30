/**
 * PIXIT — API Client
 * Reusable client for communicating with the PIXIT Backend API
 */

const getApiBase = () => {
  if (typeof window !== 'undefined' && window.PIXIT_API_URL) {
    return window.PIXIT_API_URL.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    // If opened directly from disk as file:///...
    if (window.location.protocol === 'file:' || !window.location.hostname) {
      return 'https://trypixit.vercel.app/api/v1';
    }
    // When running in the browser on live domains (Vercel, custom domain)
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return `${window.location.origin}/api/v1`;
    }
    // When served directly on port 5000
    if (window.location.port === '5000') {
      return `${window.location.origin}/api/v1`;
    }
  }
  // Default to localhost:5000 backend for local dev
  return 'http://localhost:5000/api/v1';
};

const PixitApi = {
  baseUrl: getApiBase(),

  /**
   * Health check to detect if backend is online
   */
  async checkHealth() {
    try {
      const res = await fetch(`${this.baseUrl}/health`, { signal: AbortSignal.timeout(3500) });
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'UP') return true;
      }
    } catch (_) {}

    // Fallback: If local/file attempt failed, try live Vercel backend
    if (this.baseUrl !== 'https://trypixit.vercel.app/api/v1') {
      try {
        const res = await fetch('https://trypixit.vercel.app/api/v1/health', { signal: AbortSignal.timeout(3500) });
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'UP') {
            this.baseUrl = 'https://trypixit.vercel.app/api/v1';
            return true;
          }
        }
      } catch (_) {}
    }

    return false;
  },

  /**
   * Upload multiple or single image files
   * POST /api/v1/images/upload
   */
  async uploadImages(files) {
    const formData = new FormData();
    for (const file of files) {
      formData.append('images', file);
    }

    const res = await fetch(`${this.baseUrl}/images/upload`, {
      method: 'POST',
      body: formData
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || 'Image upload failed');
    }
    return json.data;
  },

  /**
   * Compress a single image
   * POST /api/v1/images/compress
   */
  async compressImage(imageId, options = {}) {
    const res = await fetch(`${this.baseUrl}/images/compress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageId,
        outputFormat: options.outputFormat || 'original',
        quality: options.quality,
        preset: options.preset || 'BALANCED',
        width: options.width ? Number(options.width) : undefined,
        height: options.height ? Number(options.height) : undefined,
        stripMetadata: options.stripMetadata ?? true,
        preventEnlargement: options.preventEnlargement ?? true
      })
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || 'Compression failed');
    }
    return json.data;
  },

  /**
   * Compress multiple images in batch
   * POST /api/v1/images/compress/batch
   */
  async compressBatch(imageIds, sharedSettings = {}) {
    const res = await fetch(`${this.baseUrl}/images/compress/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageIds,
        outputFormat: sharedSettings.outputFormat || 'original',
        quality: sharedSettings.quality,
        preset: sharedSettings.preset || 'BALANCED',
        width: sharedSettings.width ? Number(sharedSettings.width) : undefined,
        height: sharedSettings.height ? Number(sharedSettings.height) : undefined,
        stripMetadata: sharedSettings.stripMetadata ?? true,
        preventEnlargement: sharedSettings.preventEnlargement ?? true
      })
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || 'Batch compression failed');
    }
    return json.data;
  },

  /**
   * Generates single download URL
   */
  getDownloadUrl(processedId) {
    return `${this.baseUrl}/images/${processedId}/download`;
  },

  /**
   * Request ZIP archive download for batch of processed images
   * POST /api/v1/images/download/zip
   */
  async downloadZip(imageIds, archiveName = 'pixit-images.zip') {
    const res = await fetch(`${this.baseUrl}/images/download/zip`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageIds, archiveName })
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error?.message || 'ZIP generation failed');
    }

    return await res.blob();
  },

  /**
   * Check job status
   * GET /api/v1/jobs/:jobId
   */
  async getJobStatus(jobId) {
    const res = await fetch(`${this.baseUrl}/jobs/${jobId}`);
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || 'Job status lookup failed');
    }
    return json.data;
  }
};

// Make available globally in browser or node
if (typeof window !== 'undefined') {
  window.PixitApi = PixitApi;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PixitApi };
}
