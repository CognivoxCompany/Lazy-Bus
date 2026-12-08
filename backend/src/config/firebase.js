const fs = require('fs');
const path = require('path');

/**
 * Firebase Admin SDK setup helper (FCM push notifications & token verification).
 * Private service account JSON is stored strictly in gitignored backend/firebase-service-account.json.
 */
function getFirebaseProjectId() {
  return process.env.FIREBASE_PROJECT_ID || 'lazy-bus-b02e7';
}

function loadServiceAccount() {
  // On hosts without the JSON file (Hostinger), pass the key in env:
  // FIREBASE_SERVICE_ACCOUNT_BASE64 (base64 of the JSON) or FIREBASE_SERVICE_ACCOUNT_JSON (raw JSON).
  if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
    return JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('utf8'));
  }
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }
  const rel = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';
  const fullPath = path.resolve(__dirname, '../..', rel);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Firebase service account file not found at: ${fullPath}`);
  }
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function initFirebaseAdmin(adminSdk) {
  if (!adminSdk.apps.length) {
    const serviceAccount = loadServiceAccount();
    adminSdk.initializeApp({
      credential: adminSdk.credential.cert(serviceAccount),
      projectId: getFirebaseProjectId(),
    });
  }
  return adminSdk;
}

module.exports = {
  getFirebaseProjectId,
  loadServiceAccount,
  initFirebaseAdmin,
};
