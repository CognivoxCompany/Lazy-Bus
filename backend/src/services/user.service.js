const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { ROLES, USER_STATUS } = require('../utils/constants');

function assertActive(user) {
  if (user.status === USER_STATUS.BLOCKED) {
    throw ApiError.forbidden('Your account has been blocked. Please contact support.');
  }
}

function splitName(displayName) {
  if (!displayName) return { firstName: '', lastName: '' };
  const parts = String(displayName).trim().split(/\s+/);
  return { firstName: parts.shift().slice(0, 60), lastName: parts.join(' ').slice(0, 60) };
}

/**
 * Public sign-up path. Role is hard-coded to customer – it is never read from client input.
 */
async function createCustomer(fields) {
  const allowed = {
    firstName: fields.firstName || '',
    lastName: fields.lastName || '',
    email: fields.email,
    phone: fields.phone,
    firebaseUid: fields.firebaseUid,
    isEmailVerified: Boolean(fields.email),
    isPhoneVerified: Boolean(fields.phone),
    authProviders: fields.authProviders || [],
    profileImage: fields.profileImage || '',
    role: ROLES.CUSTOMER,
    status: USER_STATUS.ACTIVE,
    lastLogin: new Date(),
  };
  Object.keys(allowed).forEach((k) => allowed[k] === undefined && delete allowed[k]);
  try {
    return await User.create(allowed);
  } catch (e) {
    if (e.code === 11000) {
      throw ApiError.conflict('An account with these credentials already exists. Please sign in with your original method.');
    }
    throw e;
  }
}

/** Saves a user; maps duplicate-key races to 409 instead of 500. */
async function saveUser(user) {
  try {
    return await user.save();
  } catch (e) {
    if (e.code === 11000) throw ApiError.conflict('This email or phone is already linked to another account.');
    throw e;
  }
}

function addProvider(user, provider) {
  if (!user.authProviders.includes(provider)) user.authProviders.push(provider);
}

module.exports = { assertActive, splitName, createCustomer, saveUser, addProvider };
