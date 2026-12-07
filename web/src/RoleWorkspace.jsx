import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  CircleHelp,
  Copy,
  FileCheck2,
  FileText,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  Users,
  XCircle,
} from 'lucide-react'
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useParams,
} from 'react-router-dom'
import {
  completeProjectWithReview,
  createProject,
  requestProjectReview,
  sendProjectMessage,
  selectProjectBid,
  submitProjectBid,
  updateProject,
  watchClientBids,
  watchClientProjectBids,
  watchClientProjects,
  watchFreelancerProjects,
  watchFreelancerBid,
  watchFreelancerBids,
  watchFreelancerReviews,
  watchOpenProjects,
  watchProject,
  watchProjectMessages,
} from './firebase'

const API_URL = import.meta.env.VITE_API_URL || ''

function useProjectList(subscribe, key) {
  const [snapshot, setSnapshot] = useState({ key: null, projects: [], loading: true, error: '' })

  useEffect(() => {
    if (!key) return undefined
    return subscribe(key, (items) => {
      setSnapshot({ key, projects: items, loading: false, error: '' })
    }, (reason) => {
      setSnapshot({ key, projects: [], loading: false, error: reason.message || 'Could not load projects.' })
    })
  }, [key, subscribe])

  if (!key) return { projects: [], loading: false, error: '' }
  return snapshot.key === key ? snapshot : { projects: [], loading: true, error: '' }
}

function useBidList(subscribe, firstKey, secondKey = '') {
  const identity = `${firstKey || ''}|${secondKey || ''}`
  const [snapshot, setSnapshot] = useState({ identity: '', bids: [], loading: true, error: '' })

  useEffect(() => {
    if (!firstKey) return undefined
    const subscriptionKeys = secondKey ? [firstKey, secondKey] : [firstKey]
    return subscribe(...subscriptionKeys, (bids) => {
      setSnapshot({ identity, bids, loading: false, error: '' })
    }, (reason) => {
      setSnapshot({ identity, bids: [], loading: false, error: reason.message || 'Could not load proposals.' })
    })
  }, [identity, subscribe, firstKey, secondKey])

  return snapshot.identity === identity
    ? snapshot
    : { identity, bids: [], loading: true, error: '' }
}

function useFreelancerBid(projectId, freelancerId) {
  const [snapshot, setSnapshot] = useState({ key: '', bid: null, loading: true, error: '' })
  const key = `${projectId || ''}:${freelancerId || ''}`

  useEffect(() => {
    if (!projectId || !freelancerId) return undefined
    return watchFreelancerBid(projectId, freelancerId, (bid) => {
      setSnapshot({ key, bid, loading: false, error: '' })
    }, (reason) => {
      setSnapshot({ key, bid: null, loading: false, error: reason.message || 'Could not load your proposal.' })
    })
  }, [projectId, freelancerId, key])

  return snapshot.key === key ? snapshot : { key, bid: null, loading: Boolean(projectId && freelancerId), error: '' }
}

function watchBrowseProjects(_key, onValue, onError) {
  return watchOpenProjects(onValue, onError)
}

function useProject(projectId) {
  const [snapshot, setSnapshot] = useState({ id: null, project: null, loading: true, error: '' })

  useEffect(() => {
    return watchProject(projectId, (value) => {
      setSnapshot({ id: projectId, project: value, loading: false, error: '' })
    }, (reason) => {
      setSnapshot({ id: projectId, project: null, loading: false, error: reason.message || 'This project is unavailable to your account.' })
    })
  }, [projectId])

  return snapshot.id === projectId ? snapshot : { project: null, loading: true, error: '' }
}

function projectDate(project) {
  const date = project.updatedAt?.toDate?.()
  return date ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date) : 'Just now'
}

function formatMoney(amount, currency = 'USD') {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount || 0)
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    return `${currency} ${new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(amount || 0)}`
  }
}

function StatusBadge({ status }) {
  const label = {
    draft: 'Draft',
    brief_in_progress: 'Brief in progress',
    awaiting_clarification: 'Awaiting clarification',
    shared: 'Shared with freelancer',
    in_discussion: 'In discussion',
    open_for_bids: 'Open for proposals',
    in_progress: 'In progress',
    awaiting_client_review: 'Ready for review',
    completed: 'Completed',
  }[status] || 'Brief in progress'
  return <span className={`project-status status-${status || 'draft'}`}>{label}</span>
}

function EmptyState({ icon: Icon = FileText, title, description, action }) {
  return (
    <div className="role-empty">
      <span className="role-empty-icon"><Icon size={21} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}

function ProjectCard({ project, role, compact = false }) {
  const destination = role === 'client'
    ? `/client/projects/${project.id}`
    : `/freelancer/projects/${project.id}`
  return (
    <Link className={`project-card ${compact ? 'compact' : ''}`} to={destination}>
      <div className="project-card-main">
        <div className="project-card-icon"><FileCheck2 size={17} /></div>
        <div className="project-card-copy">
          <strong>{project.title || 'Untitled project'}</strong>
          <p>{role === 'client' ? 'Your project brief' : `Client: ${project.clientName || 'Client'}`}</p>
        </div>
      </div>
      <div className="project-card-meta">{role === 'freelancer' && project.budget && <strong>{formatMoney(project.budget.min, project.budget.currency)}+</strong>}<StatusBadge status={project.status} /><span>{projectDate(project)}</span></div>
      {!compact && <ArrowRight className="project-card-arrow" size={16} />}
    </Link>
  )
}

function RoleFrame({ role, user, onSignOut, children }) {
  const clientLinks = [
    { to: '/client/dashboard', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/client/projects', label: 'My projects', icon: FolderKanban },
    { to: '/client/bids', label: 'Proposals', icon: Award },
  ]
  const freelancerLinks = [
    { to: '/freelancer/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/freelancer/requests', label: 'Browse projects', icon: Inbox },
    { to: '/freelancer/projects', label: 'My projects', icon: FolderKanban },
    { to: '/freelancer/bids', label: 'My proposals', icon: Award },
    { to: '/freelancer/clients', label: 'Clients', icon: Users },
  ]
  const links = role === 'client' ? clientLinks : freelancerLinks
  const home = role === 'client' ? '/client/dashboard' : '/freelancer/dashboard'

  return (
    <div className={`role-app ${role}-app`}>
      <aside className="role-sidebar">
        <Link className="role-brand" to={home}>
          <span><FileCheck2 size={18} /></span> BriefReady
        </Link>
        <div className="role-workspace-label">{role === 'client' ? 'YOUR PROJECT SPACE' : 'FREELANCER WORKSPACE'}</div>
        <nav className="role-nav" aria-label="Workspace navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'role-nav-link selected' : 'role-nav-link'}>
              <Icon size={17} /><span>{label}</span>
            </NavLink>
          ))}
          {role === 'freelancer' && (
            <NavLink to="/freelancer/messages" className={({ isActive }) => isActive ? 'role-nav-link selected' : 'role-nav-link'}>
              <MessageCircle size={17} /><span>Messages</span>
            </NavLink>
          )}
        </nav>
        <div className="role-sidebar-spacer" />
        <div className="role-safety-note"><ShieldCheck size={15} /><span>Open project briefs are public. Contact details stay private.</span></div>
        <NavLink to={`${home.split('/').slice(0, 2).join('/')}/settings`} className="role-nav-link role-settings"><Settings size={16} /><span>Settings</span></NavLink>
        <div className="role-user-row">
          <span className="role-avatar">{(user.displayName || user.email || 'B').slice(0, 1).toUpperCase()}</span>
          <span className="role-user-copy"><strong>{user.displayName || user.email}</strong><small>{role === 'client' ? 'Client account' : 'Freelancer account'}</small></span>
          <button className="role-signout" onClick={onSignOut} title="Sign out" aria-label="Sign out"><LogOut size={15} /></button>
        </div>
      </aside>
      <div className="role-main">
        <header className="role-mobile-header">
          <Link className="role-brand" to={home}><span><FileCheck2 size={17} /></span> BriefReady</Link>
          <button className="role-signout" onClick={onSignOut} aria-label="Sign out"><LogOut size={16} /></button>
        </header>
        {children}
        <nav className="role-mobile-nav" aria-label="Mobile navigation">
          {links.slice(0, 3).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'mobile-nav-link selected' : 'mobile-nav-link'}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
          {role === 'freelancer' && <NavLink to="/freelancer/messages" className={({ isActive }) => isActive ? 'mobile-nav-link selected' : 'mobile-nav-link'}><MessageCircle size={18} /><span>Messages</span></NavLink>}
        </nav>
      </div>
    </div>
  )
}

