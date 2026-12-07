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
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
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
  const db = getFirestore(firebaseApp)
  const profile = await getDoc(doc(db, 'users', uid))
  return profile.exists() ? profile.data().role ?? null : null
}

export async function saveUserRole(user, role) {
  const db = getFirestore(firebaseApp)
  await setDoc(doc(db, 'users', user.uid), {
    email: user.email,
    displayName: user.displayName ?? '',
    role,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

function getProjectDb() {
  return getFirestore(firebaseApp)
}

function sortByUpdated(items) {
  return items.sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0))
}

export async function createProject(user, analysis) {
  const sourceText = analysis.original_request
  const title = sourceText.split(/\s+/).slice(0, 7).join(' ').replace(/[.,!?]+$/, '')
  const reference = await addDoc(collection(getProjectDb(), 'projects'), {
    clientId: user.uid,
    clientEmail: user.email,
    clientName: user.displayName || user.email,
    freelancerId: null,
    freelancerEmail: '',
    invitedEmail: '',
    title: title.length > 58 ? `${title.slice(0, 55)}…` : title || 'New project',
    sourceText,
    analysis,
    brief: analysis.brief,
    deliverables: analysis.deliverables,
    discoveryAnswers: [],
    technicalRecommendations: [],
    status: 'brief_in_progress',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return reference.id
}

export async function updateProject(projectId, changes) {
  return updateDoc(doc(getProjectDb(), 'projects', projectId), {
    ...changes,
    updatedAt: serverTimestamp(),
  })
}

export async function acceptProject(projectId, user) {
  return updateProject(projectId, {
    freelancerId: user.uid,
    freelancerEmail: user.email,
    invitedEmail: '',
    status: 'in_discussion',
  })
}

export function watchProject(projectId, onValue, onError) {
  return onSnapshot(doc(getProjectDb(), 'projects', projectId), (snapshot) => {
    onValue(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null)
  }, onError)
}

export function watchClientProjects(uid, onValue, onError) {
  const projects = query(collection(getProjectDb(), 'projects'), where('clientId', '==', uid))
  return onSnapshot(projects, (snapshot) => {
    onValue(sortByUpdated(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))))
  }, onError)
}

export function watchFreelancerProjects(uid, onValue, onError) {
  const projects = query(collection(getProjectDb(), 'projects'), where('freelancerId', '==', uid))
  return onSnapshot(projects, (snapshot) => {
    onValue(sortByUpdated(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))))
  }, onError)
}

export function watchInvitedProjects(email, onValue, onError) {
  const projects = query(collection(getProjectDb(), 'projects'), where('invitedEmail', '==', email))
  return onSnapshot(projects, (snapshot) => {
    onValue(sortByUpdated(snapshot.docs
      .map((item) => ({ id: item.id, ...item.data() }))
      .filter((item) => item.status === 'shared' && !item.freelancerId)))
  }, onError)
}

export function watchProjectMessages(projectId, onValue, onError) {
  const messages = query(
    collection(getProjectDb(), 'projects', projectId, 'messages'),
    orderBy('createdAt', 'asc'),
  )
  return onSnapshot(messages, (snapshot) => {
    onValue(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })))
  }, onError)
}

export async function sendProjectMessage(projectId, user, body) {
  return addDoc(collection(getProjectDb(), 'projects', projectId, 'messages'), {
    body: body.trim(),
    senderId: user.uid,
    senderName: user.displayName || user.email,
    createdAt: serverTimestamp(),
  })
}

export async function signOutUser() {
  return signOut(auth)
}
