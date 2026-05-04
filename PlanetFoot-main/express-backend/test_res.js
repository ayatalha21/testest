import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const test = async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/planetefoot');
  const Reservation = (await import('./models/Reservation.js')).default;
  
  // Find reservations
  const resList = await Reservation.find({ status: { $in: ['En attente', 'Confirmée'] } });
  console.log('Reservations:', resList.map(r => `${r.date} ${r.time} ${r.status}`));
  
  process.exit(0);
};
test();
