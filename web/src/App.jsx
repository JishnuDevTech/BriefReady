import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  HelpCircle,
  Layers3,
  LogOut,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react'
import Landing from './Landing'
import { firebaseConfigured } from './firebaseConfig'
import './App.css'

const AuthFlow = lazy(() => import('./AuthFlow').then((module) => ({ default: module.AuthFlow })))
const RoleChooser = lazy(() => import('./AuthFlow').then((module) => ({ default: module.RoleChooser })))

const SAMPLE_REQUEST = `Hi, I need a modern website for my business. Make it simple and include all important features. I need a booking form, customer login and a small admin dashboard. Please have it ready in 3 weeks.`

function getApiUrl() {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL.replace(/\/+$/, '')
  if (import.meta.env.DEV) return ''
  const { hostname, protocol } = window.location
  if (hostname.endsWith('.app.github.dev')) {
    return `${protocol}//${hostname.replace(/-\d+(?=\.app\.github\.dev$)/, '-8000')}`
  }
  return ''
}

const API_URL = getApiUrl()

function copyText(text) {
  return navigator.clipboard?.writeText(text)
}

function Logo({ onClick }) {
  return (
    <button className="brand" onClick={onClick} aria-label="BriefReady home">
      <span className="brand-mark"><Layers3 size={19} /></span>
      <span>BriefReady</span>
    </button>
  )
}

function AppShell({ view, setView, onNew, role, user, onSignOut, children }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo onClick={onNew} />
        <button className="new-brief" onClick={onNew}><Plus size={17} /> Create New Brief</button>
        <div className="nav-label">WORKSPACE</div>
        <button className={view === 'input' ? 'side-link active' : 'side-link'} onClick={() => setView('input')}>
          <FileText size={17} /> Request
        </button>
        <button className={view === 'analysis' ? 'side-link active' : 'side-link'} onClick={() => setView('analysis')}>
          <Sparkles size={17} /> Analysis
        </button>
        <div className="sidebar-foot">
          <span className="privacy-dot" /> Private by design
        </div>
        <div className="sidebar-account">
          <span className="account-avatar">{(user?.displayName || user?.email || role || 'B').slice(0, 1).toUpperCase()}</span>
          <span className="account-summary"><strong>{user?.displayName || (role === 'client' ? 'Project client' : 'Independent freelancer')}</strong><small>{role === 'client' ? 'Client workspace' : 'Freelancer workspace'}</small></span>
          <button className="signout-button" onClick={onSignOut} aria-label="Sign out"><LogOut size={15} /></button>
        </div>
      </aside>
      <div className="main-area">{children}</div>
    </div>
  )
}

function RequestInput({ text, setText, analyse, loading, error, role }) {
  return (
    <main className="workspace">
      <header className="workspace-header">
        <div><p className="breadcrumb">{role === 'client' ? 'SHARE YOUR PROJECT IDEA' : 'CLIENT REQUESTS'}</p><h1>{role === 'client' ? 'Make your idea easier to scope' : 'Create a project brief'}</h1></div>
      </header>
      <section className="request-card">
        <div className="card-heading">
          <div>
            <p className="step-label">STEP 1 OF 4</p>
            <h2>{role === 'client' ? 'Describe the project you have in mind' : 'Paste the client request'}</h2>
          </div>
          <button className="text-button" onClick={() => setText(SAMPLE_REQUEST)}>Load example</button>
        </div>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={50000}
          placeholder={role === 'client'
            ? 'Describe what you are hoping to build. Include any rough thoughts, references, goals or constraints you already have.'
            : 'Paste your client’s project request here. It can be an email, WhatsApp message or any rough project description.'}
        />
        <p className="request-privacy"><ShieldCheck size={14} /> BriefReady doesn’t save request text. If Gemini is enabled, the request is sent to Google for analysis.</p>
        <div className="input-footer">
          <button className="text-button danger" onClick={() => setText('')} disabled={!text}>
            <Trash2 size={15} /> Clear
          </button>
          <div className="input-actions">
            <span>{text.length.toLocaleString()} / 50,000</span>
            <button className="button primary" onClick={analyse} disabled={loading || text.trim().length < 10}>
              {loading ? <><span className="spinner" /> Analysing...</> : <>Analyse Request <ArrowRight size={17} /></>}
            </button>
          </div>
        </div>
        {error && <div className="error-banner">{error}</div>}
      </section>
    </main>
  )
}

