// server/controllers/contactController.js
const User = require('../models/User');
const { normaliseNgPhone, formatNgDisplay } = require('../utils/phone');

// GET /api/users/me/contact  — current user's contact info
exports.getMyContact = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select(
      'contactPhones notifyEmail notifySms email'
    );
    res.json({
      contactPhones: (user.contactPhones || []).map((p) => ({
        number: p.number,
        display: formatNgDisplay(p.number),
        label: p.label,
        whatsapp: p.whatsapp,
      })),
      notifyEmail: user.notifyEmail,
      notifySms: user.notifySms,
      email: user.email,
    });
  } catch (err) { next(err); }
};

// PUT /api/users/me/contact
// { contactPhones: [{ number, label, whatsapp }], notifyEmail, notifySms }
exports.updateMyContact = async (req, res, next) => {
  try {
    const { contactPhones, notifyEmail, notifySms } = req.body;

    if (!Array.isArray(contactPhones)) {
      res.status(400);
      throw new Error('contactPhones must be an array');
    }
    if (contactPhones.length > 5) {
      res.status(400);
      throw new Error('Maximum 5 phone numbers per account');
    }

    const normalised = [];
    const seen = new Set();
    for (const p of contactPhones) {
      const e164 = normaliseNgPhone(p.number);
      if (!e164) {
        res.status(400);
        throw new Error(`Invalid phone number: ${p.number}`);
      }
      if (seen.has(e164)) continue;
      seen.add(e164);
      normalised.push({
        number: e164,
        label: p.label || 'primary',
        whatsapp: Boolean(p.whatsapp),
      });
    }

    const user = await User.findById(req.user._id);
    user.contactPhones = normalised;
    if (typeof notifyEmail === 'boolean') user.notifyEmail = notifyEmail;
    if (typeof notifySms === 'boolean') user.notifySms = notifySms;
    await user.save();

    res.json({
      message: 'Contact information updated',
      contactPhones: user.contactPhones.map((p) => ({
        number: p.number,
        display: formatNgDisplay(p.number),
        label: p.label,
        whatsapp: p.whatsapp,
      })),
      notifyEmail: user.notifyEmail,
      notifySms: user.notifySms,
    });
  } catch (err) { next(err); }
};

// PUT /api/users/:id/contact  (admin)
exports.setUserContact = async (req, res, next) => {
  try {
    const { contactPhones, notifyEmail, notifySms } = req.body;

    if (!Array.isArray(contactPhones)) {
      res.status(400);
      throw new Error('contactPhones must be an array');
    }
    if (contactPhones.length > 5) {
      res.status(400);
      throw new Error('Maximum 5 phone numbers per account');
    }

    const normalised = [];
    const seen = new Set();
    for (const p of contactPhones) {
      const e164 = normaliseNgPhone(p.number);
      if (!e164) {
        res.status(400);
        throw new Error(`Invalid phone number: ${p.number}`);
      }
      if (seen.has(e164)) continue;
      seen.add(e164);
      normalised.push({
        number: e164,
        label: p.label || 'primary',
        whatsapp: Boolean(p.whatsapp),
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) { res.status(404); throw new Error('User not found'); }

    user.contactPhones = normalised;
    if (typeof notifyEmail === 'boolean') user.notifyEmail = notifyEmail;
    if (typeof notifySms === 'boolean') user.notifySms = notifySms;
    await user.save();

    res.json({
      message: `${user.fullName}'s contact information updated`,
      contactPhones: user.contactPhones.map((p) => ({
        number: p.number,
        display: formatNgDisplay(p.number),
        label: p.label,
        whatsapp: p.whatsapp,
      })),
    });
  } catch (err) { next(err); }
};