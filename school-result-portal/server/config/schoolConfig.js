// server/config/schoolConfig.js
require('dotenv').config();

module.exports = {
  schoolName: process.env.SCHOOL_NAME || 'Secondary School',
  schoolShortName: process.env.SCHOOL_SHORT_NAME || 'SS',
  logoUrl: process.env.SCHOOL_LOGO_URL || '/branding/logo.png',
  portalDomain: process.env.PORTAL_DOMAIN || 'http://localhost:5173',
  supportEmail: process.env.SUPPORT_EMAIL || 'support@school.edu.ng',
  academicSession: process.env.ACADEMIC_SESSION || '2025/2026',
  currentTerm: process.env.CURRENT_TERM || 'First Term',
  caWeight: 30,
  examWeight: 70,
};