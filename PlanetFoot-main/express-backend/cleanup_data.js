import mongoose from 'mongoose';
import User from './models/User.js';
import Reservation from './models/Reservation.js';

const MONGO_URI = 'mongodb://localhost:27017/planetefoot';

async function cleanupData() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for cleanup...');

    // Delete all clients
    const userResult = await User.deleteMany({ role: 'client' });
    console.log(`Deleted ${userResult.deletedCount} client users.`);

    // Delete all reservations (as they link to clients)
    const resResult = await Reservation.deleteMany({});
    console.log(`Deleted ${resResult.deletedCount} reservations.`);

    console.log('Cleanup complete. Admin accounts preserved.');
    process.exit(0);
  } catch (error) {
    console.error('Cleanup failed:', error);
    process.exit(1);
  }
}

cleanupData();
