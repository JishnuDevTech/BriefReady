import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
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
  acceptProject,
  createProject,
  sendProjectMessage,
  updateProject,
  watchClientProjects,
  watchFreelancerProjects,
  watchInvitedProjects,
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

function StatusBadge({ status }) {
  const label = {
    draft: 'Draft',
    brief_in_progress: 'Brief in progress',
    awaiting_clarification: 'Awaiting clarification',
    shared: 'Shared with freelancer',
    in_discussion: 'In discussion',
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
          <p>{role === 'client' ? 'Your project brief' : `Client: ${project.clientName || project.clientEmail}`}</p>
        </div>
      </div>
      <div className="project-card-meta"><StatusBadge status={project.status} /><span>{projectDate(project)}</span></div>
      {!compact && <ArrowRight className="project-card-arrow" size={16} />}
    </Link>
  )
}

function RoleFrame({ role, user, onSignOut, children }) {
  const clientLinks = [
    { to: '/client/dashboard', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/client/projects', label: 'My projects', icon: FolderKanban },
  ]
  const freelancerLinks = [
    { to: '/freelancer/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/freelancer/projects', label: 'Projects', icon: FolderKanban },
    { to: '/freelancer/requests', label: 'Project requests', icon: Inbox },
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
        <div className="role-safety-note"><ShieldCheck size={15} /><span>Your projects are only visible to their participants.</span></div>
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
      <div className="client-help-note"><Sparkles size={16} /><span><strong>Not sure where to begin?</strong> Just describe the outcome you want. We’ll help you work out what to ask next.</span></div>
      <span className="sr-only">{activeCount} active projects</span>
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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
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
      const analysis = await response.json()
      const projectId = await createProject(user, analysis)
      navigate(`/client/projects/${projectId}`)
    } catch (reason) {
      setError(reason.message === 'Failed to fetch'
        ? 'Could not reach the analysis service. Your project description is still here—please try again.'
        : reason.message || 'Could not create the project. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="role-content narrow-content">
      <Link className="back-link" to="/client/dashboard"><ArrowLeft size={15} /> Back to your projects</Link>
      <PageHeader eyebrow="NEW PROJECT · 1 OF 2" title="Tell us what you want to build." description="Write naturally, as if you were explaining it to a friend. Rough ideas are welcome." />
      <form className="client-intake-card" onSubmit={submit}>
        <label htmlFor="project-description">What do you have in mind?</label>
        <p>What should this help you do? Who is it for? Add any details you already know, even if they’re incomplete.</p>
        <textarea id="project-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={50000} placeholder="For example: I run a small restaurant and want a website where people can see our menu and book a table…" required />
        <div className="intake-footer"><span>{description.length.toLocaleString()} / 50,000</span><span><ShieldCheck size={13} /> Your message is used to prepare this brief.</span></div>
        {error && <div className="role-error">{error}</div>}
        <button className="role-primary-button" type="submit" disabled={loading || description.trim().length < 10}>
          {loading ? <><span className="spinner" /> Making sense of your idea…</> : <>Help me shape this <ArrowRight size={16} /></>}
        </button>
        {!loading && <small className="intake-privacy">We’ll show what was explicitly said and what still needs your decision before anything is shared.</small>}
      </form>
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

function ClientProjectPage({ user }) {
  const { projectId } = useParams()
  const { project, loading, error } = useProjectRecord(projectId)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteNotice, setInviteNotice] = useState('')
  const [inviteError, setInviteError] = useState('')
  const [savingInvite, setSavingInvite] = useState(false)

  if (loading || error || !project) return <ProjectLoading loading={loading} error={error} />
  const isOwner = project.clientId === user.uid
  if (!isOwner) return <main className="role-content"><EmptyState title="This project is private" description="Only its client and assigned freelancer can view it." /></main>

  const share = async (event) => {
    event.preventDefault()
    setSavingInvite(true)
    setInviteError('')
    setInviteNotice('')
    try {
      await updateProject(project.id, {
        invitedEmail: inviteEmail.trim().toLowerCase(),
        status: 'shared',
      })
      setInviteNotice('Brief shared. The invited freelancer can find it in their Project Requests inbox.')
      setInviteEmail('')
    } catch (reason) {
      setInviteError(reason.message || 'Could not share the brief. Check the email and try again.')
    } finally {
      setSavingInvite(false)
    }
  }

  return (
    <main className="role-content project-content">
      <Link className="back-link" to="/client/projects"><ArrowLeft size={15} /> My projects</Link>
      <PageHeader eyebrow="YOUR PROJECT · CLIENT VIEW" title={project.title} description="Review what we understood. Your words remain the source of truth." action={<StatusBadge status={project.status} />} />
      <ProjectTabBar role="client" projectId={project.id} current="brief" />
      <section className="source-request-card"><div><p className="role-eyebrow">YOUR ORIGINAL IDEA</p><p className="source-request-text">{project.sourceText}</p></div></section>
      <DiscoveryCard project={project} />
      <AnalysisSections project={project} role="client" />
      <BriefEditor key={project.id} project={project} canEdit />
      <section className="share-card">
        <div className="share-card-heading"><span><Users size={17} /></span><div><p className="role-eyebrow">READY TO DISCUSS</p><h3>Share your brief with a freelancer</h3></div></div>
        {project.status === 'in_discussion' && project.freelancerEmail
          ? <p className="shared-state"><CheckCircle2 size={16} /> In discussion with {project.freelancerEmail}</p>
          : <form onSubmit={share}><label htmlFor="freelancer-email">Freelancer’s email address</label><div className="share-input-row"><input id="freelancer-email" type="email" required value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="name@example.com" /><button className="role-primary-button" type="submit" disabled={savingInvite || !inviteEmail.trim()}>{savingInvite ? 'Sharing…' : 'Share brief'} <ArrowRight size={14} /></button></div><small>They’ll need a BriefReady freelancer account using this email to accept the request.</small></form>}
        {inviteNotice && <p className="save-notice"><CheckCircle2 size={14} /> {inviteNotice}</p>}
        {inviteError && <p className="role-error">{inviteError}</p>}
      </section>
      {project.freelancerId && <Link className="role-secondary-button conversation-link" to={`/client/projects/${project.id}/messages`}><MessageCircle size={15} /> Open project conversation <ArrowRight size={14} /></Link>}
    </main>
  )
}

function FreelancerDashboard({ user }) {
  const assigned = useProjectList(watchFreelancerProjects, user.uid)
  const invites = useProjectList(watchInvitedProjects, user.email?.toLowerCase())
  const active = assigned.projects.filter((project) => project.status !== 'completed')
  const awaiting = assigned.projects.filter((project) => project.status === 'awaiting_clarification').length
  return (
    <main className="role-content">
      <PageHeader eyebrow="FREELANCER WORKSPACE" title={`Good to see you${user.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}.`} description="A clear view of your projects and the requests waiting for review." action={<Link className="role-primary-button" to="/freelancer/requests"><Inbox size={15} /> Open request inbox</Link>} />
      <div className="freelancer-metrics">
        <div><span>Active projects</span><strong>{assigned.loading ? '—' : active.length}</strong><small>Assigned to you</small></div>
        <div><span>New requests</span><strong>{invites.loading ? '—' : invites.projects.length}</strong><small>Shared for your review</small></div>
        <div><span>Awaiting clarification</span><strong>{assigned.loading ? '—' : awaiting}</strong><small>Need a client response</small></div>
      </div>
      <div className="role-section-title"><div><p className="role-eyebrow">YOUR WORK</p><h2>Recently updated</h2></div><Link to="/freelancer/projects">All projects <ArrowRight size={14} /></Link></div>
      {assigned.loading || assigned.error
        ? <ProjectList projects={[]} role="freelancer" loading={assigned.loading} error={assigned.error} emptyTitle="" emptyDescription="" />
        : active.length
          ? <div className="project-list">{active.slice(0, 5).map((project) => <ProjectCard key={project.id} project={project} role="freelancer" />)}</div>
          : <EmptyState icon={FolderKanban} title="Your project list is ready" description="Accepted client requests will appear here with the original request, evidence, and a technical brief." action={<Link className="role-quiet-button" to="/freelancer/requests">Review project requests <ArrowRight size={14} /></Link>} />}
      <section className="inbox-preview">
        <div className="role-section-title"><div><p className="role-eyebrow">INBOX</p><h2>Requests to review</h2></div><Link to="/freelancer/requests">Open inbox <ArrowRight size={14} /></Link></div>
        <ProjectList projects={invites.projects.slice(0, 3)} role="freelancer" loading={invites.loading} error={invites.error} emptyTitle="No new project requests" emptyDescription="When a client shares a brief with your account email, it will appear here." />
      </section>
      <span className="sr-only">{awaiting} briefs await clarification</span>
    </main>
  )
}

function FreelancerRequests({ user }) {
  const { projects, loading, error } = useProjectList(watchInvitedProjects, user.email?.toLowerCase())
  return (
    <main className="role-content">
      <PageHeader eyebrow="PROJECT REQUESTS" title="Requests inbox" description="Review the client’s brief and original words before deciding whether to take the conversation forward." />
      <ProjectList projects={projects} role="freelancer" loading={loading} error={error} emptyTitle="Your inbox is clear" emptyDescription="Project requests shared with your account email will appear here. Open a brief to see its evidence, open questions, and client expectations." />
    </main>
  )
}

function FreelancerProjects({ user }) {
  const { projects, loading, error } = useProjectList(watchFreelancerProjects, user.uid)
  return (
    <main className="role-content">
      <PageHeader eyebrow="YOUR WORK" title="Projects" description="Accepted client briefs and the questions still to resolve." />
      <ProjectList projects={projects} role="freelancer" loading={loading} error={error} emptyTitle="No active projects yet" emptyDescription="When you accept a shared client request, the project workspace will appear here." />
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
  const [accepting, setAccepting] = useState(false)
  const [acceptError, setAcceptError] = useState('')

  if (loading || error || !project) return <ProjectLoading loading={loading} error={error} />
  const invited = project.invitedEmail?.toLowerCase() === user.email?.toLowerCase() && project.status === 'shared' && !project.freelancerId
  const assigned = project.freelancerId === user.uid
  if (!invited && !assigned) return <main className="role-content"><EmptyState icon={ShieldCheck} title="This request is not assigned to you" description="Only the invited freelancer or assigned project participants can view this project." /></main>

  const accept = async () => {
    setAccepting(true)
    setAcceptError('')
    try {
      await acceptProject(project.id, user)
    } catch (reason) {
      setAcceptError(reason.message || 'Could not accept the request. It may have already been assigned.')
    } finally {
      setAccepting(false)
    }
  }

  return (
    <main className="role-content project-content">
      <Link className="back-link" to={assigned ? '/freelancer/projects' : '/freelancer/requests'}><ArrowLeft size={15} /> {assigned ? 'Projects' : 'Request inbox'}</Link>
      <PageHeader eyebrow={assigned ? 'PROJECT WORKSPACE' : 'INCOMING REQUEST'} title={project.title} description={`Client: ${project.clientName || project.clientEmail}`} action={<StatusBadge status={project.status} />} />
      <ProjectTabBar role="freelancer" projectId={project.id} current="brief" />
      <section className="freelancer-project-grid">
        <div className="freelancer-project-main">
          <section className="source-request-card"><div><p className="role-eyebrow">ORIGINAL CLIENT REQUEST · SOURCE OF TRUTH</p><p className="source-request-text">{project.sourceText}</p></div></section>
          <ClientAnswers project={project} />
          <AnalysisSections project={project} role="freelancer" />
          <div className="freelancer-deliverables">
            <div className="role-section-title"><div><p className="role-eyebrow">SCOPE CHECK</p><h2>Deliverables</h2></div><span>{(project.deliverables || []).filter((item) => item.completed).length}/{(project.deliverables || []).length} done</span></div>
            {(project.deliverables || []).map((item, index) => <label className="freelancer-deliverable" key={item.id || item.text}><input type="checkbox" checked={Boolean(item.completed)} disabled={!assigned} onChange={(event) => updateProject(project.id, { deliverables: project.deliverables.map((entry, itemIndex) => itemIndex === index ? { ...entry, completed: event.target.checked } : entry) }).catch((reason) => setAcceptError(reason.message || 'Could not update the checklist.'))} /><span>{item.text}</span><i className={`deliverable-tag ${item.status}`}>{item.status}</i></label>)}
          </div>
          <BriefEditor key={project.id} project={project} canEdit={assigned} />
        </div>
        <aside className="freelancer-project-aside">
          <section className="aside-panel"><p className="role-eyebrow">CLIENT</p><strong>{project.clientName || project.clientEmail}</strong><small>{project.clientEmail}</small><StatusBadge status={project.status} /></section>
          {invited && <section className="accept-panel"><h3>Request a conversation?</h3><p>Accept this request to join the project workspace and open a project-based conversation with the client.</p><button className="role-primary-button" onClick={accept} disabled={accepting}>{accepting ? 'Accepting…' : 'Accept request'} <ArrowRight size={14} /></button>{acceptError && <div className="role-error">{acceptError}</div>}</section>}
          {assigned && <Link className="role-secondary-button" to={`/freelancer/projects/${project.id}/messages`}><MessageCircle size={15} /> Message client <ArrowRight size={14} /></Link>}
        </aside>
      </section>
      {acceptError && <p className="role-error">{acceptError}</p>}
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
          <Route path="projects/new" element={<NewClientProject user={user} />} />
          <Route path="projects/:projectId" element={<ClientProjectPage user={user} />} />
          <Route path="projects/:projectId/messages" element={<ProjectConversation user={user} role="client" />} />
          <Route path="settings" element={<SettingsPage role={role} user={user} onSignOut={onSignOut} />} />
        </> : <>
          <Route path="dashboard" element={<FreelancerDashboard user={user} />} />
          <Route path="projects" element={<FreelancerProjects user={user} />} />
          <Route path="requests" element={<FreelancerRequests user={user} />} />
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
