import { NextFunction, Request, Response } from 'express';
import { downloadService } from '../services/download.service.js';
import { safeUnlink } from '../utils/file-utils.js';
import { zipDownloadSchema } from '../validators/image.validator.js';

export async function downloadSingleImageController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idParam = req.params.id;
    const id = Array.isArray(idParam) ? idParam[0] : idParam;
    if (!id) {
      res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_ID',
          message: 'Image ID parameter is required.'
        }
      });
      return;
    }

    const { filePath, downloadFilename, mimeType, fileSize } =
      await downloadService.getSingleDownload(id);

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', fileSize.toString());
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(downloadFilename)}"`
    );

    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
}

export async function downloadZipController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const validated = zipDownloadSchema.parse(req.body);

    const { archivePath, filename } = await downloadService.createZipArchive(
      validated.imageIds,
      validated.archiveName
    );

    res.download(archivePath, filename, async (err) => {
      // Clean up temporary archive file after download finishes or errors
      await safeUnlink(archivePath);
      if (err && !res.headersSent) {
        next(err);
      }
    });
  } catch (error) {
    next(error);
  }
}
