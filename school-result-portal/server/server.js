// // server/server.js
// require('./utils/dnsFix');
// require('dotenv').config();

// const express = require('express');
// const cors = require('cors');

// const connectDB = require('./config/db');
// const schoolConfig = require('./config/schoolConfig');
// const errorHandler = require('./middleware/errorHandler');
// const dns = require('node:dns/promises');

// dns.setServers(['1.1.1.1', '8.8.8.8']);

// const app = express();
// connectDB();

// // ── Global middleware ──
// app.use(
//   cors({
//     origin: schoolConfig.portalDomain,
//     credentials: true,
//   })
// );
// app.use(express.json());

// // ── Health check ──
// app.get('/api/health', (req, res) => {
//   res.json({
//     status: 'ok',
//     school: schoolConfig.schoolShortName,
//     session: schoolConfig.academicSession,
//     term: schoolConfig.currentTerm,
//     timestamp: new Date().toISOString(),
//   });
// });

// // ── Public config (frontend consumes this for branding) ──
// app.get('/api/config', (req, res) => {
//   res.json({
//     schoolName: schoolConfig.schoolName,
//     shortName: schoolConfig.schoolShortName,
//     logoUrl: schoolConfig.logoUrl,
//     session: schoolConfig.academicSession,
//     term: schoolConfig.currentTerm,
//     supportEmail: schoolConfig.supportEmail,
//   });
// });

// // ── 404 fallback ──
// app.use((req, res, next) => {
//   const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
//   err.status = 404;
//   next(err);
// });

// // ── Error handler (must be last) ──
// app.use(errorHandler);

// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => {
//   console.log(
//     `[server] ${schoolConfig.schoolShortName} Portal API running on port ${PORT}`
//   );
//   console.log(`[server] CORS allowed origin: ${schoolConfig.portalDomain}`);
// });

// server/server.js
require('dotenv').config();

const express = require('express');
const cors = require('cors');

const connectDB = require('./config/db');
const schoolConfig = require('./config/schoolConfig');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
// server/server.js — add near the feature routes section
const userRoutes = require('./routes/userRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const classRoutes = require('./routes/classRoutes');
const assignmentRoutes = require('./routes/assignmentRoutes');
const resultRoutes = require('./routes/resultRoutes');
const promotionRoutes = require('./routes/promotionRoutes');
const { generalLimiter } = require('./middleware/rateLimiter');
const app = express();
connectDB();

// ── Global middleware ──
app.use(
  cors({
    origin: schoolConfig.portalDomain,
    credentials: true,
  })
);
app.use(express.json());
app.use('/api', generalLimiter);

// ── Health & config ──
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    school: schoolConfig.schoolShortName,
    session: schoolConfig.academicSession,
    term: schoolConfig.currentTerm,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/config', (req, res) => {
  res.json({
    schoolName: schoolConfig.schoolName,
    shortName: schoolConfig.schoolShortName,
    logoUrl: schoolConfig.logoUrl,
    session: schoolConfig.academicSession,
    term: schoolConfig.currentTerm,
    supportEmail: schoolConfig.supportEmail,
  });
});

// ── Feature routes ──
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/promotions', promotionRoutes);
// ── 404 fallback ──
app.use((req, res, next) => {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.status = 404;
  next(err);
});

// ── Error handler (must be last) ──
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(
    `[server] ${schoolConfig.schoolShortName} Portal API running on port ${PORT}`
  );
  console.log(`[server] CORS allowed origin: ${schoolConfig.portalDomain}`);
});