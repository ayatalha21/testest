import mongoose from 'mongoose';
import SportCategory from './express-backend/models/SportCategory.js';
import PricingRule from './express-backend/models/PricingRule.js';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/planetefoot';

const initData = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const categories = [
      { code: 'FOOT_6V6', label: 'Football 6v6', defaultPrice: 300 },
      { code: 'FOOT_7V7', label: 'Football 7v7', defaultPrice: 400 },
      { code: 'PADEL', label: 'Padel', defaultPrice: 200 },
    ];

    for (const cat of categories) {
      let category = await SportCategory.findOne({ code: cat.code });
      if (!category) {
        category = await SportCategory.create({
          code: cat.code,
          label: cat.label,
          isActive: true
        });
        console.log(`Category created: ${cat.label}`);
      }

      // Check if active pricing rule exists
      const activeRule = await PricingRule.findOne({ categoryId: category._id, isActive: true });
      if (!activeRule) {
        await PricingRule.create({
          categoryId: category._id,
          priceAmount: cat.defaultPrice,
          isActive: true,
          validFrom: new Date(),
          createdByAdminId: 'System'
        });
        console.log(`Default pricing created for: ${cat.label}`);
      }
    }

    console.log('Initialization complete');
    process.exit(0);
  } catch (error) {
    console.error('Initialization error:', error);
    process.exit(1);
  }
};

initData();
