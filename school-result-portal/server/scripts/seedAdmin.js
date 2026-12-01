// server/scripts/seedAdmin.js  - CommonJS
require('../utils/dnsFix');
require('dotenv').config();

if (!process.env.MONGO_URI) {
  console.error('[seed] MONGO_URI is missing. Is .env in server/?');
  process.exit(1);
}

const mongoose = require('mongoose');
const User = require('../models/User');

const ADMIN = {
  fullName: 'System Administrator',
  email: 'admin@fgc.edu.ng',
  password: 'ChangeMe@2025',   // PLAIN — pre('save') hashes it
  role: 'admin',
};

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('[db] MongoDB connected:', mongoose.connection.host);
    console.log('[db] Database:', mongoose.connection.name);

    const existing = await User.findOne({ email: ADMIN.email });
    if (existing) {
      console.log('[seed] Admin already exists:', ADMIN.email);
    } else {
      await User.create(ADMIN);   // pre('save') hashes password — no manual bcrypt
      console.log('[seed] Admin created:', ADMIN.email);
    }

    console.log(`[seed] Users in DB: ${await User.countDocuments()}`);
  } catch (err) {
    console.error('[seed] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();