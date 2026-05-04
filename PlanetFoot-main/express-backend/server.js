import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import clientRoutes from './routes/clientRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import terrainRoutes from './routes/terrainRoutes.js';
import sportCategoryRoutes from './routes/sportCategoryRoutes.js';
import pricingRoutes from './routes/pricingRoutes.js';
import businessHoursRoutes from './routes/businessHoursRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { startSubscriptionCron } from './jobs/subscriptionCron.js';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/terrains', terrainRoutes);
app.use('/api/sport-categories', sportCategoryRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api', businessHoursRoutes); // Changed from /api/admin to /api to allow /api/business-hours
app.use('/api/admin/subscriptions', subscriptionRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Express backend is running' });
});

// Database connection
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/planetefoot';

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    startSubscriptionCron();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error);
  });
