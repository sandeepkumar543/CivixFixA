import express from 'express';
import { analyzeImage, checkDuplicates } from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/multerMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/analyze-image', upload.single('image'), analyzeImage);
router.post('/check-duplicates', checkDuplicates);

export default router;
