require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const seedData = async () => {
  try {
    await connectDB();

    const hubs = [
      {
        name: 'Ahmedabad Central Hub',
        city: 'Ahmedabad',
        pincode: '380001',
        isOperational: true,
      },
      {
        name: 'Surat Express Hub',
        city: 'Surat',
        pincode: '395003',
        isOperational: true,
      },
      {
        name: 'Vadodara Maintenance Hub',
        city: 'Vadodara',
        pincode: '390001',
        isOperational: false,
      },
      {
        name: 'Rajkot West Hub',
        city: 'Rajkot',
        pincode: '360001',
        isOperational: true,
      },
    ];

    for (const hubData of hubs) {
      await Hub.findOneAndUpdate(
        { name: hubData.name },
        hubData,
        { upsert: true, new: true, runValidators: true }
      );
    }

    const customerPassword = await bcrypt.hash('Customer@123', 10);
    await Customer.findOneAndUpdate(
      { email: 'customer@swiftparcel.in' },
      {
        name: 'Aarav Patel',
        email: 'customer@swiftparcel.in',
        password: customerPassword,
        phone: '9876543210',
        role: 'customer',
      },
      { upsert: true, new: true, runValidators: true }
    );

    const agentPassword = await bcrypt.hash('Agent@123', 10);
    await Customer.findOneAndUpdate(
      { email: 'agent@swiftparcel.in' },
      {
        name: 'Riya Shah',
        email: 'agent@swiftparcel.in',
        password: agentPassword,
        phone: '9876501234',
        role: 'agent',
      },
      { upsert: true, new: true, runValidators: true }
    );

    const adminPassword = await bcrypt.hash('yashvi@007', 10);
    await Customer.findOneAndUpdate(
      { email: 'yashvi@gmail.com' },
      {
        name: 'Yashvi (Admin)',
        email: 'yashvi@gmail.com',
        password: adminPassword,
        phone: '9876540007',
        role: 'admin',
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log(
      'Seed completed: 4 hubs (1 non-operational), 1 customer, 1 agent, and 1 admin account'
    );
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedData();
