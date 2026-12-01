// client/src/config/appConfig.js
export const appConfig = {
    schoolName: import.meta.env.VITE_SCHOOL_NAME || 'Secondary School',
    shortName: import.meta.env.VITE_SCHOOL_SHORT_NAME || 'SS',
    logoUrl: import.meta.env.VITE_LOGO_URL || '/branding/logo.png',
    portalDomain: import.meta.env.VITE_PORTAL_DOMAIN || window.location.origin,
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  };