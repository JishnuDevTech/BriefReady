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
  collectionGroup,
  collection,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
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

export async function createProject(user, analysis, { discoveryAnswers, budget }) {
  const sourceText = analysis.original_request
  const title = sourceText.split(/\s+/).slice(0, 7).join(' ').replace(/[.,!?]+$/, '')
  const reference = await addDoc(collection(getProjectDb(), 'projects'), {
    clientId: user.uid,
    clientName: user.displayName || 'Client',
    freelancerId: null,
    freelancerEmail: '',
    selectedBidId: '',
    title: title.length > 58 ? `${title.slice(0, 55)}…` : title || 'New project',
    sourceText,
    analysis,
    brief: analysis.brief,
    deliverables: analysis.deliverables,
    discoveryAnswers,
    technicalRecommendations: [],
    budget,
    status: 'open_for_bids',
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

export async function submitProjectBid(project, user, bid) {
  const reference = doc(getProjectDb(), 'projects', project.id, 'bids', user.uid)
  const current = await getDoc(reference)
  await setDoc(reference, {
    projectId: project.id,
    projectTitle: project.title,
    clientId: project.clientId,
    clientName: project.clientName || 'Client',
    freelancerId: user.uid,
    freelancerEmail: user.email || '',
    freelancerName: user.displayName || 'Freelancer',
    timelineDays: Number(bid.timelineDays),
    quoteAmount: Number(bid.quoteAmount),
    currency: project.budget.currency,
    experience: bid.experience.trim(),
    proposal: bid.proposal.trim(),
    status: current.exists() ? current.data().status : 'submitted',
    createdAt: current.exists() ? current.data().createdAt : serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function selectProjectBid(projectId, bidId) {
  const db = getProjectDb()
  const projectReference = doc(db, 'projects', projectId)
  const bidReference = doc(db, 'projects', projectId, 'bids', bidId)
  const allBids = await getDocs(collection(db, 'projects', projectId, 'bids'))
  await runTransaction(db, async (transaction) => {
    const projectSnapshot = await transaction.get(projectReference)
    const bidSnapshot = await transaction.get(bidReference)
    if (!projectSnapshot.exists() || !bidSnapshot.exists()) {
      throw new Error('This proposal is no longer available.')
    }
    const project = projectSnapshot.data()
    const bid = bidSnapshot.data()
    if (project.status !== 'open_for_bids' || bid.projectId !== projectId || bid.clientId !== project.clientId || bid.status !== 'submitted') {
      throw new Error('This project is no longer accepting proposals.')
    }
    const bidSnapshots = await Promise.all(allBids.docs.map((item) => transaction.get(item.ref)))
    transaction.update(projectReference, {
      freelancerId: bid.freelancerId,
      freelancerEmail: bid.freelancerEmail,
      selectedBidId: bidId,
      status: 'in_progress',
      updatedAt: serverTimestamp(),
    })
    bidSnapshots.forEach((snapshot) => {
      if (!snapshot.exists()) return
      transaction.update(snapshot.ref, {
        status: snapshot.id === bidId ? 'accepted' : 'rejected',
        updatedAt: serverTimestamp(),
      })
    })
  })
}

export async function requestProjectReview(projectId) {
  return updateProject(projectId, { status: 'awaiting_client_review' })
}

export async function completeProjectWithReview(project, user, rating, comment) {
  const db = getProjectDb()
  const batch = writeBatch(db)
  const reviewReference = doc(db, 'projects', project.id, 'reviews', project.freelancerId)
  batch.set(reviewReference, {
    projectId: project.id,
    projectTitle: project.title,
    clientId: user.uid,
    clientName: user.displayName || 'Client',
    freelancerId: project.freelancerId,
    rating: Number(rating),
    comment: comment.trim(),
    createdAt: serverTimestamp(),
  })
  batch.update(doc(db, 'projects', project.id), {
    status: 'completed',
    reviewId: project.id,
    completedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  await batch.commit()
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

export function watchOpenProjects(onValue, onError) {
  const projects = query(collection(getProjectDb(), 'projects'), where('status', '==', 'open_for_bids'))
  return onSnapshot(projects, (snapshot) => {
    onValue(sortByUpdated(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))))
  }, onError)
}

export function watchClientProjectBids(projectId, onValue, onError) {
  const bids = collection(getProjectDb(), 'projects', projectId, 'bids')
  return onSnapshot(bids, (snapshot) => {
    onValue(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })))
  }, onError)
}

export function watchClientBids(clientId, onValue, onError) {
  const bids = query(collectionGroup(getProjectDb(), 'bids'), where('clientId', '==', clientId))
  return onSnapshot(bids, (snapshot) => {
    onValue(sortByUpdated(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))))
  }, onError)
}

export function watchFreelancerBids(freelancerId, onValue, onError) {
  const bids = query(collectionGroup(getProjectDb(), 'bids'), where('freelancerId', '==', freelancerId))
  return onSnapshot(bids, (snapshot) => {
    onValue(sortByUpdated(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))))
  }, onError)
}

export function watchFreelancerReviews(freelancerId, onValue, onError) {
  const reviews = query(collectionGroup(getProjectDb(), 'reviews'), where('freelancerId', '==', freelancerId))
  return onSnapshot(reviews, (snapshot) => {
    onValue(sortByUpdated(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))))
  }, onError)
}

export function watchFreelancerBid(projectId, freelancerId, onValue, onError) {
  return onSnapshot(doc(getProjectDb(), 'projects', projectId, 'bids', freelancerId), (snapshot) => {
    onValue(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null)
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
