import express from 'express';
import { getSchemes, getSchemeById } from '../controllers/schemeController.js';
import { validateMongoId } from '../middleware/validators.js';

const router = express.Router();

router.get('/', getSchemes);
router.get('/:id', validateMongoId, getSchemeById);

export default router;
