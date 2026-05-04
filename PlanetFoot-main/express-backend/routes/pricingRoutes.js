import express from 'express';
import mongoose from 'mongoose';
import PricingRule from '../models/PricingRule.js';
import SportCategory from '../models/SportCategory.js';
import User from '../models/User.js';

const router = express.Router();

// @route   GET /api/pricing
// @desc    Get active pricing rules per category
router.get('/', async (req, res) => {
  try {
    const rules = await PricingRule.find({ isActive: true })
      .populate('categoryId', 'code label');
    res.json(rules);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/pricing/admin
// @desc    Get pricing rules with details for admin
router.get('/admin', async (req, res) => {
  try {
    const categories = await SportCategory.find({ isActive: true });
    const pricingData = await Promise.all(categories.map(async (cat) => {
      const activeRule = await PricingRule.findOne({ categoryId: cat._id, isActive: true });
      return {
        category: cat,
        activeRule: activeRule
      };
    }));
    res.json(pricingData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/pricing/history
// @desc    Historique des modifications tarifaires (règles désactivées)
// @query   limit (défaut 5), offset (défaut 0, pour pagination)
router.get('/history', async (req, res) => {
  try {
    const limit  = Math.max(1, parseInt(req.query.limit)  || 5);
    const offset = Math.max(0, parseInt(req.query.offset) || 0);

    // Nombre total de modifications (règles inactives)
    const total = await PricingRule.countDocuments({ isActive: false });

    // Règles inactives, les plus récentes en premier
    const inactiveRules = await PricingRule.find({ isActive: false })
      .sort({ validTo: -1 })
      .skip(offset)
      .limit(limit)
      .populate('categoryId', 'code label');

    // Pour chaque ancienne règle, retrouver la règle qui l'a remplacée
    // et résoudre le nom de l'admin depuis l'ObjectId si nécessaire
    const history = await Promise.all(
      inactiveRules.map(async (oldRule) => {
        const newRule = await PricingRule.findOne({
          categoryId: oldRule.categoryId,
          validFrom:  { $gte: oldRule.validTo },
        }).sort({ validFrom: 1 });

        // Résolution du nom de l'admin
        let adminName = oldRule.createdByAdminId || 'Admin';
        if (adminName && mongoose.isValidObjectId(adminName)) {
          const adminUser = await User.findById(adminName).select('fullName').lean();
          adminName = adminUser?.fullName || adminName;
        }

        return {
          date:          oldRule.validTo,
          categoryCode:  oldRule.categoryId?.code  ?? '',
          categoryLabel: oldRule.categoryId?.label ?? 'Catégorie inconnue',
          oldPrice:      oldRule.priceAmount,
          newPrice:      newRule?.priceAmount ?? null,
          adminName,
        };
      })
    );

    res.json({ total, history });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/pricing/:categoryId
// @desc    Update price for a category (creates new rule, deactivates old)
router.put('/:categoryId', async (req, res) => {
  try {
    const { priceAmount, adminId } = req.body;
    const { categoryId } = req.params;

    if (!priceAmount || priceAmount <= 0) {
      return res.status(400).json({ message: "Le montant doit être supérieur à 0." });
    }

    const today = new Date();

    // Désactiver la règle active courante
    await PricingRule.updateMany(
      { categoryId, isActive: true },
      { isActive: false, validTo: today }
    );

    // Créer la nouvelle règle active
    const newRule = await PricingRule.create({
      categoryId,
      priceAmount,
      isActive: true,
      validFrom: today,
      createdByAdminId: adminId || 'Admin',
    });

    res.status(201).json(newRule);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
