const mongoose = require('mongoose');
const bcryptjs = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

const seedDatabase = async () => {
  try {
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ppmanagement';
    
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing users (optional - comment out if you want to keep existing users)
    // await User.deleteMany({});

    // Create default admin user
    const adminUser = await User.findOne({ email: 'admin@ucqatppw.com' });
    
    if (!adminUser) {
      const admin = await User.create({
        name: 'Admin User',
        email: 'admin@ucqatppw.com',
        password: 'Admin@123456', // Change this to a secure password
        role: 'admin',
      });
      console.log('Admin user created successfully!');
      console.log('Admin Credentials:');
      console.log('Email: admin@ucqatppw.com');
      console.log('Password: Admin@123456');
      console.log('\nPlease change this password after first login!');
    } else {
      console.log('Admin user already exists');
    }

    // Create a sample worker user
    const workerUser = await User.findOne({ email: 'worker@ucqatppw.com' });
    
    if (!workerUser) {
      const worker = await User.create({
        name: 'Sample Worker',
        email: 'worker@ucqatppw.com',
        password: 'Worker@123456',
        role: 'worker',
      });
      console.log('\nSample worker user created successfully!');
      console.log('Worker Credentials:');
      console.log('Email: worker@ucqatppw.com');
      console.log('Password: Worker@123456');
    } else {
      console.log('\nWorker user already exists');
    }

    console.log('\nDatabase seeding completed!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }
};

seedDatabase();
