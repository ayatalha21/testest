import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/planetefoot';

async function fixIndices() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected.');

    const db = mongoose.connection.db;
    const terrainsCollection = db.collection('terrains');

    console.log('Checking indices on "terrains" collection...');
    const indices = await terrainsCollection.indexes();
    console.log('Current indices:', indices.map(i => i.name));

    if (indices.some(i => i.name === 'name_1')) {
      console.log('Dropping "name_1" index...');
      await terrainsCollection.dropIndex('name_1');
      console.log('Index "name_1" dropped successfully.');
    }

    if (indices.some(i => i.name === 'category_1_isActive_1_isBlocked_1')) {
      console.log('Dropping obsolete composite index...');
      await terrainsCollection.dropIndex('category_1_isActive_1_isBlocked_1');
      console.log('Obsolete composite index dropped.');
    }

    // Also check for other potential duplicate issues from old schema
    if (indices.some(i => i.name === 'internalName_1' && !indices.find(idx => idx.name === 'internalName_1').sparse)) {
       // Optional: could make it sparse or drop it if it conflicts with nulls
    }

    console.log('Cleanup complete.');
    process.exit(0);
  } catch (error) {
    console.error('Error fixing indices:', error);
    process.exit(1);
  }
}

fixIndices();
