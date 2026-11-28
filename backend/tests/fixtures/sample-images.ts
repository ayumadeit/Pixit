import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';

export interface TestFixtures {
  fixturesDir: string;
  jpegPath: string;
  pngPath: string;
  pngTransparentPath: string;
  webpPath: string;
  avifPath: string;
  corruptedPath: string;
  textFilePath: string;
}

export async function createTestFixtures(baseDir: string): Promise<TestFixtures> {
  const fixturesDir = path.join(baseDir, 'test-fixtures');
  await fs.mkdir(fixturesDir, { recursive: true });

  const jpegPath = path.join(fixturesDir, 'sample.jpg');
  const pngPath = path.join(fixturesDir, 'sample.png');
  const pngTransparentPath = path.join(fixturesDir, 'transparent.png');
  const webpPath = path.join(fixturesDir, 'sample.webp');
  const avifPath = path.join(fixturesDir, 'sample.avif');
  const corruptedPath = path.join(fixturesDir, 'corrupted.jpg');
  const textFilePath = path.join(fixturesDir, 'not-image.txt');

  // 1. Create solid color JPEG (300x200)
  await sharp({
    create: {
      width: 300,
      height: 200,
      channels: 3,
      background: { r: 82, g: 107, b: 255 }
    }
  })
    .jpeg({ quality: 90 })
    .toFile(jpegPath);

  // 2. Create solid PNG
  await sharp({
    create: {
      width: 250,
      height: 150,
      channels: 3,
      background: { r: 245, g: 215, b: 110 }
    }
  })
    .png()
    .toFile(pngPath);

  // 3. Create transparent PNG (with alpha)
  await sharp({
    create: {
      width: 200,
      height: 200,
      channels: 4,
      background: { r: 79, g: 154, b: 107, alpha: 0.5 }
    }
  })
    .png()
    .toFile(pngTransparentPath);

  // 4. Create WebP
  await sharp({
    create: {
      width: 180,
      height: 120,
      channels: 3,
      background: { r: 32, g: 32, b: 32 }
    }
  })
    .webp({ quality: 80 })
    .toFile(webpPath);

  // 5. Create AVIF
  await sharp({
    create: {
      width: 160,
      height: 100,
      channels: 3,
      background: { r: 196, g: 81, b: 61 }
    }
  })
    .avif({ quality: 70 })
    .toFile(avifPath);

  // 6. Corrupted file (JPEG header followed by random garbage)
  await fs.writeFile(corruptedPath, Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x12, 0x34, 0x56, 0x78]));

  // 7. Non-image text file
  await fs.writeFile(textFilePath, 'This is a plain text file, not an image.');

  return {
    fixturesDir,
    jpegPath,
    pngPath,
    pngTransparentPath,
    webpPath,
    avifPath,
    corruptedPath,
    textFilePath
  };
}

export async function cleanupTestFixtures(fixturesDir: string): Promise<void> {
  try {
    await fs.rm(fixturesDir, { recursive: true, force: true });
  } catch {
    // Ignore cleanup error
  }
}
