const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';

function requireJwtSecret() {
  const secret = process.env.JWT_SECRET;
  // No hardcoded fallback: the server refuses to start without a strong secret.
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET is missing or too short (min 32 chars). Set it in backend/.env.');
  }
  return secret;
}

const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  isProduction: nodeEnv === 'production',
  mongoUri: process.env.MONGO_URI || '',
  siteUrl: (process.env.SITE_URL || 'https://www.lazybus.in').replace(/\/+$/, ''), // customer website
  playStoreUrl: process.env.PLAY_STORE_URL || 'https://play.google.com/store/apps/details?id=com.cognivox.lazybus', // referral share links
  jwt: {
    secret: requireJwtSecret(),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    issuer: process.env.JWT_ISSUER || 'lazybus-api',
    audience: process.env.JWT_AUDIENCE || 'lazybus-clients',
  },
  otp: {
    // Separate pepper is optional; falls back to the (required) JWT secret.
    pepper: process.env.OTP_PEPPER || process.env.JWT_SECRET,
    ttlSeconds: 5 * 60,
    resendCooldownSeconds: 60,
    maxAttempts: 5,
  },
  // Google Play review account: this one email signs in with a fixed OTP and
  // no email is sent. Both must be set (OTP = 6 digits) or the feature is off.
  reviewLogin: (() => {
    const email = (process.env.REVIEW_LOGIN_EMAIL || '').trim().toLowerCase();
    const otp = (process.env.REVIEW_LOGIN_OTP || '').trim();
    return email && /^\d{6}$/.test(otp) ? { email, otp } : null;
  })(),
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  // Allows Firebase custom-token sign-ins (minted only with the service account) – never in production.
  allowFirebaseCustomTokens: nodeEnv !== 'production' && process.env.ALLOW_FIREBASE_CUSTOM_TOKENS === 'true',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  // Online payments. Use test keys (rzp_test_...) until the account is live.
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    // Secret typed in Razorpay Dashboard → Webhooks. Without it the webhook endpoint answers 503.
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== 'false',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || process.env.SMTP_USER || '',
  },
};

module.exports = env;
