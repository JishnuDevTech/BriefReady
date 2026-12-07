import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, beforeEach, after, test } from 'node:test'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'

const projectId = 'demo-briefready-marketplace'
const projectKey = 'restaurant-site'
const client = { uid: 'client-user', email: 'client@example.test', role: 'client' }
const freelancer = { uid: 'freelancer-user', email: 'freelancer@example.test', role: 'freelancer' }
const competitor = { uid: 'competitor-user', email: 'competitor@example.test', role: 'freelancer' }

let environment

function openProject() {
  return {
    clientId: client.uid,
    clientName: 'Restaurant owner',
    freelancerId: null,
    freelancerEmail: '',
    selectedBidId: '',
    title: 'Restaurant website and table bookings',
    sourceText: 'I own a restaurant and need a website with our menu and table bookings.',
    analysis: {},
    brief: {},
    deliverables: [],
    discoveryAnswers: Array.from({ length: 5 }, (_, index) => ({
      questionId: `question-${index}`,
      question: `Question ${index + 1}`,
      answer: 'Not decided yet.',
    })),
    technicalRecommendations: [],
    budget: { min: 500, max: 1500, currency: 'USD' },
    status: 'open_for_bids',
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

function bidFor(user) {
  return {
    projectId: projectKey,
    projectTitle: 'Restaurant website and table bookings',
    clientId: client.uid,
    clientName: 'Restaurant owner',
    freelancerId: user.uid,
    freelancerEmail: user.email,
    freelancerName: user.uid === freelancer.uid ? 'Freelancer One' : 'Freelancer Two',
    timelineDays: 14,
    quoteAmount: 950,
    currency: 'USD',
    experience: 'I have built restaurant and booking websites for local businesses.',
    proposal: 'I will build a mobile-friendly site with your menu and a clear booking flow.',
    status: 'submitted',
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

function authenticatedDb(user) {
  return environment.authenticatedContext(user.uid, { email: user.email }).firestore()
}

before(async () => {
  environment = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  })
})

beforeEach(async () => {
  await environment.clearFirestore()
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await Promise.all([client, freelancer, competitor].map((user) => setDoc(doc(db, 'users', user.uid), {
      email: user.email,
      displayName: user.uid,
      role: user.role,
    })))
    await setDoc(doc(db, 'projects', projectKey), openProject())
    await setDoc(doc(db, 'projects', 'private-project'), {
      ...openProject(),
      clientId: 'another-client',
      status: 'in_progress',
      freelancerId: 'assigned-freelancer',
    })
  })
})

after(async () => {
  await environment?.cleanup()
})

test('freelancers can browse only open projects and submit private proposals', async () => {
  const clientDb = authenticatedDb(client)
  const freelancerDb = authenticatedDb(freelancer)
  const competitorDb = authenticatedDb(competitor)
  const projectReference = doc(clientDb, 'projects', projectKey)
  const listing = query(collection(freelancerDb, 'projects'), where('status', '==', 'open_for_bids'))

  await assertSucceeds(getDocs(listing))
  await assertFails(getDocs(collection(freelancerDb, 'projects')))
  await assertSucceeds(setDoc(doc(freelancerDb, 'projects', projectKey, 'bids', freelancer.uid), bidFor(freelancer)))
  await assertFails(getDoc(doc(competitorDb, 'projects', projectKey, 'bids', freelancer.uid)))
  await assertSucceeds(getDocs(collection(clientDb, 'projects', projectKey, 'bids')))

  await assertSucceeds(setDoc(doc(competitorDb, 'projects', projectKey, 'bids', competitor.uid), bidFor(competitor)))
  await assertFails(getDocs(collection(freelancerDb, 'projects', projectKey, 'bids')))
  await assertSucceeds(getDoc(projectReference))
})

test('client can select one bid, complete the work and publish its review', async () => {
  const clientDb = authenticatedDb(client)
  const freelancerDb = authenticatedDb(freelancer)
  const projectReference = doc(clientDb, 'projects', projectKey)
  const selectedBidReference = doc(clientDb, 'projects', projectKey, 'bids', freelancer.uid)
  await assertSucceeds(setDoc(doc(freelancerDb, 'projects', projectKey, 'bids', freelancer.uid), bidFor(freelancer)))
  const allBids = await assertSucceeds(getDocs(collection(clientDb, 'projects', projectKey, 'bids')))

  await assertSucceeds(runTransaction(clientDb, async (transaction) => {
    const [projectSnapshot, bidSnapshot] = await Promise.all([
      transaction.get(projectReference),
      transaction.get(selectedBidReference),
    ])
    const bidSnapshots = await Promise.all(allBids.docs.map((item) => transaction.get(item.ref)))
    const project = projectSnapshot.data()
    const bid = bidSnapshot.data()
    transaction.update(projectReference, {
      freelancerId: bid.freelancerId,
      freelancerEmail: bid.freelancerEmail,
      selectedBidId: freelancer.uid,
      status: 'in_progress',
      updatedAt: serverTimestamp(),
    })
    bidSnapshots.forEach((snapshot) => {
      if (snapshot.exists()) transaction.update(snapshot.ref, {
        status: snapshot.id === freelancer.uid ? 'accepted' : 'rejected',
        updatedAt: serverTimestamp(),
      })
    })
    assert.equal(project.status, 'open_for_bids')
  }))

  await assertSucceeds(updateDoc(doc(freelancerDb, 'projects', projectKey), {
    status: 'awaiting_client_review',
    updatedAt: serverTimestamp(),
  }))

  const batch = writeBatch(clientDb)
  batch.set(doc(clientDb, 'projects', projectKey, 'reviews', freelancer.uid), {
    projectId: projectKey,
    projectTitle: 'Restaurant website and table bookings',
    clientId: client.uid,
    clientName: 'Restaurant owner',
    freelancerId: freelancer.uid,
    rating: 5,
    comment: 'Great work and clear communication.',
    createdAt: serverTimestamp(),
  })
  batch.update(projectReference, {
    status: 'completed',
    reviewId: projectKey,
    completedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  await assertSucceeds(batch.commit())

  const reviews = await assertSucceeds(getDocs(query(
    collectionGroup(freelancerDb, 'reviews'),
    where('freelancerId', '==', freelancer.uid),
  )))
  assert.equal(reviews.size, 1)
})
