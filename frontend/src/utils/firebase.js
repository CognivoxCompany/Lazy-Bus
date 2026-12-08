import { initializeApp, getApps } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const firebaseApp =
  firebaseConfig.apiKey && !getApps().length
    ? initializeApp(firebaseConfig)
    : getApps()[0] || null;

export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;

export async function initFirebaseAnalytics() {
  if (!firebaseApp) return null;
  const supported = await isSupported().catch(() => false);
  return supported ? getAnalytics(firebaseApp) : null;
}

function requireAuth() {
  if (!firebaseAuth) throw new Error('Firebase config missing in frontend/.env');
  return firebaseAuth;
}

/** Google popup sign-in -> returns Firebase ID token for the backend. */
export async function googleSignInIdToken() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(requireAuth(), provider);
  return cred.user.getIdToken();
}

let recaptcha = null;
let recaptchaEl = null;
/** Sends SMS OTP via Firebase. containerId = id of a DOM element for invisible reCAPTCHA. */
export async function sendPhoneOtp(phoneE164, containerId) {
  const auth = requireAuth();
  const el = document.getElementById(containerId);
  // Pages mount their own container; rebuild the verifier when it changed or was unmounted.
  if (recaptcha && (recaptchaEl !== el || !document.body.contains(recaptchaEl))) {
    try { recaptcha.clear(); } catch { /* already gone */ }
    recaptcha = null;
  }
  if (!recaptcha) {
    recaptcha = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
    recaptchaEl = el;
  }
  try {
    return await signInWithPhoneNumber(auth, phoneE164, recaptcha);
  } catch (e) {
    recaptcha.clear();
    recaptcha = null;
    throw e;
  }
}

/** Confirms SMS code -> returns Firebase ID token for the backend. */
export async function confirmPhoneOtp(confirmation, code) {
  const cred = await confirmation.confirm(code);
  return cred.user.getIdToken();
}

/** Backend issues its own JWT; Firebase client session is not needed afterwards. */
export async function firebaseSignOut() {
  if (firebaseAuth) await signOut(firebaseAuth).catch(() => {});
}

export function firebaseErrorMessage(e) {
  const map = {
    'auth/invalid-phone-number': 'Mobile number galat hai. +91 ke saath 10 digit number daalein.',
    'auth/invalid-verification-code': 'OTP galat hai.',
    'auth/code-expired': 'OTP expire ho gaya. Dobara bhejein.',
    'auth/too-many-requests': 'Bahut zyada attempts. Thodi der baad try karein.',
    'auth/popup-closed-by-user': 'Google popup band kar diya gaya.',
    'auth/operation-not-allowed': 'Ye login method Firebase Console me enable nahi hai.',
    'auth/unauthorized-domain': 'Ye domain Firebase Authorized Domains me add nahi hai.',
    'auth/billing-not-enabled': 'Phone OTP ke liye Firebase project me billing (Blaze plan) chahiye, ya test phone number use karein.',
  };
  if (e) console.error('[firebase-auth]', e.code, e.message);
  if (e && e.code === 'auth/operation-not-allowed' && /region/i.test(e.message || '')) {
    return 'India (+91) ke liye SMS allowed nahi hai. Firebase Console → Authentication → Settings → SMS region policy me India allow karein.';
  }
  return map[e && e.code] || (e && e.message) || 'Kuch galat ho gaya.';
}
