// server/utils/phone.js

// Normalise Nigerian phone numbers to E.164 (+234XXXXXXXXXX).
// Accepts: 08012345678, 8012345678, +2348012345678, 2348012345678
exports.normaliseNgPhone = (raw) => {
    if (!raw) return null;
    const s = String(raw).replace(/[\s\-().]/g, '');
    let n;
  
    if (/^0\d{10}$/.test(s)) n = s.slice(1);                    // 08012345678
    else if (/^[789]\d{9}$/.test(s)) n = s;                     // 8012345678
    else if (/^234\d{10}$/.test(s)) n = s.slice(3);             // 2348012345678
    else if (/^\+234\d{10}$/.test(s)) n = s.slice(4);           // +2348012345678
    else if (/^\+\d{7,15}$/.test(s)) return s;                  // non-NG E.164
    else return null;
  
    if (!/^[789]\d{9}$/.test(n)) return null;
    return `+234${n}`;
  };
  
  exports.formatNgDisplay = (e164) => {
    if (!e164 || !e164.startsWith('+234')) return e164 || '';
    return `0${e164.slice(4)}`;
  };