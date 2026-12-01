// server/config/db.js  - CommonJS
const dns = require('node:dns/promises');
dns.setServers(['1.1.1.1', '8.8.8.8']);   // set BEFORE connect(), every time

const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('[db] MONGO_URI is not set');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`[db] MongoDB connected: ${conn.connection.host}`);
    console.log(`[db] Database: ${conn.connection.name}`);
  } catch (err) {
    console.error('[db] Connection error:', err.message);
    process.exit(1);   // no localhost fallback
  }
}

module.exports = connectDB;