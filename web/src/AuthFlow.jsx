import { useState } from 'react'
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CheckCircle2, Eye, EyeOff, KeyRound, UsersRound } from 'lucide-react'
import {
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from './firebase'
import { firebaseConfigured } from './firebaseConfig'

export function AuthFlow({ onAuthenticated, onPreview, onBack }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      const user = mode === 'signup'
        ? await registerWithEmail(name.trim(), email.trim(), password)
        : await signInWithEmail(email.trim(), password)
      await onAuthenticated(user)
    } catch (authError) {
      setError(authError.code === 'auth/email-already-in-use'
        ? 'An account already uses this email. Try signing in instead.'
        : authError.code === 'auth/invalid-credential'
          ? 'That email and password combination was not recognized.'
          : authError.code === 'auth/weak-password'
            ? 'Use a password with at least 6 characters.'
            : authError.message || 'Authentication failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const googleLogin = async () => {
    setError('')
    setLoading(true)
    try {
      await onAuthenticated(await signInWithGoogle())
    } catch (authError) {
      setError(authError.message || 'Google sign-in failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async () => {
    if (!email.trim()) {
      setError('Enter your email address first, then request a reset link.')
      return
    }
    setError('')
    try {
      await sendPasswordReset(email.trim())
      setNotice('Password reset email sent. Check your inbox.')
    } catch (authError) {
      setError(authError.message || 'Could not send a reset email.')
    }
  }

  return (
    <main className="account-page">
      <button className="account-back" onClick={onBack}><ArrowLeft size={16} /> Back to BriefReady</button>
      <section className="account-card">
        <div className="account-intro">
          <div className="account-logo"><KeyRound size={20} /></div>
          <p className="section-kicker">YOUR WORK, IN GOOD ORDER</p>
          <h1>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
          <p>Keep project conversations, clear requirements and ready-to-share briefs in one place.</p>
        </div>
        {firebaseConfigured ? (
          <form className="auth-form" onSubmit={submit}>
            {mode === 'signup' && (
              <label>Full name
                <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required placeholder="Your name" />
              </label>
            )}
            <label>Email address
              <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" required placeholder="you@example.com" />
            </label>
            <label>Password
              <span className="password-field">
                <input value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength="6" required placeholder="At least 6 characters" />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            {mode === 'login' && <button className="forgot-link" type="button" onClick={resetPassword}>Forgot password?</button>}
            {error && <p className="form-message error">{error}</p>}
            {notice && <p className="form-message success">{notice}</p>}
            <button className="button primary auth-submit" disabled={loading}>
              {loading ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={16} />
            </button>
            <div className="auth-divider"><span>or</span></div>
            <button type="button" className="button google-button" onClick={googleLogin} disabled={loading}>
              <span className="google-g">G</span> Continue with Google
            </button>
            <p className="auth-switch">
              {mode === 'signup' ? 'Already have an account?' : 'New to BriefReady?'}
              {' '}
              <button type="button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); setNotice('') }}>
                {mode === 'signup' ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          </form>
        ) : (
          <div className="firebase-pending">
            <div className="pending-icon"><KeyRound size={17} /> Firebase setup pending</div>
            <p>Sign-in is wired for Firebase. Add your project values to <code>web/.env</code> when you’re ready. You can still preview the website and choose a workspace role in demo mode.</p>
            <button className="button primary auth-submit" onClick={onPreview}>Preview the workspace <ArrowRight size={16} /></button>
            <button className="setup-details" onClick={() => setNotice('Add VITE_FIREBASE_API_KEY, AUTH_DOMAIN, PROJECT_ID, STORAGE_BUCKET, MESSAGING_SENDER_ID and APP_ID to web/.env, then restart Vite.')}>What values do I need?</button>
            {notice && <p className="form-message success">{notice}</p>}
          </div>
        )}
        <p className="account-privacy">Your client messages stay yours. We don’t save request text to an account.</p>
      </section>
    </main>
  )
}

export function RoleChooser({ onSelect, isDemo, onBack }) {
  const [role, setRole] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const chooseRole = async () => {
    if (!role) return
    setLoading(true)
    setError('')
    try {
      await onSelect(role)
    } catch (saveError) {
      setError(saveError.message || 'Could not save your workspace choice. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="account-page role-page">
      <button className="account-back" onClick={onBack}><ArrowLeft size={16} /> Back</button>
      <section className="role-card">
        <div className="account-logo"><CheckCircle2 size={20} /></div>
        <p className="section-kicker">LET’S SET UP YOUR SPACE</p>
        <h1>How will you use BriefReady?</h1>
        <p className="role-lead">Choose the perspective that best fits your work. You can still use the same brief workflow.</p>
        <div className="role-options">
          <button className={role === 'freelancer' ? 'role-option selected' : 'role-option'} onClick={() => setRole('freelancer')}>
            <span className="role-icon"><BriefcaseBusiness size={19} /></span>
            <span><strong>I’m a freelancer</strong><small>Clarify client requests and agree on scope before work begins.</small></span>
            <span className="role-radio" />
          </button>
          <button className={role === 'client' ? 'role-option selected' : 'role-option'} onClick={() => setRole('client')}>
            <span className="role-icon"><UsersRound size={19} /></span>
            <span><strong>I’m a client</strong><small>Turn your project idea into a clear brief to share with a professional.</small></span>
            <span className="role-radio" />
          </button>
        </div>
        {isDemo && <p className="demo-notice">Demo mode — your role is for this browser session only. Connect Firebase to save it to your account.</p>}
        {error && <p className="form-message error">{error}</p>}
        <button className="button primary auth-submit" onClick={chooseRole} disabled={!role || loading}>
          {loading ? 'Setting up…' : 'Continue'} <ArrowRight size={16} />
        </button>
      </section>
    </main>
  )
}