function PageHeader({ eyebrow, title, description, action }) {
  return (
    <header className="role-page-header">
      <div><p className="role-eyebrow">{eyebrow}</p><h1>{title}</h1>{description && <p className="role-page-description">{description}</p>}</div>
      {action}
    </header>
  )
}

function ProjectList({ projects, role, loading, error, emptyTitle, emptyDescription, action }) {
  if (loading) return <div className="role-loading"><span className="spinner dark" /> Loading your projects…</div>
  if (error) return <div className="role-error">{error}</div>
  if (!projects.length) return <EmptyState icon={FolderKanban} title={emptyTitle} description={emptyDescription} action={action} />
  return <div className="project-list">{projects.map((project) => <ProjectCard key={project.id} project={project} role={role} />)}</div>
}

function ClientDashboard({ user }) {
  const { projects, loading, error } = useProjectList(watchClientProjects, user.uid)
  const activeCount = projects.filter((item) => item.status !== 'completed').length
  return (
    <main className="role-content">
      <PageHeader eyebrow="YOUR PROJECT SPACE" title={`Welcome${user.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}.`} description="Start with the idea you have. We’ll help make the next steps clearer." />
      <section className="client-welcome-panel">
        <div className="welcome-panel-copy"><p className="role-eyebrow">A GOOD PROJECT STARTS WITH A CONVERSATION</p><h2>What would you like to build?</h2><p>Tell us in your own words. No technical knowledge or perfect brief needed.</p>
          <Link className="role-primary-button" to="/client/projects/new"><Plus size={16} /> Start a new project</Link>
        </div>
        <div className="welcome-illustration" aria-hidden="true"><div className="welcome-note">“I have an idea…”</div><div className="welcome-line" /><div className="welcome-result"><CheckCircle2 size={18} /><span>Clear next steps</span></div></div>
      </section>
      <div className="role-section-title"><div><p className="role-eyebrow">YOUR WORK</p><h2>My projects</h2></div><Link to="/client/projects">View all <ArrowRight size={14} /></Link></div>
      {!loading && !error && !projects.length
        ? <EmptyState icon={FileText} title="Your first project starts here" description="Share your idea and BriefReady will help turn it into a clear, reviewable brief." action={<Link className="role-quiet-button" to="/client/projects/new">Tell us what you want to build <ArrowRight size={14} /></Link>} />
        : <ProjectList projects={projects.slice(0, 4)} role="client" loading={loading} error={error} emptyTitle="" emptyDescription="" />}
      <div className="role-section-title"><div><p className="role-eyebrow">FREELANCER OFFERS</p><h2>Latest proposals</h2></div><Link to="/client/bids">View all <ArrowRight size={14} /></Link></div>
      <ClientBidInbox user={user} limit={3} />
      <div className="client-help-note"><Sparkles size={16} /><span><strong>Not sure where to begin?</strong> Just describe the outcome you want. We’ll help you work out what to ask next.</span></div>
      <span className="sr-only">{activeCount} active projects</span>
    </main>
  )
}

function ClientBidInbox({ user, limit }) {
  const { bids, loading, error } = useBidList(watchClientBids, user.uid)
  if (loading) return <div className="role-loading"><span className="spinner dark" /> Loading proposals…</div>
  if (error) return <div className="role-error">{error}</div>
  if (!bids.length) return <EmptyState icon={Award} title="No proposals yet" description="Once freelancers respond to your public project, their proposals will show up here." />
  return (
    <div className="client-bid-inbox">
      {bids.slice(0, limit || bids.length).map((bid) => (
        <Link className="client-bid-row" key={bid.id} to={`/client/projects/${bid.projectId}`}>
          <div><strong>{bid.freelancerName || 'Freelancer'} · {bid.projectTitle}</strong><small>{bid.timelineDays} days · {bid.experience}</small></div>
          <span>{formatMoney(bid.quoteAmount, bid.currency)}</span>
          <i className={`proposal-status ${bid.status === 'accepted' ? 'accepted' : ''}`}>{bid.status === 'accepted' ? 'Selected' : bid.status === 'rejected' ? 'Not selected' : 'Review proposal'}</i>
        </Link>
      ))}
    </div>
  )
}

function ClientBidsPage({ user }) {
  return (
    <main className="role-content">
      <PageHeader eyebrow="FREELANCER OFFERS" title="Proposals" description="Compare each freelancer’s price, timeline, experience and approach." />
      <ClientBidInbox user={user} />
    </main>
  )
}

function ClientProjects({ user }) {
  const { projects, loading, error } = useProjectList(watchClientProjects, user.uid)
  return (
    <main className="role-content">
      <PageHeader eyebrow="YOUR PROJECTS" title="My projects" description="Your ideas, drafts, shared briefs and project conversations." action={<Link className="role-primary-button" to="/client/projects/new"><Plus size={16} /> New project</Link>} />
      <ProjectList projects={projects} role="client" loading={loading} error={error} emptyTitle="No projects yet" emptyDescription="Start by telling us what you want to build. Your brief will be saved here so you can return to it." action={<Link className="role-primary-button" to="/client/projects/new">Start a project <ArrowRight size={15} /></Link>} />
    </main>
  )
}

