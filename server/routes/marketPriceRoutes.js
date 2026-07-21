import express from 'express';
import { getMarketPrices } from '../controllers/marketPriceController.js';
import { validateMarketPriceQuery } from '../middleware/validators.js';

const router = express.Router();

router.get('/', validateMarketPriceQuery, getMarketPrices);

export default router;
