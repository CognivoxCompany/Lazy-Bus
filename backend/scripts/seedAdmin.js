/**
 * Secure admin seed script – the ONLY supported way to create/promote an admin.
 *
 * Usage:
 *   npm run seed:admin -- --email admin@yourco.com --first Admin --last User [--phone +9198...]
 * or via env: ADMIN_EMAIL, ADMIN_FIRST_NAME, ADMIN_LAST_NAME, ADMIN_PHONE
 *
 * The admin then signs in through the normal email-OTP (or phone/Google) flow.
 * No password is stored; nothing is exposed over HTTP.
 */
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = (arg('email') || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const firstName = arg('first') || process.env.ADMIN_FIRST_NAME || 'Admin';
  const lastName = arg('last') || process.env.ADMIN_LAST_NAME || '';
  const phone = arg('phone') || process.env.ADMIN_PHONE || undefined;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Provide a valid --email or ADMIN_EMAIL.');
  if (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) throw new Error('Phone must be E.164, e.g. +919876543210.');

  await connectDB(mongoose);
  await User.syncIndexes();

  let user = await User.findOne({ email });
  if (user) {
    user.role = 'admin';
    user.status = 'active';
    user.isEmailVerified = true;
    if (!user.authProviders.includes('email')) user.authProviders.push('email');
    if (phone && !user.phone) { user.phone = phone; user.isPhoneVerified = true; }
    await user.save();
    console.log(`[seed] Existing user promoted to admin: ${email}`);
  } else {
    user = await User.create({
      firstName, lastName, email, phone,
      isEmailVerified: true, isPhoneVerified: Boolean(phone),
      authProviders: ['email'], role: 'admin', status: 'active',
    });
    console.log(`[seed] Admin created: ${email}`);
  }
}

main()
  .catch((e) => { console.error('[seed] Failed:', e.message); process.exitCode = 1; })
  .finally(() => mongoose.connection.close());
