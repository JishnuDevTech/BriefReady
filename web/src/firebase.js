import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { firebaseConfig, firebaseConfigured } from './firebaseConfig'

const firebaseApp = firebaseConfigured
  ? (getApps().length ? getApp() : initializeApp(firebaseConfig))
  : null

export const auth = firebaseApp ? getAuth(firebaseApp) : null
export { onAuthStateChanged }

export async function registerWithEmail(name, email, password) {
  const credential = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(credential.user, { displayName: name })
  return credential.user
}

export async function signInWithEmail(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password)
  return credential.user
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider()
  const credential = await signInWithPopup(auth, provider)
  return credential.user
}

export async function sendPasswordReset(email) {
  return sendPasswordResetEmail(auth, email)
}

export async function getUserRole(uid) {
  const { doc, getDoc, getFirestore } = await import('firebase/firestore')
  const db = getFirestore(firebaseApp)
  const profile = await getDoc(doc(db, 'users', uid))
  return profile.exists() ? profile.data().role ?? null : null
}

export async function saveUserRole(user, role) {
  const { doc, getFirestore, serverTimestamp, setDoc } = await import('firebase/firestore')
  const db = getFirestore(firebaseApp)
  await setDoc(doc(db, 'users', user.uid), {
    email: user.email,
    displayName: user.displayName ?? '',
    role,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

export async function signOutUser() {
  return signOut(auth)
}
