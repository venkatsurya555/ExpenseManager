import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseProfile,
  type Auth,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export function isFirebaseClientConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      !firebaseConfig.apiKey.includes('your-firebase')
  );
}

let appInstance: FirebaseApp | null = null;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseClientConfigured()) return null;
  if (!appInstance) {
    appInstance =
      getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return getAuth(appInstance);
}

export async function firebaseSignIn(email: string, password: string) {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase Authentication is not configured');
  return signInWithEmailAndPassword(auth, email, password);
}

export async function firebaseRegister(
  name: string,
  email: string,
  password: string
) {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase Authentication is not configured');
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (name.trim()) {
    await updateFirebaseProfile(credential.user, { displayName: name.trim() });
  }
  return credential;
}

export async function firebaseSendPasswordReset(email: string) {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase Authentication is not configured');
  await sendPasswordResetEmail(auth, email);
}

export async function firebaseSignOut() {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export async function getCurrentIdToken(forceRefresh = false): Promise<string | null> {
  const auth = getFirebaseAuth();
  if (!auth?.currentUser) return null;
  return auth.currentUser.getIdToken(forceRefresh);
}
