import {
  ArrowDownRight,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleHelp,
  FileCheck2,
  FileText,
  MessageCircleQuestion,
  ScanSearch,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

const COPYRIGHT_YEAR = new Date().getFullYear()

function Logo({ onClick }) {
  return (
    <button className="brand" onClick={onClick} aria-label="BriefReady home">
      <span className="brand-mark"><FileCheck2 size={18} /></span>
      <span>BriefReady</span>
    </button>
  )
}

const steps = [
  { number: '01', icon: FileText, title: 'Bring the real request', text: 'Start with the message you already have. A chat, an email, a voice-note transcript — rough is fine.' },
  { number: '02', icon: ScanSearch, title: 'See what it actually says', text: 'Separate evidence-backed commitments from fuzzy language and decisions nobody has made yet.' },
  { number: '03', icon: MessageCircleQuestion, title: 'Agree before you begin', text: 'Ask better follow-up questions, shape a brief together and start with fewer surprises.' },
]

export default function Landing({ onStart }) {
  return (
    <main className="marketing">
      <nav className="marketing-nav">
        <div className="nav-inner">
          <div className="brand-link"><Logo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} /></div>
          <div className="nav-links">
            <a href="#how-it-works">How it works</a>
            <a href="#for-who">Who it’s for</a>
            <a href="#why-briefready">Why BriefReady</a>
          </div>
          <div className="nav-actions">
            <button className="nav-login" onClick={onStart}>Log in</button>
            <button className="nav-cta" onClick={onStart}>Get started <ArrowRight size={15} /></button>
          </div>
        </div>
      </nav>

      <section className="marketing-hero" id="top">
        <div className="hero-atmosphere" aria-hidden="true">
          <div className="atmosphere-layer layer-one" />
          <div className="atmosphere-layer layer-two" />
        </div>
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="hero-label"><span /> A clearer start to every project</div>
            <h1>Good work starts with <em>getting it clear.</em></h1>
            <p className="hero-description">Turn a half-formed client message into a thoughtful, usable project brief — with the original words and the unanswered questions still in view.</p>
            <div className="hero-actions">
              <button className="hero-cta" onClick={onStart}>Make your first brief <ArrowRight size={17} /></button>
              <a className="hero-text-link" href="#how-it-works">See how it works <ArrowDownRight size={16} /></a>
            </div>
            <div className="hero-footnote"><ShieldCheck size={15} /> No saved client messages. No guessing dressed up as fact.</div>
          </div>

          <div className="hero-visual" aria-label="Preview of a BriefReady project analysis">
            <div className="visual-decoration visual-decoration-a" />
            <div className="visual-decoration visual-decoration-b" />
            <div className="analysis-preview">
              <div className="preview-toolbar">
                <div className="preview-brand-dot"><FileCheck2 size={13} /></div>
                <div><b>Website refresh</b><small>Project clarity · Just now</small></div>
                <span className="preview-ready"><i /> READY TO REVIEW</span>
              </div>
              <div className="preview-body">
                <div className="preview-source">
                  <small>CLIENT MESSAGE</small>
                  <p>“We need a modern site, something simple, with a way for customers to book…”</p>
                </div>
                <div className="preview-findings">
                  <div className="finding-row evidence-row"><CheckCircle2 size={15} /><span><b>Booking form</b><small>Explicitly requested · source quote attached</small></span><i>CONFIRMED</i></div>
                  <div className="finding-row unclear-row"><CircleHelp size={15} /><span><b>“Modern” design</b><small>Needs examples or a design direction</small></span><i>UNCLEAR</i></div>
                  <div className="finding-row missing-row"><span className="missing-mark">–</span><span><b>Number of pages</b><small>Not mentioned in the request</small></span><i>MISSING</i></div>
                </div>
                <div className="preview-bottom"><span><span className="preview-mini-check"><Check size={11} /></span> Evidence stays connected to the words</span><span>01 / 03</span></div>
              </div>
            </div>
            <div className="floating-note"><span className="floating-icon"><MessageCircleQuestion size={15} /></span><span><b>Ask with confidence</b><small>Questions grounded in the brief</small></span></div>
          </div>
        </div>
        <div className="hero-edge">
          <span>MADE FOR PEOPLE WHO DO THE WORK</span>
          <div><span>Freelancers</span><i /> <span>Small studios</span><i /> <span>Thoughtful clients</span><i /> <span>Independent teams</span></div>
        </div>
      </section>

      <section className="problem-section marketing-section" id="why-briefready">
        <div className="section-wrap problem-grid">
          <div className="section-copy">
            <p className="section-kicker">THE SPACE BETWEEN “SURE” AND “START”</p>
            <h2>“Make it simple” isn’t a project plan.</h2>
            <p>Most projects don’t get messy because people don’t care. They get messy because everyone fills the gaps differently.</p>
            <p>BriefReady slows that moment down just enough to make the assumptions visible — before they turn into rework.</p>
            <button className="quiet-link" onClick={onStart}>Bring a request to life <ArrowRight size={15} /></button>
          </div>
          <div className="contrast-card">
            <div className="contrast-side raw">
              <div className="contrast-caption"><span className="caption-dot" /> THE MESSAGE</div>
              <blockquote>“A nice, modern site with all the usual stuff. Ideally soon.”</blockquote>
              <div className="raw-signoff">— from your inbox, probably</div>
            </div>
            <div className="contrast-arrow"><ArrowRight size={18} /></div>
            <div className="contrast-side clear">
              <div className="contrast-caption"><span className="caption-dot" /> A BETTER START</div>
              <div className="clear-line"><CheckCircle2 size={15} /><span>What’s explicitly in scope</span></div>
              <div className="clear-line"><CircleHelp size={15} /><span>What “modern” means to them</span></div>
              <div className="clear-line"><MessageCircleQuestion size={15} /><span>What to ask before estimating</span></div>
              <div className="clear-signoff">Same request. Shared understanding.</div>
            </div>
          </div>
        </div>
      </section>

      <section className="how-section marketing-section" id="how-it-works">
        <div className="section-wrap">
          <div className="center-heading">
            <p className="section-kicker">A LITTLE CLARITY GOES A LONG WAY</p>
            <h2>One small step before the big work.</h2>
            <p>Keep the original context. Make the unknowns easy to talk about. Leave with something you can actually use.</p>
          </div>
          <div className="step-grid">
            {steps.map(({ number, icon: Icon, title, text }) => (
              <article className="step-card" key={number}>
                <div className="step-card-top"><span>{number}</span><Icon size={20} /></div>
                <h3>{title}</h3>
                <p>{text}</p>
                <div className="step-rule" />
              </article>
            ))}
          </div>
          <div className="how-bottom-note"><span className="tiny-spark"><Sparkles size={14} /></span> AI helps organise the conversation. You stay in charge of the scope.</div>
        </div>
      </section>

      <section className="use-section marketing-section" id="for-who">
        <div className="section-wrap">
          <div className="use-heading">
            <div><p className="section-kicker">BETTER CONVERSATIONS, BOTH SIDES</p><h2>Made for the people<br />on either side of the brief.</h2></div>
            <p>A shared starting point, whether you’re planning the work or asking someone to do it.</p>
          </div>
          <div className="use-grid">
            <article className="use-card freelancer-card">
              <div className="use-card-icon"><BriefcaseBusinessIcon /></div>
              <p className="use-label">FOR FREELANCERS & STUDIOS</p>
              <h3>Protect the work<br />before it begins.</h3>
              <p>Understand what a client means, surface the open decisions and get a cleaner foundation for your estimate.</p>
              <button onClick={onStart}>I’m a freelancer <ArrowRight size={15} /></button>
              <div className="use-illustration freelancer-illustration"><span>scope</span><i /><span>questions</span><i /><span>agreement</span></div>
            </article>
            <article className="use-card client-card">
              <div className="use-card-icon"><ClientsIcon /></div>
              <p className="use-label">FOR CLIENTS & PROJECT OWNERS</p>
              <h3>Get the idea out<br />of your head.</h3>
              <p>Share the rough version first. Turn what you have in mind into a brief a collaborator can respond to.</p>
              <button onClick={onStart}>I’m a client <ArrowRight size={15} /></button>
              <div className="use-illustration client-illustration"><span className="client-note">the idea</span><span className="client-line" /><span className="client-note second">a clear first step</span></div>
            </article>
          </div>
        </div>
      </section>

      <section className="principles-section marketing-section">
        <div className="section-wrap principles-grid">
          <div>
            <p className="section-kicker">BUILT AROUND TRUST, NOT MAGIC</p>
            <h2>Useful AI should show its work.</h2>
            <p className="principles-intro">BriefReady is designed to help people make decisions — not make them on their behalf.</p>
          </div>
          <div className="principle-list">
            <article><span>01</span><div><h3>Evidence over invention</h3><p>Confirmed requirements stay tied to exact words from the source.</p></div></article>
            <article><span>02</span><div><h3>Unclear isn’t the same as missing</h3><p>We keep vague details separate from things that were never mentioned.</p></div></article>
            <article><span>03</span><div><h3>Your brief stays yours</h3><p>Edit the output, challenge a suggestion and decide what belongs in the final scope.</p></div></article>
          </div>
        </div>
      </section>

      <section className="closing-section">
        <div className="closing-texture" aria-hidden="true" />
        <div className="closing-content">
          <p className="section-kicker">START WITH WHAT YOU KNOW</p>
          <h2>Make room for a better<br />project conversation.</h2>
          <p>Bring the rough message. Leave with a clearer next step.</p>
          <button className="closing-cta" onClick={onStart}>Create your first brief <ArrowRight size={16} /></button>
          <small>For freelancers, clients and everyone building together.</small>
        </div>
      </section>

      <footer className="marketing-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <Logo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
            <p>From vague requests to<br />project-ready briefs.</p>
          </div>
          <div className="footer-links">
            <div><b>EXPLORE</b><a href="#how-it-works">How it works</a><a href="#for-who">Who it’s for</a></div>
            <div><b>GET STARTED</b><button onClick={onStart}>Create a brief</button><button onClick={onStart}>Sign in</button></div>
            <div><b>OUR APPROACH</b><a href="#why-briefready">Evidence first</a><a href="#for-who">Built for both sides</a></div>
          </div>
        </div>
        <div className="footer-bottom"><span>© {COPYRIGHT_YEAR} BriefReady</span><span>Clear scope. Better work.</span></div>
      </footer>
    </main>
  )
}

function BriefcaseBusinessIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></svg>
}

function ClientsIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5.2a3.5 3.5 0 0 1 0 6.8M18 14a5.5 5.5 0 0 1 3.5 5.2" /></svg>
}