function NewClientProject({ user }) {
  const navigate = useNavigate()
  const [description, setDescription] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [answer, setAnswer] = useState('')
  const [budgetMin, setBudgetMin] = useState('')
  const [budgetMax, setBudgetMax] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [otherCurrency, setOtherCurrency] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const questions = (analysis?.questions || []).slice(0, 5)
  const currentQuestion = questions[questionIndex]
  const budgetCurrency = currency === 'OTHER' ? otherCurrency.trim().toUpperCase() : currency

  const startQuestions = async (event) => {
    event.preventDefault()
    if (description.trim().length < 10) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/api/v1/analyse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: description.trim() }),
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(payload.detail || 'We could not prepare the project brief.')
      }
      setAnalysis(await response.json())
      setQuestionIndex(0)
      setAnswers([])
      setAnswer('')
    } catch (reason) {
      setError(reason.message === 'Failed to fetch'
        ? 'Could not reach the analysis service. Your project description is still here—please try again.'
        : reason.message || 'Could not create the project. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const recordDiscoveryAnswer = (value) => {
    if (!currentQuestion) return
    const nextAnswers = [...answers, {
      questionId: currentQuestion.id,
      question: currentQuestion.text,
      answer: value.trim() || 'I am not sure yet.',
    }]
    setAnswers(nextAnswers)
    setAnswer('')
    if (questionIndex + 1 < questions.length) setQuestionIndex(questionIndex + 1)
    else setQuestionIndex(questions.length)
  }

  const continueDiscovery = (event) => {
    event.preventDefault()
    recordDiscoveryAnswer(answer)
  }

  const publishProject = async (event) => {
    event.preventDefault()
    const minimum = Number(budgetMin)
    const maximum = Number(budgetMax)
    if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum <= 0 || maximum < minimum) {
      setError('Enter a valid budget range. The maximum must be at least the minimum.')
      return
    }
    if (!/^[A-Z]{3}$/.test(budgetCurrency)) {
      setError('Enter a valid three-letter currency code, such as USD or EUR.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const projectId = await createProject(user, analysis, {
        discoveryAnswers: answers,
        budget: { min: minimum, max: maximum, currency: budgetCurrency },
      })
      navigate(`/client/projects/${projectId}`)
    } catch (reason) {
      setError(reason.message || 'Could not publish the project. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="role-content narrow-content">
      <Link className="back-link" to="/client/dashboard"><ArrowLeft size={15} /> Back to your projects</Link>
      <PageHeader eyebrow="CREATE A PROJECT · ABOUT 3 MINUTES" title={analysis ? 'A few quick questions.' : 'Tell us your idea.'} description={analysis ? 'There are only a few. Short answers are completely fine, and you can skip anything you have not decided.' : 'Imagine you are explaining it to a freelancer. For example: “I own a restaurant and need a website with our menu and table bookings.”'} />
      {!analysis ? (
        <form className="client-intake-card" onSubmit={startQuestions}>
          <label htmlFor="project-description">What would you like a freelancer to make?</label>
          <p>Tell us what kind of business or project you have and what you want people to be able to do.</p>
          <textarea id="project-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={50000} placeholder="I own a restaurant and want a website where customers can see our menu and book a table…" required />
          <div className="intake-footer"><span>{description.length.toLocaleString()} / 50,000</span><span><ShieldCheck size={13} /> Your idea stays in the project brief.</span></div>
          {error && <div className="role-error">{error}</div>}
          <button className="role-primary-button" type="submit" disabled={loading || description.trim().length < 10}>
            {loading ? <><span className="spinner" /> Preparing a few questions…</> : <>Continue <ArrowRight size={16} /></>}
          </button>
        </form>
      ) : questionIndex < questions.length ? (
        <form className="client-intake-card guided-question-card" onSubmit={continueDiscovery}>
          <div className="guided-progress" role="progressbar" aria-valuenow={questionIndex + 1} aria-valuemin={1} aria-valuemax={questions.length}>
            <span style={{ width: `${((questionIndex + 1) / questions.length) * 100}%` }} />
          </div>
          <p className="guided-question-count">QUESTION {questionIndex + 1} OF {questions.length}</p>
          <label htmlFor="discovery-answer">{currentQuestion?.text}</label>
          <p>Answer in your own words. You can keep it short.</p>
          <textarea id="discovery-answer" value={answer} onChange={(event) => setAnswer(event.target.value)} maxLength={1500} placeholder="For example: Local customers and tourists…" />
          {error && <div className="role-error">{error}</div>}
          <div className="guided-actions">
            <button type="button" className="role-quiet-button" onClick={() => { setError(''); setAnswer(answers[questionIndex - 1]?.answer || ''); setQuestionIndex(questionIndex - 1); setAnswers(answers.slice(0, -1)) }} disabled={questionIndex === 0}>Back</button>
            <button className="role-primary-button" type="submit">{questionIndex + 1 === questions.length ? 'Set budget' : 'Next question'} <ArrowRight size={15} /></button>
          </div>
          <button type="button" className="guided-skip" onClick={() => recordDiscoveryAnswer('')}>I’m not sure yet — skip</button>
        </form>
      ) : (
        <form className="client-intake-card" onSubmit={publishProject}>
          <p className="guided-question-count">FINAL STEP · YOUR BUDGET</p>
          <label htmlFor="budget-min">What budget range do you have in mind?</label>
          <p>Freelancers will use this to make realistic proposals. You can discuss the final price before choosing anyone.</p>
          <div className="budget-fields">
            <label htmlFor="budget-min">Minimum
              <input id="budget-min" type="number" min="1" step="1" required value={budgetMin} onChange={(event) => setBudgetMin(event.target.value)} placeholder="500" />
            </label>
            <label htmlFor="budget-max">Maximum
              <input id="budget-max" type="number" min="1" step="1" required value={budgetMax} onChange={(event) => setBudgetMax(event.target.value)} placeholder="1500" />
            </label>
            <label htmlFor="budget-currency">Currency
              <select id="budget-currency" value={currency} onChange={(event) => setCurrency(event.target.value)}>
                <option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option><option value="CAD">CAD</option><option value="AUD">AUD</option><option value="INR">INR</option><option value="OTHER">Other</option>
              </select>
            </label>
          </div>
          {currency === 'OTHER' && <label htmlFor="other-currency" className="currency-other-label">3-letter currency code
            <input id="other-currency" value={otherCurrency} onChange={(event) => setOtherCurrency(event.target.value.slice(0, 3))} placeholder="JPY" maxLength={3} required />
          </label>}
          {error && <div className="role-error">{error}</div>}
          <div className="guided-actions">
            <button type="button" className="role-quiet-button" onClick={() => { setError(''); setAnswer(answers[answers.length - 1]?.answer || ''); setQuestionIndex(questions.length - 1); setAnswers(answers.slice(0, -1)) }}>Back to questions</button>
            <button className="role-primary-button" type="submit" disabled={loading}>
              {loading ? <><span className="spinner" /> Publishing…</> : <>Publish project <ArrowRight size={15} /></>}
            </button>
          </div>
          <small className="intake-privacy">Your project and brief will be visible to all signed-in freelancers. No one is assigned until you choose a proposal.</small>
        </form>
      )}
    </main>
  )
}

function ProjectTabBar({ role, projectId, current }) {
  const base = `/${role}/projects/${projectId}`
  return (
    <nav className="project-tabs">
      <Link className={current === 'brief' ? 'selected' : ''} to={base}><FileText size={14} /> {role === 'client' ? 'Review brief' : 'Project brief'}</Link>
      <Link className={current === 'messages' ? 'selected' : ''} to={`${base}/messages`}><MessageCircle size={14} /> Conversation</Link>
    </nav>
  )
}

function useProjectRecord(projectId) {
  return useProject(projectId)
}

function ProjectLoading({ loading, error, children }) {
  if (loading) return <main className="role-content"><div className="role-loading"><span className="spinner dark" /> Opening this project…</div></main>
  if (error) return <main className="role-content"><div className="role-error">{error}</div></main>
  if (!children) return <main className="role-content"><EmptyState icon={XCircle} title="Project not found" description="It may have been removed or your account may not have access to it." /></main>
  return children
}

