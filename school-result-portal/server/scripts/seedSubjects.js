// server/scripts/seedSubjects.js
require('../config/dnsFallback');
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Subject = require('../models/Subject');

const subjects = [
  // Core (compulsory for all)
  { name: 'English Language', code: 'ENG', isCore: true },
  { name: 'Mathematics', code: 'MTH', isCore: true },

  // Junior Secondary subjects
  { name: 'Basic Science', code: 'BSC' },
  { name: 'Basic Technology', code: 'BTC' },
  { name: 'Social Studies', code: 'SOS' },
  { name: 'Civic Education', code: 'CIV' },
  { name: 'Business Studies', code: 'BUS' },
  { name: 'Computer Studies', code: 'CST' },
  { name: 'Agricultural Science', code: 'AGR' },
  { name: 'Home Economics', code: 'HEC' },
  { name: 'French', code: 'FRE' },

  // Senior Secondary subjects
  { name: 'Physics', code: 'PHY' },
  { name: 'Chemistry', code: 'CHM' },
  { name: 'Biology', code: 'BIO' },
  { name: 'Further Mathematics', code: 'FMT' },
  { name: 'Economics', code: 'ECO' },
  { name: 'Government', code: 'GOV' },
  { name: 'Literature in English', code: 'LIT' },
  { name: 'Geography', code: 'GEO' },
  { name: 'Christian Religious Studies', code: 'CRS' },
  { name: 'Islamic Religious Studies', code: 'IRS' },
  { name: 'Yoruba', code: 'YOR' },
  { name: 'Igbo', code: 'IGB' },
  { name: 'Hausa', code: 'HAU' },
  { name: 'Fine Art', code: 'ART' },
];

const run = async () => {
  await connectDB();

  let created = 0;
  for (const s of subjects) {
    const result = await Subject.updateOne(
      { code: s.code },
      { $setOnInsert: s },
      { upsert: true }
    );
    if (result.upsertedCount) created++;
  }

  const total = await Subject.countDocuments();
  console.log(`[seed:subjects] Created ${created} new; total in DB: ${total}`);
  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error('[seed:subjects] Failed:', err);
  process.exit(1);
});