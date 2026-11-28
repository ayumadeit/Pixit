import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { runStorageCleanup } from '../src/utils/cleanup.js';
import { ensureStorageDirectories } from '../src/utils/file-utils.js';
import { cleanupTestFixtures, createTestFixtures, TestFixtures } from './fixtures/sample-images.js';

describe('PIXIT Backend API Test Suite', () => {
  let app: any;
  let fixtures: TestFixtures;
  let uploadedJpegId: string;
  let uploadedPngId: string;
  let uploadedWebpId: string;
  let uploadedAvifId: string;

  beforeAll(async () => {
    await ensureStorageDirectories();
    fixtures = await createTestFixtures(path.resolve(__dirname, '..'));
    app = createApp();
  });

  afterAll(async () => {
    await cleanupTestFixtures(fixtures.fixturesDir);
  });

  describe('Health Checks', () => {
    it('should return UP on /health', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('UP');
    });

    it('should return UP on /api/v1/health', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('UP');
    });
  });

  describe('Image Upload API (POST /api/v1/images/upload)', () => {
    it('should upload valid images and return correct metadata', async () => {
      const res = await request(app)
        .post('/api/v1/images/upload')
        .attach('images', fixtures.jpegPath)
        .attach('images', fixtures.pngPath);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.images.length).toBe(2);

      const jpegUpload = res.body.data.images[0];
      expect(jpegUpload.uploadStatus).toBe('SUCCESS');
      expect(jpegUpload.format).toBe('jpeg');
      expect(jpegUpload.width).toBe(300);
      expect(jpegUpload.height).toBe(200);
      expect(jpegUpload.id).toBeDefined();
      uploadedJpegId = jpegUpload.id;

      const pngUpload = res.body.data.images[1];
      expect(pngUpload.uploadStatus).toBe('SUCCESS');
      expect(pngUpload.format).toBe('png');
      expect(pngUpload.width).toBe(250);
      expect(pngUpload.height).toBe(150);
      uploadedPngId = pngUpload.id;
    });

    it('should upload WebP and AVIF images', async () => {
      const res = await request(app)
        .post('/api/v1/images/upload')
        .attach('images', fixtures.webpPath)
        .attach('images', fixtures.avifPath);

      expect(res.status).toBe(201);
      expect(res.body.data.images[0].format).toBe('webp');
      expect(res.body.data.images[1].format).toBe('avif');
      uploadedWebpId = res.body.data.images[0].id;
      uploadedAvifId = res.body.data.images[1].id;
    });

    it('should reject non-image file extensions', async () => {
      const res = await request(app)
        .post('/api/v1/images/upload')
        .attach('images', fixtures.textFilePath);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UPLOAD_ERROR');
    });

    it('should reject corrupted image files with invalid signature', async () => {
      const res = await request(app)
        .post('/api/v1/images/upload')
        .attach('images', fixtures.corruptedPath);

      expect(res.status).toBe(400);
      expect(res.body.data.images[0].uploadStatus).toBe('FAILED');
    });

    it('should return error when no files are uploaded', async () => {
      const res = await request(app).post('/api/v1/images/upload');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('NO_FILES_UPLOADED');
    });
  });

  describe('Compression Engine (POST /api/v1/images/compress)', () => {
    let compressedJpegRef: string;

    it('should compress JPEG with BALANCED preset', async () => {
      const res = await request(app)
        .post('/api/v1/images/compress')
        .send({
          imageId: uploadedJpegId,
          outputFormat: 'jpeg',
          preset: 'BALANCED',
          quality: 75
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.jobId).toBeDefined();
      expect(res.body.data.optimized.format).toBe('jpeg');
      expect(res.body.data.optimized.size).toBeGreaterThan(0);
      expect(res.body.data.downloadReference).toBeDefined();
      compressedJpegRef = res.body.data.downloadReference;
    });

    it('should convert JPEG to WebP with HIGH_COMPRESSION', async () => {
      const res = await request(app)
        .post('/api/v1/images/compress')
        .send({
          imageId: uploadedJpegId,
          outputFormat: 'webp',
          preset: 'HIGH_COMPRESSION'
        });

      expect(res.status).toBe(200);
      expect(res.body.data.optimized.format).toBe('webp');
      expect(res.body.data.optimized.size).toBeGreaterThan(0);
    });

    it('should convert PNG to AVIF', async () => {
      const res = await request(app)
        .post('/api/v1/images/compress')
        .send({
          imageId: uploadedPngId,
          outputFormat: 'avif',
          quality: 60
        });

      expect(res.status).toBe(200);
      expect(res.body.data.optimized.format).toBe('avif');
      expect(res.body.data.optimized.size).toBeGreaterThan(0);
    });

    it('should resize image while maintaining aspect ratio and without enlargement', async () => {
      const res = await request(app)
        .post('/api/v1/images/compress')
        .send({
          imageId: uploadedJpegId,
          width: 150,
          height: 100
        });

      expect(res.status).toBe(200);
      expect(res.body.data.optimized.width).toBeLessThanOrEqual(150);
      expect(res.body.data.optimized.height).toBeLessThanOrEqual(100);
    });

    it('should reject invalid dimensions or quality outside 1-100', async () => {
      const res = await request(app)
        .post('/api/v1/images/compress')
        .send({
          imageId: uploadedJpegId,
          quality: 150
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 404 for non-existent image reference', async () => {
      const res = await request(app)
        .post('/api/v1/images/compress')
        .send({
          imageId: 'non-existent-uuid-12345'
        });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('IMAGE_NOT_FOUND');
    });
  });

  describe('Batch Compression (POST /api/v1/images/compress/batch)', () => {
    it('should compress multiple images in batch and provide summary', async () => {
      const res = await request(app)
        .post('/api/v1/images/compress/batch')
        .send({
          imageIds: [uploadedJpegId, uploadedPngId, uploadedWebpId],
          outputFormat: 'webp',
          preset: 'BALANCED'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalImages).toBe(3);
      expect(res.body.data.successfullyCompressed).toBe(3);
      expect(res.body.data.failedImages).toBe(0);
      expect(res.body.data.totalOriginalSize).toBeGreaterThan(0);
      expect(res.body.data.totalOptimizedSize).toBeGreaterThan(0);
      expect(res.body.data.items.length).toBe(3);
    });

    it('should handle partial batch failures gracefully without crashing', async () => {
      const res = await request(app)
        .post('/api/v1/images/compress/batch')
        .send({
          imageIds: [uploadedJpegId, 'fake-id-that-does-not-exist'],
          outputFormat: 'jpeg'
        });

      expect(res.status).toBe(200);
      expect(res.body.data.totalImages).toBe(2);
      expect(res.body.data.successfullyCompressed).toBe(1);
      expect(res.body.data.failedImages).toBe(1);
    });
  });

  describe('Download & ZIP Archives', () => {
    let processedRef1: string;
    let processedRef2: string;

    beforeAll(async () => {
      const res1 = await request(app)
        .post('/api/v1/images/compress')
        .send({ imageId: uploadedJpegId, outputFormat: 'jpeg' });
      processedRef1 = res1.body.data.downloadReference;

      const res2 = await request(app)
        .post('/api/v1/images/compress')
        .send({ imageId: uploadedPngId, outputFormat: 'webp' });
      processedRef2 = res2.body.data.downloadReference;
    });

    it('should download a single processed image with safe Content-Disposition', async () => {
      const res = await request(app).get(`/api/v1/images/${processedRef1}/download`);

      expect(res.status).toBe(200);
      expect(res.header['content-type']).toBe('image/jpeg');
      expect(res.header['content-disposition']).toContain('attachment; filename=');
      expect(res.body.length).toBeGreaterThan(0);
    });

    it('should return 404 when downloading non-existent processed image', async () => {
      const res = await request(app).get('/api/v1/images/invalid-ref-12345/download');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('DOWNLOAD_NOT_FOUND');
    });

    it('should generate and stream a ZIP archive for multiple processed images', async () => {
      const res = await request(app)
        .post('/api/v1/images/download/zip')
        .send({
          imageIds: [processedRef1, processedRef2],
          archiveName: 'pixit-test.zip'
        })
        .buffer()
        .parse((res, callback) => {
          const data: Buffer[] = [];
          res.on('data', (chunk) => data.push(chunk));
          res.on('end', () => callback(null, Buffer.concat(data)));
        });

      expect(res.status).toBe(200);
      expect(res.header['content-type']).toBe('application/zip');
      expect(res.header['content-disposition']).toContain('attachment; filename="pixit-test.zip"');
      expect(res.body.length).toBeGreaterThan(0);
    });
  });

  describe('Job Status API (GET /api/v1/jobs/:jobId)', () => {
    it('should retrieve job status for completed compression', async () => {
      const compRes = await request(app)
        .post('/api/v1/images/compress')
        .send({ imageId: uploadedJpegId });

      const jobId = compRes.body.data.jobId;

      const jobRes = await request(app).get(`/api/v1/jobs/${jobId}`);
      expect(jobRes.status).toBe(200);
      expect(jobRes.body.data.jobId).toBe(jobId);
      expect(jobRes.body.data.status).toBe('COMPLETED');
      expect(jobRes.body.data.startTime).toBeDefined();
    });

    it('should return 404 for unknown job ID', async () => {
      const res = await request(app).get('/api/v1/jobs/unknown-job-id-999');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('JOB_NOT_FOUND');
    });
  });

  describe('Storage & Retention Cleanup', () => {
    it('should execute storage cleanup without errors', async () => {
      const result = await runStorageCleanup();
      expect(result).toHaveProperty('deleted');
      expect(typeof result.deleted).toBe('number');
    });
  });
});