function DiscoveryCard({ project }) {
  const questions = project.analysis?.questions || []
  const answers = project.discoveryAnswers || []
  const pending = questions.find((item) => !answers.some((answer) => answer.questionId === item.id))
  const [answer, setAnswer] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const nextNumber = answers.length + 1

  const saveAnswer = async () => {
    if (!pending || !answer.trim()) return
    setSaving(true)
    setError('')
    try {
      await updateProject(project.id, {
        discoveryAnswers: [...answers, { questionId: pending.id, question: pending.text, answer: answer.trim() }],
      })
      setAnswer('')
    } catch (reason) {
      setError(reason.message || 'Could not save your answer.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="discovery-card">
      <div className="discovery-title"><span><Sparkles size={17} /></span><div><p className="role-eyebrow">A FEW THINGS TO CLARIFY</p><h3>Let’s make your idea clearer</h3></div></div>
      {pending ? (
        <div className="discovery-question"><span className="question-count">QUESTION {nextNumber} OF {questions.length}</span><p>{pending.text}</p>
          <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Write your answer in your own words…" />
          {error && <div className="role-error">{error}</div>}
          <button className="role-secondary-button" onClick={saveAnswer} disabled={!answer.trim() || saving}>{saving ? 'Saving…' : 'Save answer'} <ArrowRight size={14} /></button>
        </div>
      ) : <p className="discovery-complete"><CheckCircle2 size={16} /> You’ve answered the current clarification questions. You can still update your brief at any time.</p>}
      {answers.length > 0 && <div className="saved-answers">{answers.map((item) => <article key={item.questionId}><strong>{item.question}</strong><p>{item.answer}</p></article>)}</div>}
    </section>
  )
}

function ClientAnswers({ project }) {
  const answers = project.discoveryAnswers || []
  if (!answers.length) return null
  return (
    <section className="client-answers-card">
      <div className="role-section-title"><div><p className="role-eyebrow">CLIENT CONTEXT</p><h2>Answers from the client</h2></div><span>{answers.length}</span></div>
      {answers.map((answer) => <article key={answer.questionId}><strong>{answer.question}</strong><p>{answer.answer}</p></article>)}
    </section>
  )
}

const briefFields = [
  ['project_overview', 'Project overview', 'text'],
  ['objectives', 'What this project should help achieve', 'list'],
  ['confirmed_scope', 'What is confirmed so far', 'list'],
  ['features_deliverables', 'Features and deliverables', 'list'],
  ['design_requirements', 'Design preferences', 'list'],
  ['technical_constraints', 'Technical details to confirm', 'list'],
  ['timeline_deadlines', 'Timing', 'text'],
  ['responsibilities', 'Who will provide what', 'list'],
  ['unresolved_decisions', 'Still to decide', 'list'],
  ['client_clarification_requirements', 'Questions to discuss', 'list'],
  ['definition_of_done', 'How you’ll know it is ready', 'list'],
]

function BriefEditor({ project, canEdit }) {
  const [brief, setBrief] = useState(project.brief || {})
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const change = (field, kind, value) => {
    setBrief((current) => ({ ...current, [field]: kind === 'list' ? value.split('\n') : value }))
  }
  const save = async () => {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await updateProject(project.id, { brief })
      setNotice('Brief saved.')
      window.setTimeout(() => setNotice(''), 1800)
    } catch (reason) {
      setError(reason.message || 'Could not save the brief.')
    } finally {
      setSaving(false)
    }
  }
  const copy = async () => {
    const text = briefFields.map(([field, label, kind]) => {
      const value = brief[field]
      return `${label.toUpperCase()}\n${kind === 'list' ? (value || []).map((item) => `- ${item}`).join('\n') || '- To be confirmed' : value || 'To be confirmed'}`
    }).join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      setNotice('Brief copied.')
      window.setTimeout(() => setNotice(''), 1800)
    } catch {
      setError('Clipboard access is unavailable in this browser.')
    }
  }

  return (
    <section className="brief-editor-card">
      <div className="brief-editor-head"><div><p className="role-eyebrow">PROJECT DOCUMENT</p><h3>{canEdit ? 'Review and shape the brief' : 'Project brief'}</h3></div><button className="role-icon-button" onClick={copy} aria-label="Copy complete brief"><Copy size={15} /><span>Copy brief</span></button></div>
      <div className="brief-editor-fields">
        {briefFields.map(([field, label, kind]) => (
          <label key={field}>{label}
            {canEdit
              ? <textarea value={kind === 'list' ? (brief[field] || []).join('\n') : brief[field] || ''} onChange={(event) => change(field, kind, event.target.value)} placeholder="To be confirmed" />
              : <div className="brief-read-value">{kind === 'list' ? (brief[field] || []).map((item) => <p key={item}>• {item}</p>) : brief[field] || 'To be confirmed'}</div>}
          </label>
        ))}
      </div>
      {error && <div className="role-error">{error}</div>}
      {notice && <p className="save-notice"><CheckCircle2 size={14} /> {notice}</p>}
      {canEdit && <button className="role-primary-button" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save brief changes'} <Check size={15} /></button>}
    </section>
  )
}

function AnalysisSections({ project, role }) {
  const analysis = project.analysis || {}
  return (
    <div className="analysis-sections">
      <details className="analysis-panel" open>
        <summary><span className="analysis-summary-label confirmed-label"><CheckCircle2 size={16} /> Confirmed</span><span>{analysis.confirmed?.length || 0}</span></summary>
        {(analysis.confirmed || []).length ? analysis.confirmed.map((item, index) => (
          <article className="evidence-card" key={`${item.quote}-${index}`}><h4>{item.title}</h4><p>{item.explanation}</p><blockquote>“{item.quote}”</blockquote></article>
        )) : <p className="analysis-empty">No confirmed requirements yet. Review the original request before agreeing to scope.</p>}
      </details>
      <details className="analysis-panel">
        <summary><span className="analysis-summary-label unclear-label"><CircleHelp size={16} /> Unclear</span><span>{analysis.unclear?.length || 0}</span></summary>
        {(analysis.unclear || []).map((item, index) => <article className="plain-analysis-card" key={`${item.original_wording}-${index}`}><strong>“{item.original_wording}”</strong><p>{item.why_unclear}</p><small>Ask: {item.needs_clarification}</small></article>)}
        {!analysis.unclear?.length && <p className="analysis-empty">No ambiguous terms were found.</p>}
      </details>
      <details className="analysis-panel">
        <summary><span className="analysis-summary-label missing-label"><XCircle size={16} /> Missing information</span><span>{analysis.missing?.length || 0}</span></summary>
        {(analysis.missing || []).map((item, index) => <article className="plain-analysis-card" key={`${item.title}-${index}`}><strong>{item.title}</strong><p>{item.explanation}</p><small className={`priority-label ${item.priority}`}>{item.priority} priority</small></article>)}
        {!analysis.missing?.length && <p className="analysis-empty">No additional missing details identified.</p>}
      </details>
      {role === 'freelancer' && <TechnicalConsiderations project={project} />}
    </div>
  )
}

function TechnicalConsiderations({ project }) {
  const source = project.sourceText || ''
  const suggestions = useMemo(() => {
    const found = []
    if (/book|reserv|appointment|schedule/i.test(source)) found.push('Clarify availability rules, booking confirmations, and who will manage reservations.')
    if (/payment|pay online|checkout|ecommerce|e-commerce|shop|order online/i.test(source)) found.push('Confirm payment provider, currencies, refunds, and order status handling.')
    if (/login|account|member|customer portal/i.test(source)) found.push('Confirm account types, sign-in method, and which information each account can access.')
    if (/dashboard|admin|manage|update .* yourself/i.test(source)) found.push('Clarify who will manage content and what they need to update without developer help.')
    if (/mobile app|ios|android/i.test(source)) found.push('Confirm target devices and whether the same experience is needed on web.')
    if (!found.length) found.push('Confirm the preferred platform, who will maintain it, and any services it needs to connect with.')
    return found
  }, [source])
  const saved = project.technicalRecommendations || []
  const combined = [...new Set([...suggestions, ...saved])]

  return (
    <section className="technical-card">
      <div className="technical-title"><Sparkles size={16} /><div><p className="role-eyebrow">FREELANCER REVIEW</p><h3>Technical considerations</h3></div></div>
      <p>Starter points for technical discussion—not requirements the client has approved.</p>
      {combined.map((item) => <div className="technical-item" key={item}><span>Suggestion</span>{item}</div>)}
    </section>
  )
}

function BidForm({ project, user, existingBid }) {
  const [timelineDays, setTimelineDays] = useState(existingBid?.timelineDays ?? '')
  const [quoteAmount, setQuoteAmount] = useState(existingBid?.quoteAmount ?? '')
  const [experience, setExperience] = useState(existingBid?.experience ?? '')
  const [proposal, setProposal] = useState(existingBid?.proposal ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await submitProjectBid(project, user, { timelineDays, quoteAmount, experience, proposal })
      setNotice('Your proposal is in. You can update it while the project is open.')
    } catch (reason) {
      setError(reason.message || 'Could not submit your proposal.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="bid-form-card" onSubmit={submit}>
      <div className="bid-form-heading"><span><Award size={17} /></span><div><p className="role-eyebrow">YOUR PROPOSAL</p><h3>{existingBid ? 'Update your bid' : 'Make an offer'}</h3></div></div>
      <p className="bid-budget-range">Client budget: <strong>{formatMoney(project.budget.min, project.budget.currency)} – {formatMoney(project.budget.max, project.budget.currency)}</strong></p>
      <div className="bid-input-grid">
        <label>How many days?
          <input type="number" min="1" max="365" step="1" required value={timelineDays} onChange={(event) => setTimelineDays(event.target.value)} placeholder="14" />
        </label>
        <label>Your quote ({project.budget.currency})
          <input type="number" min="1" step="0.01" required value={quoteAmount} onChange={(event) => setQuoteAmount(event.target.value)} placeholder="900" />
        </label>
      </div>
      <label className="bid-long-label">Relevant experience
        <textarea required minLength={10} maxLength={1000} value={experience} onChange={(event) => setExperience(event.target.value)} placeholder="Share a similar project or skill that makes you a good fit." />
      </label>
      <label className="bid-long-label">Why should the client choose you?
        <textarea required minLength={10} maxLength={1500} value={proposal} onChange={(event) => setProposal(event.target.value)} placeholder="Explain how you would approach this project and what the client can expect." />
      </label>
      {error && <div className="role-error" role="alert">{error}</div>}
      {notice && <p className="save-notice" role="status"><CheckCircle2 size={14} /> {notice}</p>}
      <button className="role-primary-button" type="submit" disabled={saving}>{saving ? 'Sending proposal…' : existingBid ? 'Update proposal' : 'Send proposal'} <ArrowRight size={14} /></button>
      <small>Your name, experience, timeline and quote will be shared with this client.</small>
    </form>
  )
}

function BidCard({ bid, project, onSelect, selecting, selected, canSelect }) {
  const reviews = useBidList(watchFreelancerReviews, bid.freelancerId)
  const rating = reviews.bids.length
    ? reviews.bids.reduce((sum, item) => sum + item.rating, 0) / reviews.bids.length
    : null

  return (
    <article className={`proposal-card ${selected ? 'proposal-selected' : ''}`}>
      <div className="proposal-topline">
        <div><h3>{bid.freelancerName || 'Freelancer'}</h3><span>{rating ? <><Star size={12} fill="currentColor" /> {rating.toFixed(1)} · {reviews.bids.length} review{reviews.bids.length === 1 ? '' : 's'}</> : 'New to BriefReady'}</span></div>
        <strong>{formatMoney(bid.quoteAmount, bid.currency)}</strong>
      </div>
      <div className="proposal-meta"><span><Timer size={13} /> {bid.timelineDays} days</span><span>{bid.experience}</span></div>
      <p className="proposal-message">{bid.proposal}</p>
      {reviews.bids.map((review) => <blockquote className="proposal-review" key={review.id}><span>{'★'.repeat(review.rating)}</span> “{review.comment || 'Completed project'}”</blockquote>)}
      {selected && <span className="proposal-status accepted">Selected</span>}
      {canSelect && <button className="role-primary-button" onClick={onSelect} disabled={selecting}>{selecting ? 'Selecting…' : 'Choose this freelancer'} <Check size={14} /></button>}
      {project.status !== 'open_for_bids' && !selected && <span className="proposal-status">Not selected</span>}
    </article>
  )
}

function ClientProjectBids({ project }) {
  const { bids, loading, error } = useBidList(watchClientProjectBids, project.id)
  const [selecting, setSelecting] = useState('')
  const [selectError, setSelectError] = useState('')

  const choose = async (bid) => {
    setSelecting(bid.id)
    setSelectError('')
    try {
      await selectProjectBid(project.id, bid.id)
    } catch (reason) {
      setSelectError(reason.message || 'Could not select this proposal.')
    } finally {
      setSelecting('')
    }
  }

  return (
    <section className="client-bids-card">
      <div className="role-section-title"><div><p className="role-eyebrow">FREELANCER OFFERS</p><h2>Proposals</h2></div><span>{bids.length}</span></div>
      {loading ? <div className="role-loading"><span className="spinner dark" /> Loading proposals…</div>
        : error ? <div className="role-error">{error}</div>
          : !bids.length ? <EmptyState icon={Inbox} title="Waiting for proposals" description="Your project is live. Freelancers can now review your brief and submit their timeline, quote and experience." />
            : <div className="proposal-list">{bids.map((bid) => (
              <BidCard key={bid.id} bid={bid} project={project}
                selected={project.selectedBidId === bid.id}
                canSelect={project.status === 'open_for_bids'}
                selecting={selecting === bid.id}
                onSelect={() => choose(bid)} />
            ))}</div>}
      {selectError && <p className="role-error" role="alert">{selectError}</p>}
    </section>
  )
}

function ClientReviewForm({ project, user }) {
  const [rating, setRating] = useState('5')
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const finish = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await completeProjectWithReview(project, user, rating, comment)
    } catch (reason) {
      setError(reason.message || 'Could not save your review.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="client-review-card" onSubmit={finish}>
      <p className="role-eyebrow">PROJECT READY FOR YOUR REVIEW</p>
      <h3>How did the work go?</h3>
      <p>Confirm the project is complete and leave a rating to help other clients choose a freelancer.</p>
      <label htmlFor="project-rating">Your rating</label>
      <select id="project-rating" value={rating} onChange={(event) => setRating(event.target.value)}>
        <option value="5">5 — Excellent</option><option value="4">4 — Great</option><option value="3">3 — Good</option><option value="2">2 — Needs improvement</option><option value="1">1 — Poor</option>
      </select>
      <label htmlFor="project-review">Review (optional)</label>
      <textarea id="project-review" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1500} placeholder="Share what went well for future clients." />
      {error && <div className="role-error" role="alert">{error}</div>}
      <button className="role-primary-button" type="submit" disabled={saving}>{saving ? 'Saving review…' : 'Complete project and submit review'} <CheckCircle2 size={14} /></button>
    </form>
  )
}

function FreelancerReviewList({ freelancerId, compact = false }) {
  const { bids: reviews, loading, error } = useBidList(watchFreelancerReviews, freelancerId)
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0

  if (loading) return <div className="role-loading"><span className="spinner dark" /> Loading reviews…</div>
  if (error) return <div className="role-error">{error}</div>
  if (!reviews.length) return compact ? <p className="review-empty">No client reviews yet.</p> : <EmptyState icon={Star} title="Your first review is still ahead" description="When a client completes a project and leaves a rating, it will appear here." />
  return (
    <section className="review-list">
      <div className="review-summary"><Star size={15} fill="currentColor" /><strong>{average.toFixed(1)}</strong><span>from {reviews.length} client review{reviews.length === 1 ? '' : 's'}</span></div>
      {reviews.slice(0, compact ? 3 : 20).map((review) => <article key={review.id}><div><strong>{review.clientName || 'Client'}</strong><span>{'★'.repeat(review.rating)}</span></div><small>{review.projectTitle}</small><p>{review.comment || 'Completed project'}</p></article>)}
    </section>
  )
}

function ClientProjectPage({ user }) {
  const { projectId } = useParams()
  const { project, loading, error } = useProjectRecord(projectId)

  if (loading || error || !project) return <ProjectLoading loading={loading} error={error} />
  const isOwner = project.clientId === user.uid
  if (!isOwner) return <main className="role-content"><EmptyState title="This project is private" description="Only the client and the freelancer they choose can view this project." /></main>

  return (
    <main className="role-content project-content">
      <Link className="back-link" to="/client/projects"><ArrowLeft size={15} /> My projects</Link>
      <PageHeader eyebrow="YOUR PROJECT · CLIENT VIEW" title={project.title} description="Review what we understood. Your words remain the source of truth." action={<StatusBadge status={project.status} />} />
      <ProjectTabBar role="client" projectId={project.id} current="brief" />
      <section className="source-request-card"><div><p className="role-eyebrow">YOUR ORIGINAL IDEA</p><p className="source-request-text">{project.sourceText}</p></div></section>
      <DiscoveryCard project={project} />
      {project.budget && <section className="budget-summary"><div><p className="role-eyebrow">YOUR BUDGET RANGE</p><strong>{formatMoney(project.budget.min, project.budget.currency)} – {formatMoney(project.budget.max, project.budget.currency)}</strong></div><span>Visible to freelancers</span></section>}
      <AnalysisSections project={project} role="client" />
      <BriefEditor key={project.id} project={project} canEdit />
      {project.status === 'awaiting_client_review' && <ClientReviewForm project={project} user={user} />}
      {project.status === 'completed' && <section className="completed-project-note"><CheckCircle2 size={16} /> Project completed. Your review is visible on the freelancer’s profile.</section>}
      {project.freelancerId && <Link className="role-secondary-button conversation-link" to={`/client/projects/${project.id}/messages`}><MessageCircle size={15} /> Open project conversation <ArrowRight size={14} /></Link>}
      <ClientProjectBids project={project} />
    </main>
  )
}

function FreelancerDashboard({ user }) {
  const assigned = useProjectList(watchFreelancerProjects, user.uid)
  const openProjects = useProjectList(watchBrowseProjects, 'open')
  const proposals = useBidList(watchFreelancerBids, user.uid)
  const active = assigned.projects.filter((project) => project.status !== 'completed')
  const awaiting = assigned.projects.filter((project) => project.status === 'awaiting_client_review').length
  return (
    <main className="role-content">
      <PageHeader eyebrow="FREELANCER WORKSPACE" title={`Good to see you${user.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}.`} description="Find public projects, send a clear proposal, and build a track record clients can review." action={<Link className="role-primary-button" to="/freelancer/requests"><Inbox size={15} /> Browse projects</Link>} />
      <div className="freelancer-metrics">
        <div><span>Active projects</span><strong>{assigned.loading ? '—' : active.length}</strong><small>Assigned to you</small></div>
        <div><span>Open projects</span><strong>{openProjects.loading ? '—' : openProjects.projects.length}</strong><small>Available to bid on</small></div>
        <div><span>My proposals</span><strong>{proposals.loading ? '—' : proposals.bids.length}</strong><small>Sent to clients</small></div>
      </div>
      <div className="role-section-title"><div><p className="role-eyebrow">YOUR WORK</p><h2>Recently updated</h2></div><Link to="/freelancer/projects">All projects <ArrowRight size={14} /></Link></div>
      {assigned.loading || assigned.error
        ? <ProjectList projects={[]} role="freelancer" loading={assigned.loading} error={assigned.error} emptyTitle="" emptyDescription="" />
        : active.length
          ? <div className="project-list">{active.slice(0, 5).map((project) => <ProjectCard key={project.id} project={project} role="freelancer" />)}</div>
          : <EmptyState icon={FolderKanban} title="Your project list is ready" description="Accepted client requests will appear here with the original request, evidence, and a technical brief." action={<Link className="role-quiet-button" to="/freelancer/requests">Review project requests <ArrowRight size={14} /></Link>} />}
      <section className="inbox-preview">
        <div className="role-section-title"><div><p className="role-eyebrow">CLIENT FEEDBACK</p><h2>Your reviews</h2></div></div>
        <FreelancerReviewList freelancerId={user.uid} compact />
      </section>
      <span className="sr-only">{awaiting} projects need clarification</span>
    </main>
  )
}

function FreelancerRequests() {
  const { projects, loading, error } = useProjectList(watchBrowseProjects, 'open')
  return (
    <main className="role-content">
      <PageHeader eyebrow="PUBLIC PROJECT BOARD" title="Browse projects" description="Every open project is visible to signed-in freelancers. Review the brief, budget and client answers before you bid." />
      <ProjectList projects={projects} role="freelancer" loading={loading} error={error} emptyTitle="No open projects right now" emptyDescription="New client projects will appear here as soon as they publish their brief and budget." />
    </main>
  )
}

function FreelancerBidsPage({ user }) {
  const { bids, loading, error } = useBidList(watchFreelancerBids, user.uid)
  return (
    <main className="role-content">
      <PageHeader eyebrow="YOUR OFFERS" title="My proposals" description="Track the timelines, quotes and experience you have sent to clients." />
      {loading ? <div className="role-loading"><span className="spinner dark" /> Loading proposals…</div>
        : error ? <div className="role-error">{error}</div>
          : bids.length ? <div className="my-bid-list">{bids.map((bid) => <article className="my-bid-row" key={bid.id}>
            <div><strong>{bid.projectTitle}</strong><small>{bid.clientName} · {bid.timelineDays} days · {bid.experience}</small></div>
            <span>{formatMoney(bid.quoteAmount, bid.currency)}</span>
            <i className={`proposal-status ${bid.status === 'accepted' ? 'accepted' : ''}`}>{bid.status === 'accepted' ? 'Selected' : bid.status === 'rejected' ? 'Not selected' : 'Submitted'}</i>
            {bid.status !== 'rejected' && <Link className="role-quiet-button" to={`/freelancer/projects/${bid.projectId}`}>Open project <ArrowRight size={13} /></Link>}
          </article>)}</div>
            : <EmptyState icon={Award} title="No proposals sent" description="Browse open projects and make a thoughtful offer with your price, timeline and experience." action={<Link className="role-primary-button" to="/freelancer/requests">Browse projects <ArrowRight size={14} /></Link>} />}
    </main>
  )
}

function FreelancerProjects({ user }) {
  const { projects, loading, error } = useProjectList(watchFreelancerProjects, user.uid)
  return (
    <main className="role-content">
      <PageHeader eyebrow="YOUR WORK" title="My projects" description="Projects whose clients selected your proposal." />
      <ProjectList projects={projects} role="freelancer" loading={loading} error={error} emptyTitle="No projects assigned yet" emptyDescription="When a client chooses your proposal, the project will appear here." />
    </main>
  )
}

function FreelancerClients({ user }) {
  const { projects, loading, error } = useProjectList(watchFreelancerProjects, user.uid)
  const clients = useMemo(() => {
    const unique = new Map()
    projects.forEach((project) => {
      if (project.clientId && !unique.has(project.clientId)) unique.set(project.clientId, project)
    })
    return [...unique.values()]
  }, [projects])
  return (
    <main className="role-content">
      <PageHeader eyebrow="PEOPLE YOU WORK WITH" title="Clients" description="Clients are added when you accept one of their project requests." />
      {loading ? <div className="role-loading"><span className="spinner dark" /> Loading clients…</div> : error ? <div className="role-error">{error}</div> : clients.length
        ? <div className="client-list">{clients.map((project) => <Link className="client-list-row" key={project.clientId} to={`/freelancer/projects/${project.id}`}><span className="role-avatar">{(project.clientName || project.clientEmail || 'C').slice(0, 1).toUpperCase()}</span><div><strong>{project.clientName || project.clientEmail}</strong><small>{project.title}</small></div><ArrowRight size={15} /></Link>)}</div>
        : <EmptyState icon={Users} title="Your client list starts with a project" description="Once you accept a client request, you’ll find their related project here." />}
    </main>
  )
}

function ProjectConversation({ user, role }) {
  const { projectId } = useParams()
  const { project, loading, error } = useProjectRecord(projectId)
  if (loading || error || !project) return <ProjectLoading loading={loading} error={error} />
  const allowed = project.clientId === user.uid || project.freelancerId === user.uid
  if (!allowed) return <main className="role-content"><EmptyState icon={ShieldCheck} title="Conversation unavailable" description="Only the client and accepted freelancer can access this project conversation." /></main>
  if (!project.freelancerId) return <main className="role-content"><PageHeader eyebrow="PROJECT CONVERSATION" title={project.title} description="Human conversation is separate from the AI clarification questions in your brief." /><ProjectTabBar role={role} projectId={project.id} current="messages" /><EmptyState icon={MessageCircle} title="Conversation opens when a freelancer accepts" description="Your AI clarification questions stay in the brief. Human messages will appear here once a freelancer joins the project." /></main>
  return <MessageThread project={project} user={user} role={role} />
}

function MessageThread({ project, user, role }) {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')

  useEffect(() => {
    return watchProjectMessages(project.id, (items) => {
      setMessages(items)
      setLoading(false)
      setError('')
    }, (reason) => {
      setError(reason.message || 'Could not load messages.')
      setLoading(false)
    })
  }, [project.id, project.freelancerId])

  const send = async (event) => {
    event.preventDefault()
    if (!body.trim()) return
    setSending(true)
    setSendError('')
    try {
      await sendProjectMessage(project.id, user, body)
      setBody('')
    } catch (reason) {
      setSendError(reason.message || 'Could not send this message.')
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="role-content message-page">
      <Link className="back-link" to={`/${role}/projects/${project.id}`}><ArrowLeft size={15} /> Back to project</Link>
      <PageHeader eyebrow="PROJECT CONVERSATION" title={project.title} description={role === 'client' ? `A conversation with ${project.freelancerEmail || 'your freelancer'}.` : `A conversation with ${project.clientName || project.clientEmail}.`} />
      <ProjectTabBar role={role} projectId={project.id} current="messages" />
      {!project.freelancerId
        ? <EmptyState icon={MessageCircle} title="Conversation opens when a freelancer accepts" description="Your AI clarification questions stay in the brief. Human messages will appear here once a freelancer joins the project." />
        : <section className="conversation-card">
          <div className="conversation-context"><span><MessageCircle size={16} /></span><div><strong>{role === 'client' ? project.freelancerEmail : project.clientName || project.clientEmail}</strong><small>{project.title} · human conversation</small></div></div>
          <div className="conversation-messages">
            {loading ? <div className="role-loading"><span className="spinner dark" /> Loading conversation…</div>
              : error ? <div className="role-error">{error}</div>
                : !messages.length ? <EmptyState icon={MessageCircle} title="Start the conversation" description="Ask a question, share an update, or agree on what happens next." />
                  : messages.map((message) => <article className={message.senderId === user.uid ? 'chat-message own-message' : 'chat-message'} key={message.id}><div><strong>{message.senderName}</strong><span>{message.createdAt?.toDate ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric' }).format(message.createdAt.toDate()) : 'Sending…'}</span></div><p>{message.body}</p></article>)}
          </div>
          <form className="message-compose" onSubmit={send}><textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={5000} placeholder="Write a message about this project…" /><div><small>{sendError}</small><button className="role-primary-button" type="submit" disabled={!body.trim() || sending}>{sending ? 'Sending…' : 'Send message'} <Send size={14} /></button></div></form>
        </section>}
      {sendError && <p className="role-error">{sendError}</p>}
    </main>
  )
}

function FreelancerProjectPage({ user }) {
  const { projectId } = useParams()
  const { project, loading, error } = useProjectRecord(projectId)
  const { bid: myBid, loading: bidLoading, error: bidError } = useFreelancerBid(projectId, user.uid)
  const [markingReady, setMarkingReady] = useState(false)
  const [actionError, setActionError] = useState('')

  if (loading || error || !project) return <ProjectLoading loading={loading} error={error} />
  const assigned = project.freelancerId === user.uid
  const isOpen = project.status === 'open_for_bids'
  if (!isOpen && !assigned) return <main className="role-content"><EmptyState icon={ShieldCheck} title="This project is no longer open" description={myBid?.status === 'rejected' ? 'The client selected another freelancer. You can see this proposal under My proposals.' : 'Only the chosen freelancer and client can continue viewing a closed project.'} action={<Link className="role-quiet-button" to="/freelancer/bids">View my proposals <ArrowRight size={14} /></Link>} /></main>

  const markReady = async () => {
    setMarkingReady(true)
    setActionError('')
    try {
      await requestProjectReview(project.id)
    } catch (reason) {
      setActionError(reason.message || 'Could not update the project status.')
    } finally {
      setMarkingReady(false)
    }
  }

  return (
    <main className="role-content project-content">
      <Link className="back-link" to={assigned ? '/freelancer/projects' : '/freelancer/requests'}><ArrowLeft size={15} /> {assigned ? 'My projects' : 'Browse projects'}</Link>
      <PageHeader eyebrow={assigned ? 'YOUR PROJECT' : 'PUBLIC PROJECT · OPEN TO PROPOSALS'} title={project.title} description={`Posted by ${project.clientName || 'Client'}`} action={<StatusBadge status={project.status} />} />
      {assigned && <ProjectTabBar role="freelancer" projectId={project.id} current="brief" />}
      <section className="freelancer-project-grid">
        <div className="freelancer-project-main">
          <section className="source-request-card"><div><p className="role-eyebrow">ORIGINAL CLIENT REQUEST · SOURCE OF TRUTH</p><p className="source-request-text">{project.sourceText}</p></div></section>
          <ClientAnswers project={project} />
          <AnalysisSections project={project} role="freelancer" />
          <div className="freelancer-deliverables">
            <div className="role-section-title"><div><p className="role-eyebrow">SCOPE CHECK</p><h2>Deliverables</h2></div><span>{(project.deliverables || []).filter((item) => item.completed).length}/{(project.deliverables || []).length} done</span></div>
            {(project.deliverables || []).map((item, index) => <label className="freelancer-deliverable" key={item.id || item.text}><input type="checkbox" checked={Boolean(item.completed)} disabled={!assigned} onChange={(event) => updateProject(project.id, { deliverables: project.deliverables.map((entry, itemIndex) => itemIndex === index ? { ...entry, completed: event.target.checked } : entry) }).catch((reason) => setActionError(reason.message || 'Could not update the checklist.'))} /><span>{item.text}</span><i className={`deliverable-tag ${item.status}`}>{item.status}</i></label>)}
          </div>
          <BriefEditor key={project.id} project={project} canEdit={assigned} />
        </div>
        <aside className="freelancer-project-aside">
          <section className="aside-panel"><p className="role-eyebrow">CLIENT</p><strong>{project.clientName || 'Client'}</strong><StatusBadge status={project.status} /></section>
          {project.budget && <section className="aside-panel"><p className="role-eyebrow">CLIENT BUDGET</p><strong>{formatMoney(project.budget.min, project.budget.currency)} – {formatMoney(project.budget.max, project.budget.currency)}</strong></section>}
          {isOpen && (bidLoading
            ? <div className="role-loading"><span className="spinner dark" /> Checking your proposal…</div>
            : <BidForm key={myBid?.updatedAt?.toMillis?.() || 'new'} project={project} user={user} existingBid={myBid} />)}
          {assigned && project.status === 'in_progress' && <section className="accept-panel"><h3>Work complete?</h3><p>Let the client know it is ready. They can review the project and rate your work.</p><button className="role-primary-button" onClick={markReady} disabled={markingReady}>{markingReady ? 'Updating…' : 'Mark ready for review'} <CheckCircle2 size={14} /></button></section>}
          {assigned && project.status === 'awaiting_client_review' && <div className="completed-project-note"><Timer size={15} /> Waiting for the client to review and rate the work.</div>}
          {assigned && project.status === 'completed' && <FreelancerReviewList freelancerId={user.uid} compact />}
          {assigned && <Link className="role-secondary-button" to={`/freelancer/projects/${project.id}/messages`}><MessageCircle size={15} /> Message client <ArrowRight size={14} /></Link>}
        </aside>
      </section>
      {bidError && <p className="role-error">{bidError}</p>}
      {actionError && <p className="role-error">{actionError}</p>}
    </main>
  )
}

function SettingsPage({ role, user, onSignOut }) {
  return (
    <main className="role-content">
      <PageHeader eyebrow="YOUR ACCOUNT" title="Settings" description="Manage the account and workspace you’re using." />
      <section className="settings-card"><div className="settings-person"><span className="role-avatar">{(user.displayName || user.email || 'B').slice(0, 1).toUpperCase()}</span><div><strong>{user.displayName || 'BriefReady member'}</strong><small>{user.email}</small></div></div><div className="settings-row"><span>Workspace type</span><strong>{role === 'client' ? 'Client' : 'Freelancer'}</strong></div><div className="settings-row"><span>Account</span><strong>Firebase Authentication</strong></div><button className="role-secondary-button" onClick={onSignOut}><LogOut size={15} /> Sign out</button></section>
    </main>
  )
}

function FreelancerMessages({ user }) {
  const { projects, loading, error } = useProjectList(watchFreelancerProjects, user.uid)
  const navigable = projects.filter((item) => item.freelancerId)
  if (loading || error) return <main className="role-content"><div className={error ? 'role-error' : 'role-loading'}>{error || 'Loading conversations…'}</div></main>
  return (
    <main className="role-content">
      <PageHeader eyebrow="HUMAN CONVERSATIONS" title="Messages" description="Project conversations with clients—separate from BriefReady’s AI clarification prompts." />
      {navigable.length
        ? <div className="project-list">{navigable.map((project) => <Link className="project-card" key={project.id} to={`/freelancer/projects/${project.id}/messages`}><div className="project-card-main"><div className="project-card-icon"><MessageCircle size={16} /></div><div className="project-card-copy"><strong>{project.clientName || project.clientEmail}</strong><p>{project.title}</p></div></div><ArrowRight size={16} /></Link>)}</div>
        : <EmptyState icon={MessageCircle} title="No conversations yet" description="A project conversation becomes available after you accept a client’s request." action={<Link className="role-quiet-button" to="/freelancer/requests">View project requests <ArrowRight size={14} /></Link>} />}
    </main>
  )
}

function WorkspaceRoutes({ role, user, onSignOut }) {
  const home = role === 'client' ? '/client/dashboard' : '/freelancer/dashboard'
  return (
    <RoleFrame role={role} user={user} onSignOut={onSignOut}>
      <Routes>
        {role === 'client' ? <>
          <Route path="dashboard" element={<ClientDashboard user={user} />} />
          <Route path="projects" element={<ClientProjects user={user} />} />
          <Route path="bids" element={<ClientBidsPage user={user} />} />
          <Route path="projects/new" element={<NewClientProject user={user} />} />
          <Route path="projects/:projectId" element={<ClientProjectPage user={user} />} />
          <Route path="projects/:projectId/messages" element={<ProjectConversation user={user} role="client" />} />
          <Route path="settings" element={<SettingsPage role={role} user={user} onSignOut={onSignOut} />} />
        </> : <>
          <Route path="dashboard" element={<FreelancerDashboard user={user} />} />
          <Route path="projects" element={<FreelancerProjects user={user} />} />
          <Route path="requests" element={<FreelancerRequests />} />
          <Route path="bids" element={<FreelancerBidsPage user={user} />} />
          <Route path="clients" element={<FreelancerClients user={user} />} />
          <Route path="projects/:projectId" element={<FreelancerProjectPage user={user} />} />
          <Route path="projects/:projectId/messages" element={<ProjectConversation user={user} role="freelancer" />} />
          <Route path="messages" element={<FreelancerMessages user={user} />} />
          <Route path="settings" element={<SettingsPage role={role} user={user} onSignOut={onSignOut} />} />
        </>}
        <Route path="*" element={<Navigate to={home} replace />} />
      </Routes>
    </RoleFrame>
  )
}

export default function RoleWorkspace({ role, user, onSignOut }) {
  return <WorkspaceRoutes role={role} user={user} onSignOut={onSignOut} />
}
