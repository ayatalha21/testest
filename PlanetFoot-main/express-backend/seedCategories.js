import mongoose from 'mongoose';
import dotenv from 'dotenv';
import SportCategory from './models/SportCategory.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/planetefoot';

const categories = [
  {
    code: 'FOOT_6V6',
    label: '6v6',
    description: 'Terrain de football pour 6 contre 6',
    defaultDurationMinutes: 60,
    isActive: true,
    displayOrder: 1
  },
  {
    code: 'FOOT_7V7',
    label: '7v7',
    description: 'Terrain de football pour 7 contre 7',
    defaultDurationMinutes: 60,
    isActive: true,
    displayOrder: 2
  },
  {
    code: 'PADEL',
    label: 'Padel',
    description: 'Terrain de Padel',
    defaultDurationMinutes: 60,
    isActive: true,
    displayOrder: 3
  }
];

const seedCategories = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Delete existing categories
    await SportCategory.deleteMany();
    console.log('Cleared existing sport categories');

    // Insert new categories
    await SportCategory.insertMany(categories);
    console.log('Successfully seeded sport categories!');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedCategories();
