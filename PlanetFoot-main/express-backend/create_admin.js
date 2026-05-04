import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/planetefoot';

const createAdmin = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const email = 'superadmin@planetefoot.com';
    const password = 'Admin@1234';

    const exists = await User.findOne({ email });
    if (!exists) {
      const adminUser = new User({
        fullName: 'Super Admin',
        phone: '0699999999',
        email,
        password,
        role: 'admin',
        isActive: true
      });
      await adminUser.save();
      console.log(`✅ Admin account created successfully!`);
      console.log(`   Email   : ${email}`);
      console.log(`   Password: ${password}`);
    } else {
      console.log(`ℹ️  Admin account ${email} already exists.`);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error creating admin:', error);
    process.exit(1);
  }
};

createAdmin();
