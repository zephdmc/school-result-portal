// server/config/dnsFallback.js
// Workaround for Node.js v24.13+ Windows SRV regression (querySrv ECONNREFUSED)
const dns = require('dns');

dns.setServers(['1.1.1.1', '8.8.8.8']);

console.log('[dns] Using public DNS servers:', dns.getServers());