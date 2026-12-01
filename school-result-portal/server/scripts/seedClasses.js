// server/scripts/seedClasses.js  - CommonJS
require('../utils/dnsFix');
require('dotenv').config();

if (!process.env.MONGO_URI) {
  console.error('[seed] MONGO_URI is missing. Is .env in server/?');
  process.exit(1);
}

const mongoose = require('mongoose');
const Class = require('../models/Class');

const classes = [
  { name: 'JSS1', level: 'JSS', nextClass: 'JSS2' },
  { name: 'JSS2', level: 'JSS', nextClass: 'JSS3' },
  { name: 'JSS3', level: 'JSS', nextClass: 'SSS1' },
  { name: 'SSS1', level: 'SSS', nextClass: 'SSS2' },
  { name: 'SSS2', level: 'SSS', nextClass: 'SSS3' },
  { name: 'SSS3', level: 'SSS', nextClass: null   },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('[db] MongoDB connected:', mongoose.connection.host);
    console.log('[db] Database:', mongoose.connection.name);

    await Class.deleteMany({});
    const created = await Class.insertMany(
      classes.map(({ name, level }) => ({ name, level }))
    );

    const byName = new Map(created.map(c => [c.name, c._id]));
    for (const c of classes) {
      if (c.nextClass) {
        await Class.updateOne(
          { name: c.name },
          { nextClass: byName.get(c.nextClass) }
        );
      }
    }

    console.log(`[seed] Classes seeded. Total: ${await Class.countDocuments()}`);
  } catch (err) {
    console.error('[seed] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();