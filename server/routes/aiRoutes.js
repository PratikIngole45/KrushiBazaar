import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { processChat, translateHistory } from '../controllers/aiController.js';

const router = express.Router();

// Optional protect middleware: extract authenticated user if token present, otherwise proceed gracefully
const optionalProtect = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      if (token && token !== 'null' && token !== 'undefined') {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || '7c8a32b9f614d9e05f3a2b4e78c1d5f9a6b3c8e4d2f1a0b7c5e9d3f8a4b2c1e0');
        req.user = await User.findById(decoded.id).select('-password');
      }
    } catch (err) {
      // Token expired or invalid: continue gracefully without blocking the chat request
      req.user = null;
    }
  }
  next();
};

router.post('/chat', optionalProtect, processChat);
router.post('/translate-history', optionalProtect, translateHistory);

export default router;
