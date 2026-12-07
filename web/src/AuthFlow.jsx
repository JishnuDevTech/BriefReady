import { useState } from 'react'
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CheckCircle2, Eye, EyeOff, KeyRound, UsersRound } from 'lucide-react'
import {
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from './firebase'
import { firebaseConfigured } from './firebaseConfig'

export function AuthFlow({ onAuthenticated, onBack }) {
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
    <main className="relative isolate min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950 to-indigo-950 px-4 py-8 text-slate-900 sm:px-6 lg:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-32 -z-10 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-32 -z-10 h-[34rem] w-[34rem] rounded-full bg-indigo-400/20 blur-3xl" />
      <button className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white sm:left-8 sm:top-8" onClick={onBack}>
        <ArrowLeft size={16} /> Back to BriefReady
      </button>
      <div className="relative mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-6xl items-center gap-10 pt-12 lg:grid-cols-[1fr_0.88fr] lg:gap-16 lg:pt-0">
        <section className="hidden max-w-xl text-white lg:block">
          <div className="mb-8 inline-flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-300 to-cyan-500 text-slate-950 shadow-lg shadow-teal-950/30"><KeyRound size={22} /></span>
            <span className="text-xl font-semibold tracking-tight">BriefReady</span>
          </div>
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.24em] text-teal-200">YOUR WORK, IN GOOD ORDER</p>
          <h1 className="max-w-lg text-5xl font-semibold leading-[1.08] tracking-tight xl:text-6xl">
            Better projects begin with <span className="bg-gradient-to-r from-teal-200 to-cyan-300 bg-clip-text text-transparent">clearer conversations.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">
            Keep the original idea, clear requirements and project conversations together—so everyone knows what comes next.
          </p>
          <div className="mt-10 flex flex-wrap gap-3 text-sm text-slate-200">
            <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2">Client and freelancer spaces</span>
            <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2">A shared project brief</span>
          </div>
        </section>
        <section className="mx-auto w-full max-w-md rounded-3xl border border-white/60 bg-white p-7 shadow-2xl shadow-slate-950/30 sm:p-9">
          <div className="mb-7 text-center lg:text-left">
            <div className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-100 to-indigo-100 text-emerald-900 lg:mx-0">
              <KeyRound size={21} />
            </div>
            <p className="section-kicker">YOUR WORK, IN GOOD ORDER</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">Keep project conversations, clear requirements and ready-to-share briefs in one place.</p>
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
              {error && <p className="form-message error" role="alert">{error}</p>}
              {notice && <p className="form-message success" role="status">{notice}</p>}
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
            <div className="firebase-pending rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="pending-icon"><KeyRound size={17} /> Firebase setup pending</div>
              <p>Add the Firebase web app values to <code>web/.env</code> and restart the web server. Sign-in and project workspaces require an authenticated Firebase account.</p>
            </div>
          )}
          <p className="account-privacy">{mode === 'signup' ? 'By creating an account, you can save and return to your project briefs.' : 'Your client messages stay yours. We don’t save request text to an account.'}</p>
        </section>
        <section className="text-center text-xs text-white/65 lg:hidden">
          <p className="font-semibold text-white">BriefReady</p>
          <p className="mt-1">Clearer projects start here.</p>
        </section>
      </div>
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
