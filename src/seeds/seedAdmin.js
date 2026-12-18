const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');
const { env } = require('../config/env');
const { User } = require('../models');
const { ROLES } = require('../constants/roles');

/**
 * Seeds or updates the strictly single designated MG REALTY administrator.
 * Reads credentials from environment variables or CLI arguments; never hardcodes passwords.
 *
 * Usage:
 *   $env:ADMIN_SEED_PASSWORD="..."; npm --prefix server run seed:admin
 *   or: node src/seeds/seedAdmin.js <email> <password>
 */
async function seedSingleAdmin({ email, password }) {
  if (!email || !password) {
    throw new Error(
      'Admin email and password are required (set SINGLE_ADMIN_EMAIL & ADMIN_SEED_PASSWORD or pass CLI args).'
    );
  }

  const normalizedEmail = email.toLowerCase().trim();
  const passwordHash = await bcrypt.hash(password, 12);

  await connectDB();

  // Ensure strictly ONE admin exists in the database: demote any other admin accounts
  await User.updateMany(
    {
      email: { $ne: normalizedEmail },
      role: { $in: [ROLES.ADMIN, ROLES.SUPER_ADMIN] },
    },
    { $set: { role: ROLES.CUSTOMER } }
  );

  const adminUser = await User.findOneAndUpdate(
    { email: normalizedEmail },
    {
      $set: {
        fullName: 'MG REALTY Administrator',
        email: normalizedEmail,
        phone: '+91 98000 00000',
        passwordHash,
        role: ROLES.SUPER_ADMIN,
        status: 'active',
        isArchived: false,
        failedLoginAttempts: 0,
        lockUntil: null,
        privacyConsentAcceptedAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  console.log(`Single administrator configured for: ${adminUser.email} (role: ${adminUser.role})`);
  await disconnectDB();
}

if (require.main === module) {
  const cliEmail = process.argv[2] || env.SINGLE_ADMIN_EMAIL;
  const cliPassword = process.argv[3] || process.env.ADMIN_SEED_PASSWORD;
  seedSingleAdmin({ email: cliEmail, password: cliPassword }).catch((err) => {
    console.error('Admin seed failed:', err.message);
    process.exit(1);
  });
}

module.exports = { seedSingleAdmin };
