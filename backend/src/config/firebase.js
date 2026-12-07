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
