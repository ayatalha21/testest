import express from 'express';
import SportCategory from '../models/SportCategory.js';

const router = express.Router();

// @route   GET /api/sport-categories
// @desc    Get all active sport categories
router.get('/', async (req, res) => {
  try {
    const categories = await SportCategory.find({ isActive: true }).sort({ displayOrder: 1 });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/sport-categories
// @desc    Create a sport category
router.post('/', async (req, res) => {
  try {
    const category = await SportCategory.create(req.body);
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