function AnalysisWorkspace({ result, setResult, text, setView, onReanalyse, loading }) {
  const [briefTab, setBriefTab] = useState('analysis')
  const [copied, setCopied] = useState('')

  const briefText = useMemo(() => {
    if (!result) return ''
    const b = result.brief
    const lineList = (items) => items.map((item) => `- ${item}`).join('\n') || '- To be confirmed'
    return `PROJECT BRIEF\n\nPROJECT OVERVIEW\n${b.project_overview}\n\nOBJECTIVES\n${lineList(b.objectives)}\n\nCONFIRMED SCOPE\n${lineList(b.confirmed_scope)}\n\nFEATURES & DELIVERABLES\n${lineList(b.features_deliverables)}\n\nDESIGN REQUIREMENTS\n${lineList(b.design_requirements)}\n\nTECHNICAL CONSTRAINTS\n${lineList(b.technical_constraints)}\n\nTIMELINE & DEADLINES\n${b.timeline_deadlines}\n\nRESPONSIBILITIES\n${lineList(b.responsibilities)}\n\nUNRESOLVED DECISIONS\n${lineList(b.unresolved_decisions)}\n\nCLIENT CLARIFICATION REQUIREMENTS\n${lineList(b.client_clarification_requirements)}\n\nDEFINITION OF DONE\n${lineList(b.definition_of_done)}`
  }, [result])

  const updateBriefField = (field, value) => {
    setResult((current) => ({ ...current, brief: { ...current.brief, [field]: value } }))
  }

  const updateBriefList = (field, value) => {
    updateBriefField(field, value.split('\n').map((item) => item.replace(/^[-*]\s*/, '').trim()).filter(Boolean))
  }

  const copy = async (value, label) => {
    await copyText(value)
    setCopied(label)
    window.setTimeout(() => setCopied(''), 1500)
  }

  if (!result) return null

  return (
    <main className="analysis-page">
      <header className="analysis-header">
        <div>
          <p className="breadcrumb">ANALYSIS WORKSPACE</p>
          <h1>Project requirements</h1>
        </div>
        <div className="header-actions">
          <button className="button secondary" onClick={onReanalyse} disabled={loading}>
            <RotateCcw size={16} /> Re-analyse
          </button>
          <button className="button primary" onClick={() => copy(briefText, 'brief')}>
            {copied === 'brief' ? <Check size={16} /> : <Copy size={16} />}
            {copied === 'brief' ? 'Copied' : 'Copy Brief'}
          </button>
        </div>
      </header>

      <div className="tabs">
        <button className={briefTab === 'analysis' ? 'active' : ''} onClick={() => setBriefTab('analysis')}>Analysis</button>
        <button className={briefTab === 'deliverables' ? 'active' : ''} onClick={() => setBriefTab('deliverables')}>Deliverables <span>{result.deliverables.length}</span></button>
        <button className={briefTab === 'questions' ? 'active' : ''} onClick={() => setBriefTab('questions')}>Questions <span>{result.questions.length}</span></button>
        <button className={briefTab === 'brief' ? 'active' : ''} onClick={() => setBriefTab('brief')}>Final Brief</button>
      </div>

      {briefTab === 'analysis' && (
        <div className="analysis-grid">
          <section className="source-card">
            <div className="source-heading"><span>ORIGINAL REQUEST</span><button onClick={() => setView('input')}>Edit source</button></div>
            <p>{text}</p>
          </section>
          <section className="results-column">
            <div className="result-section confirmed">
              <div className="result-heading"><div><CheckCircle2 size={18} /><h2>Confirmed</h2></div><span>{result.confirmed.length}</span></div>
              {result.confirmed.length ? result.confirmed.map((item, index) => (
                <article className="result-item" key={index}>
                  <h3>{item.title}</h3><p>{item.explanation}</p>
                  <blockquote>“{item.quote}”</blockquote>
                </article>
              )) : <p className="empty">No requirements could be confirmed with exact source evidence.</p>}
            </div>
            <div className="result-section unclear">
              <div className="result-heading"><div><HelpCircle size={18} /><h2>Unclear</h2></div><span>{result.unclear.length}</span></div>
              {result.unclear.map((item, index) => (
                <article className="result-item" key={index}>
                  <div className="term">“{item.original_wording}”</div><p><strong>Why unclear:</strong> {item.why_unclear}</p>
                  <p><strong>Needs clarification:</strong> {item.needs_clarification}</p>
                </article>
              ))}
              {!result.unclear.length && <p className="empty">No ambiguous terms were identified.</p>}
            </div>
            <div className="result-section missing">
              <div className="result-heading"><div><XCircle size={18} /><h2>Missing</h2></div><span>{result.missing.length}</span></div>
              {result.missing.map((item, index) => (
                <article className="result-item" key={index}>
                  <div className="missing-title"><h3>{item.title}</h3><span className={`priority ${item.priority}`}>{item.priority}</span></div>
                  <p>{item.explanation}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {briefTab === 'deliverables' && (
        <section className="list-page">
          <div className="page-heading"><div><p className="step-label">DELIVERABLES</p><h2>Checklist</h2></div></div>
          {result.deliverables.map((item, index) => (
            <div className="editable-row" key={item.id}>
              <button
                className={item.completed ? 'check-box checked' : 'check-box'}
                onClick={() => setResult((current) => ({
                  ...current,
                  deliverables: current.deliverables.map((entry, i) => i === index ? { ...entry, completed: !entry.completed } : entry),
                }))}
              >{item.completed && <Check size={15} />}</button>
              <input value={item.text} onChange={(event) => setResult((current) => ({
                ...current,
                deliverables: current.deliverables.map((entry, i) => i === index ? { ...entry, text: event.target.value } : entry),
              }))} />
              <span className={`status-chip ${item.status}`}>{item.status}</span>
            </div>
          ))}
        </section>
      )}

      {briefTab === 'questions' && (
        <section className="list-page">
          <div className="page-heading">
            <div><p className="step-label">CLARIFICATION</p><h2>Client questions</h2></div>
            <button className="button secondary" onClick={() => copy(result.questions.map((q) => q.text).join('\n'), 'questions')}>
              {copied === 'questions' ? <Check size={15} /> : <Copy size={15} />} Copy All
            </button>
          </div>
          {result.questions.map((item, index) => (
            <div className="question-row" key={item.id}>
              <span className="question-number">{index + 1}</span>
              <input value={item.text} onChange={(event) => setResult((current) => ({
                ...current,
                questions: current.questions.map((entry, i) => i === index ? { ...entry, text: event.target.value } : entry),
              }))} />
              <span className={`priority ${item.priority}`}>{item.priority}</span>
              <button className="icon-button" onClick={() => copy(item.text, item.id)} aria-label="Copy question">
                {copied === item.id ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
          ))}
        </section>
      )}

      {briefTab === 'brief' && (
        <section className="brief-editor">
          <div className="page-heading">
            <div><p className="step-label">FINAL DOCUMENT</p><h2>Editable project brief</h2></div>
            <button className="button secondary" onClick={() => copy(briefText, 'brief')}>
              {copied === 'brief' ? <Check size={15} /> : <Copy size={15} />} Copy Complete
            </button>
          </div>
          <div className="brief-fields">
            {[
              ['project_overview', 'Project overview'],
              ['timeline_deadlines', 'Timeline and deadlines'],
            ].map(([field, label]) => (
              <label key={field}>{label}<textarea value={result.brief[field]} onChange={(event) => updateBriefField(field, event.target.value)} /></label>
            ))}
            {[
              ['objectives', 'Project objectives'],
              ['confirmed_scope', 'Confirmed scope'],
              ['features_deliverables', 'Features and deliverables'],
              ['design_requirements', 'Design requirements'],
              ['technical_constraints', 'Technical constraints'],
              ['responsibilities', 'Responsibilities'],
              ['unresolved_decisions', 'Unresolved decisions'],
              ['client_clarification_requirements', 'Client clarification requirements'],
              ['definition_of_done', 'Definition of done'],
            ].map(([field, label]) => (
              <label key={field}>{label}<textarea value={result.brief[field].join('\n')} onChange={(event) => updateBriefList(field, event.target.value)} /></label>
            ))}
          </div>
        </section>
      )}
      {!result.ai_processed && <div className="mode-note">Evidence-aware fallback mode — add GEMINI_API_KEY to enable Gemini analysis.</div>}
    </main>
  )
}

export default function App() {
  const [showLanding, setShowLanding] = useState(true)
  const [showAuth, setShowAuth] = useState(false)
  const [roleSetup, setRoleSetup] = useState(false)
  const [authReady, setAuthReady] = useState(!firebaseConfigured)
  const [activeUser, setActiveUser] = useState(null)
  const [workspaceRole, setWorkspaceRole] = useState('')
  const [view, setView] = useState('input')
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!firebaseConfigured) return undefined
    let unsubscribe
    let cancelled = false
    import('./firebase').then(({ auth: firebaseAuth, getUserRole: fetchUserRole, onAuthStateChanged: observeAuth }) => {
      if (cancelled) return
      unsubscribe = observeAuth(firebaseAuth, async (user) => {
        setActiveUser(user)
        if (!user) {
          setWorkspaceRole('')
          setRoleSetup(false)
          setAuthReady(true)
          return
        }

        setShowLanding(false)
        setShowAuth(false)
        try {
          const role = await fetchUserRole(user.uid)
          if (role === 'freelancer' || role === 'client') {
            setWorkspaceRole(role)
            setRoleSetup(false)
          } else {
            setRoleSetup(true)
          }
        } catch {
          setRoleSetup(true)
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

  const analyse = async () => {
    if (!import.meta.env.DEV && !API_URL) {
      setError('This hosted build has no API URL configured. Set VITE_API_URL to the public backend URL and rebuild the website.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/api/v1/analyse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(payload.detail || 'The analysis could not be completed.')
      }
      const data = await response.json()
      setResult(data)
      setView('analysis')
    } catch (err) {
      setError(err.message === 'Failed to fetch'
        ? `Could not reach the API${API_URL ? ` at ${API_URL}` : ''}. Check that the backend is running and try again. Your request is still here.`
        : err.message)
    } finally {
      setLoading(false)
    }
  }

  const startNew = () => {
    setShowAuth(true)
  }

  const handleAuthenticated = async (user) => {
    setActiveUser(user)
    setShowAuth(false)
    setShowLanding(false)
    try {
      const { getUserRole: fetchUserRole } = await import('./firebase')
      const savedRole = await fetchUserRole(user.uid)
      if (savedRole === 'freelancer' || savedRole === 'client') {
        setWorkspaceRole(savedRole)
        setRoleSetup(false)
      } else {
        setRoleSetup(true)
      }
    } catch {
      setRoleSetup(true)
      setError('Choose a workspace role to finish setting up your account.')
    }
  }

  const handlePreview = () => {
    setShowAuth(false)
    setShowLanding(false)
    setRoleSetup(true)
  }

  const handleRoleSelection = async (role) => {
    if (activeUser) {
      const { saveUserRole: persistUserRole } = await import('./firebase')
      await persistUserRole(activeUser, role)
    }
    setWorkspaceRole(role)
    setRoleSetup(false)
    setShowLanding(false)
    setError('')
  }

  const handleSignOut = async () => {
    if (activeUser) {
      const { signOutUser: signOut } = await import('./firebase')
      await signOut()
    }
    setActiveUser(null)
    setWorkspaceRole('')
    setRoleSetup(false)
    setShowLanding(true)
    setView('input')
    setResult(null)
    setText('')
  }

  if (!authReady) return <main className="account-loading"><span className="spinner dark" /> Checking your workspace…</main>
  if (showAuth) {
    return <Suspense fallback={<main className="account-loading"><span className="spinner dark" /> Opening sign-in…</main>}><AuthFlow
      onAuthenticated={handleAuthenticated}
      onPreview={handlePreview}
      onBack={() => { setShowAuth(false); setShowLanding(true) }}
    /></Suspense>
  }
  if (roleSetup) {
    return <Suspense fallback={<main className="account-loading"><span className="spinner dark" /> Setting up your space…</main>}><RoleChooser
      isDemo={!activeUser}
      onSelect={handleRoleSelection}
      onBack={() => {
        if (activeUser) handleSignOut()
        else { setRoleSetup(false); setShowAuth(true) }
      }}
    /></Suspense>
  }
  if (showLanding) return <Landing onStart={startNew} />

  return (
    <AppShell view={view} setView={setView} role={workspaceRole} user={activeUser} onSignOut={handleSignOut} onNew={() => {
      setText('')
      setResult(null)
      setError('')
      setView('input')
    }}>
      {view === 'input' || !result ? (
        <RequestInput text={text} setText={setText} analyse={analyse} loading={loading} error={error} role={workspaceRole} />
      ) : (
        <AnalysisWorkspace
          result={result}
          setResult={setResult}
          text={text}
          setView={setView}
          onReanalyse={analyse}
          loading={loading}
        />
      )}
    </AppShell>
  )
}
