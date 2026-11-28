import { Router } from 'express';
import { getJobStatusController } from '../controllers/job.controller.js';

const router = Router();

// Retrieve status and progress of a compression job
router.get('/:jobId', getJobStatusController);

export const jobRoutes = router;
