import { Component, lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import Landing from './Landing'
import { firebaseConfigured } from './firebaseConfig'
import './App.css'

const AuthFlow = lazy(() => import('./AuthFlow').then((module) => ({ default: module.AuthFlow })))
const RoleChooser = lazy(() => import('./AuthFlow').then((module) => ({ default: module.RoleChooser })))
const RoleWorkspace = lazy(() => import('./RoleWorkspace'))

function roleHome(role) {
  return role === 'freelancer' ? '/freelancer/dashboard' : '/client/dashboard'
}

function LoadingPage({ message }) {
  return <main className="account-loading"><span className="spinner dark" /> {message}</main>
}

class RouteErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('Could not render this page.', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-emerald-950 to-indigo-950 px-5 text-white">
          <section className="max-w-md rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl backdrop-blur">
            <h1 className="text-2xl font-semibold">This page didn’t load</h1>
            <p className="mt-3 text-sm leading-6 text-white/75">A temporary loading problem stopped BriefReady from opening. Reload the page to try again.</p>
            <button className="mt-6 rounded-xl bg-teal-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-teal-200" onClick={() => window.location.reload()}>
              Reload page
            </button>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}

function RequireRole({ requiredRole, user, role, ready, onSignOut }) {
  if (!ready) return <LoadingPage message="Checking your workspace…" />
  if (!user) return <Navigate to="/login" replace />
  if (!role) return <Navigate to="/onboarding/role" replace />
  if (role !== requiredRole) return <Navigate to={roleHome(role)} replace />
  return <Suspense fallback={<LoadingPage message="Opening your workspace…" />}><RoleWorkspace role={role} user={user} onSignOut={onSignOut} /></Suspense>
}

function AppRoutes({ user, role, authReady, onAuthenticated, onChooseRole, onSignOut }) {
  const navigate = useNavigate()
  const start = () => navigate(user && role ? roleHome(role) : user ? '/onboarding/role' : '/login')

  return (
    <Routes>
      <Route path="/" element={<Landing onStart={start} />} />
      <Route path="/login" element={user ? <Navigate to={role ? roleHome(role) : '/onboarding/role'} replace /> : <RouteErrorBoundary><Suspense fallback={<LoadingPage message="Opening sign-in…" />}><AuthFlow onAuthenticated={onAuthenticated} onBack={() => navigate('/')} /></Suspense></RouteErrorBoundary>} />
      <Route path="/onboarding/role" element={!authReady ? <LoadingPage message="Checking your account…" /> : user && !role ? <RouteErrorBoundary><Suspense fallback={<LoadingPage message="Preparing your workspace…" />}><RoleChooser isDemo={false} onSelect={onChooseRole} onBack={onSignOut} /></Suspense></RouteErrorBoundary> : user ? <Navigate to={roleHome(role)} replace /> : <Navigate to="/login" replace />} />
      <Route path="/client/*" element={<RequireRole requiredRole="client" user={user} role={role} ready={authReady} onSignOut={onSignOut} />} />
      <Route path="/freelancer/*" element={<RequireRole requiredRole="freelancer" user={user} role={role} ready={authReady} onSignOut={onSignOut} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [role, setRole] = useState('')
  const [authReady, setAuthReady] = useState(!firebaseConfigured)

  useEffect(() => {
    if (!firebaseConfigured) return undefined
    let unsubscribe
    let cancelled = false
    import('./firebase').then(({ auth, getUserRole, onAuthStateChanged }) => {
      if (cancelled) return
      unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        setUser(currentUser)
        if (!currentUser) {
          setRole('')
          setAuthReady(true)
          return
        }
        try {
          const currentRole = await getUserRole(currentUser.uid)
          setRole(currentRole === 'client' || currentRole === 'freelancer' ? currentRole : '')
        } catch {
          setRole('')
        } finally {
          setAuthReady(true)
        }
      })
    }).catch(() => setAuthReady(true))
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [])

  const onAuthenticated = async (authenticatedUser) => {
    setUser(authenticatedUser)
    try {
      const { getUserRole } = await import('./firebase')
      const currentRole = await getUserRole(authenticatedUser.uid)
      const validRole = currentRole === 'client' || currentRole === 'freelancer' ? currentRole : ''
      setRole(validRole)
      navigate(validRole ? roleHome(validRole) : '/onboarding/role', { replace: true })
    } catch {
      setRole('')
      navigate('/onboarding/role', { replace: true })
    }
  }

  const onChooseRole = async (selectedRole) => {
    if (!user || !['client', 'freelancer'].includes(selectedRole)) {
      throw new Error('Sign in before choosing a workspace.')
    }
    const { saveUserRole } = await import('./firebase')
    await saveUserRole(user, selectedRole)
    setRole(selectedRole)
    navigate(roleHome(selectedRole), { replace: true })
  }

  const onSignOut = async () => {
    if (user) {
      const { signOutUser } = await import('./firebase')
      await signOutUser()
    }
    setUser(null)
    setRole('')
    navigate('/', { replace: true })
  }

  return <AppRoutes user={user} role={role} authReady={authReady} onAuthenticated={onAuthenticated} onChooseRole={onChooseRole} onSignOut={onSignOut} />
}
