import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CircleCheck,
  CloudUpload,
  Download,
  FileCheck2,
  FileText,
  Folder,
  GitBranch,
  Headset,
  History,
  Home,
  IndianRupee,
  Info,
  Mail,
  MoreHorizontal,
  Package,
  RefreshCw,
  ScanText,
  ShieldCheck,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react'
import Evidence from './Evidence.jsx'
import Facts from './Facts.jsx'
import Completeness from './Completeness.jsx'
import EmailDraft from './EmailDraft.jsx'
import Timeline from './Timeline.jsx'
import Deadlines from './Deadlines.jsx'
import { SourceViewer } from './Source.jsx'
import { BrandShield } from './Pages.jsx'
import { apiBase } from './api.js'
import { downloadPack } from './pack.js'
import './styles/workspace.css'

const steps = ['Create a case', 'Upload evidence', 'Read documents', 'Evidence timeline',
  'Check & verify', 'Grievance contact', 'Generate complaint', 'Download case pack']
const createSteps = [
  { title: 'Create a case', copy: 'Tell us about the company and the issue.' },
  { Icon: CloudUpload, title: 'Upload evidence', copy: 'Add invoices, chats, screenshots and more.' },
  { Icon: ScanText, title: 'Read documents', copy: 'Extract key facts with Gemma 4.' },
  { Icon: GitBranch, title: 'Evidence timeline', copy: 'Get a date-wise view of events.' },
  { Icon: CircleCheck, title: 'Check & verify', copy: 'Review facts and resolve conflicts.' },
  { Icon: Building2, title: 'Grievance contact', copy: 'Find the right contact and next steps.' },
  { Icon: FileText, title: 'Generate complaint', copy: 'Create a professional draft.' },
  { Icon: Download, title: 'Download case pack', copy: 'Get an indexed PDF with annexures.' },
]
const commonIssues = [
  { label: 'Product not delivered', Icon: Package },
  { label: 'Wrong or damaged item', Icon: ArrowLeftRight },
  { label: 'Refund not received', Icon: IndianRupee },
  { label: 'No response from support', Icon: Headset },
  { label: 'Return not processed', Icon: RefreshCw },
  { label: 'Other issue', Icon: MoreHorizontal },
]
const nextItems = [
  'Upload and analyse your evidence',
  'Extract key details (order ID, amount, dates)',
  'Detect missing proofs and conflicts',
  'Generate a professional complaint & case pack',
]
const uploadChecklist = [
  'Invoice / Bill / Order details',
  'Payment proof (UPI, card, etc.)',
  'Order confirmation email',
  'Customer support chat',
  'Delivery status or product photos',
]
const contacts = [
  { names: ['flipkart', 'flipkart internet pvt ltd'], role: 'Grievance officer', email: 'grievance.officer@flipkart.com', url: 'https://www.flipkart.com/pages/grievance-redressal-mechanism' },
  { names: ['meesho'], role: 'Consumer grievances', email: 'consumergrievances@meesho.com', url: 'https://www.meesho.com/legal/terms-conditions' },
  { names: ['swiggy'], role: 'Customer support', email: 'support@swiggy.in', url: 'https://www.swiggy.com/terms-and-conditions' },
]

function FolderIllustration() {
  return (
    <div className="cc-art" aria-hidden="true">
      <span className="cc-ray r1" />
      <span className="cc-ray r2" />
      <span className="cc-ray r3" />

      {/* Back folder tab */}
      <div className="cc-folder-back" />

      {/* Invoice sheet */}
      <div className="cc-doc cc-doc-invoice">
        <div className="cc-doc-title">INVOICE</div>
        <div className="cc-doc-line w85" />
        <div className="cc-doc-line w60" />
        <div className="cc-doc-line w75" />
      </div>

      {/* UPI sheet */}
      <div className="cc-doc cc-doc-upi">
        <div className="cc-upi-row">
          <span className="cc-upi-word">UPI</span>
          <span className="cc-upi-tri">
            <i className="t1" />
            <i className="t2" />
          </span>
          <span className="cc-upi-ok"><Check size={11} strokeWidth={3} /></span>
        </div>
        <div className="cc-doc-line w75" />
        <div className="cc-doc-line w55" />
      </div>

      {/* WhatsApp sheet */}
      <div className="cc-doc cc-doc-chat">
        <span className="cc-wa-circle">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3 21l4.8-1.3A8.8 8.8 0 1 0 12 3.2Z" fill="#FFFFFF" />
            <path d="M9.6 8.4c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.7 2.8 4.2 3.8 2.1.8 2.5.7 3 .6.5-.1 1.4-.6 1.6-1.2.2-.6.2-1.1.1-1.2-.1-.1-.3-.2-.6-.3l-1.5-.7c-.2-.1-.4-.1-.6.1l-.7.8c-.1.2-.3.2-.5.1-.3-.1-1.1-.4-2.1-1.3-.8-.7-1.3-1.6-1.5-1.8-.1-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.3-.5 0-.2 0-.3-.1-.5l-.7-1.6Z" fill="#25D366" />
          </svg>
        </span>
        <div className="cc-chat-bars">
          <span className="cc-doc-line w90 blue" />
          <span className="cc-doc-line w65 blue" />
          <span className="cc-doc-line w75" />
        </div>
      </div>

      {/* Photo sheet */}
      <div className="cc-doc cc-doc-photo">
        <svg viewBox="0 0 92 74" className="cc-photo-svg">
          <rect width="92" height="74" rx="8" fill="#DFECFE" />
          <circle cx="68" cy="21" r="8.5" fill="#FFFFFF" />
          <path d="M6 66l24-31 17 20 12-13 27 24H6Z" fill="#6398EA" />
          <path d="M22 66l22-23 19 23H22Z" fill="#2B67D4" />
        </svg>
      </div>

      {/* Front glossy blue folder flap */}
      <div className="cc-folder-front">
        <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
          <path d="M32 10v38M19 48h26M14 20h36" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M16 20L9 35a8 8 0 0 0 14 0l-7-15Z" stroke="#FFFFFF" strokeWidth="3.1" strokeLinejoin="round" fill="rgba(255,255,255,0.16)" />
          <path d="M48 20l-7 15a8 8 0 0 0 14 0l-7-15Z" stroke="#FFFFFF" strokeWidth="3.1" strokeLinejoin="round" fill="rgba(255,255,255,0.16)" />
          <circle cx="32" cy="9" r="3" fill="#FFFFFF" />
        </svg>
      </div>
    </div>
  )
}

export default function Workspace({ home, navigate }) {
  const [details, setDetails] = useState(null)
  const [company, setCompany] = useState('')
  const [issue, setIssue] = useState('')
  const companyRef = useRef(null)
  const [documents, setDocuments] = useState([])
  const caseId = useRef(null)
  const [source, setSource] = useState(null)
  const [decisionVersion, setDecisionVersion] = useState(0)
  const [data, setData] = useState({ timeline: [], conflicts: [] })
  const [recipient, setRecipient] = useState('')
  const [complaintDate, setComplaintDate] = useState('')
  const [causeOfActionDate, setCauseOfActionDate] = useState('')
  const [draft, setDraft] = useState(null)
  const [mode, setMode] = useState('Checking server…')
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const [active, setActive] = useState(1)
  const contact = contacts.find(entry => entry.names.includes(details?.company.toLowerCase()))
  const conflicts = data.conflicts.filter(item => !item.resolved)
  const pending = documents.some(doc => doc.status !== 'extracted')
  const uncertain = documents.some(doc => doc.facts.some(f => f.confidence === 'low' && !f.confirmed))
  const blocked = !documents.length ? 'Upload evidence first.' : pending ? 'Finish reading or retry failed documents.'
    : data.evidence !== documents ? 'Waiting for the timeline.' : conflicts.length ? 'Resolve the conflicts in the timeline first.'
    : uncertain ? 'Review the uncertain values in step 3 first.' : ''
  const ready = !blocked && draft?.documents === documents && draft.decisionVersion === decisionVersion &&
    draft.subject.trim() && draft.emailDraft.trim()

  useEffect(() => {
    fetch(apiBase + '/api/health').then(r => r.json()).then(info => setMode(info.mode))
      .catch(() => setMode('Server unavailable'))
    function track() {
      const sections = [...document.querySelectorAll('.workspace section[id]')]
      const current = sections.filter(el => el.getBoundingClientRect().top <= 100).pop()
      const end = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      setActive(end ? 8 : Number(current?.id.slice(5) || 1))
    }
    window.addEventListener('scroll', track)
    return () => window.removeEventListener('scroll', track)
  }, [])

  useEffect(() => {
    const id = caseId.current
    if (!id || (!complaintDate && !causeOfActionDate)) return
    fetch(apiBase + `/api/case/${id}/deadlines`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ complaintDate: complaintDate || null, causeOfActionDate: causeOfActionDate || null }),
    }).catch(() => {})
  }, [complaintDate, causeOfActionDate, documents.length])

  function jump(n) {
    document.getElementById('step-' + n)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
    setActive(n)
  }
  function create(event) {
    event.preventDefault()
    const trimmed = company.trim()
    if (!trimmed || !issue) return
    setDetails({ company: trimmed, issue })
    requestAnimationFrame(() => jump(2))
  }
  async function download() {
    setExporting(true)
    setError('')
    try {
      await downloadPack(draft, documents, data.timeline, details.company, details.issue, recipient)
    } catch {
      setError('Could not build the PDF. Check that each evidence image opens and try again.')
    } finally {
      setExporting(false)
    }
  }

  function goTo(view) {
    if (navigate) navigate(view)
    else home()
  }

  if (!details) {
    return (
      <div className="ck-create">
        <header className="cc-topbar">
          <button type="button" className="cc-brand" onClick={home}>
            <img src="/claimkit.png" alt="ClaimKit" />
          </button>
          <div className="cc-top-right">
            <button type="button" className="cc-top-link" onClick={() => goTo('terms')}>Terms</button>
            <span className="cc-divider" aria-hidden="true">|</span>
            <button type="button" className="cc-top-link" onClick={() => goTo('privacy')}>Privacy</button>
            <button type="button" className="cc-top-cta" onClick={() => companyRef.current?.focus()}>
              <span>Open the tool</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="cc-shell">
          <aside className="cc-sidebar">
            <nav className="cc-side-nav" aria-label="Primary">
              <button type="button" className="cc-side-item active" onClick={home}>
                <Home size={17} aria-hidden="true" />
                <span>Home</span>
              </button>
              <button type="button" className="cc-side-item" onClick={() => companyRef.current?.focus()}>
                <History size={17} aria-hidden="true" />
                <span>Case History</span>
              </button>
              <button type="button" className="cc-side-item" onClick={() => companyRef.current?.focus()}>
                <FileText size={17} aria-hidden="true" />
                <span>Templates</span>
              </button>
              <button type="button" className="cc-side-item" onClick={home}>
                <Info size={17} aria-hidden="true" />
                <span>About</span>
              </button>
            </nav>

            <div className="cc-priority-card">
              <BrandShield size={28} />
              <strong>Your Evidence.<br />Our Priority.</strong>
            </div>
          </aside>

          <main className="cc-main">
            <div className="cc-eyebrow-wrap">
              <span className="cc-eyebrow">01 · CREATE A CASE</span>
              <div className="cc-eyebrow-line"><span /></div>
            </div>

            <div className="cc-grid">
              {/* Vertical 8-step timeline */}
              <ol className="cc-stepper" aria-label="Case steps">
                {createSteps.map(({ Icon, title, copy }, index) => (
                  <li key={title} className={index === 0 ? 'cc-step active' : 'cc-step'}>
                    <span className="cc-step-dot" aria-hidden="true" />
                    <div className="cc-step-body">
                      {index === 0 ? (
                        <span className="cc-step-num">01</span>
                      ) : (
                        <span className="cc-step-icon"><Icon size={15} aria-hidden="true" /></span>
                      )}
                      <div>
                        <strong>{title}</strong>
                        <small>{copy}</small>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>

              {/* Center form card */}
              <section className="cc-form-col" id="step-1">
                <h1>What happened?</h1>
                <p className="cc-lead">
                  Start with the company and the issue. We’ll check each fact against your files before drafting.
                </p>

                <form className="cc-form-card" onSubmit={create}>
                  <div className="cc-field">
                    <label htmlFor="cc-company">
                      <Building2 size={17} className="cc-field-icon" aria-hidden="true" />
                      <span>Company / Platform <em className="cc-req">*</em></span>
                    </label>
                    <input
                      ref={companyRef}
                      id="cc-company"
                      name="company"
                      required
                      pattern=".*\S.*"
                      maxLength={100}
                      value={company}
                      onChange={event => setCompany(event.target.value)}
                      placeholder="Enter the company name (e.g. Flipkart, Amazon, Swiggy)"
                    />
                  </div>

                  <div className="cc-field">
                    <label htmlFor="cc-issue">
                      <Tag size={17} className="cc-field-icon" aria-hidden="true" />
                      <span>Issue type <em className="cc-req">*</em></span>
                    </label>
                    <select
                      id="cc-issue"
                      name="issue"
                      required
                      value={issue}
                      onChange={event => setIssue(event.target.value)}
                    >
                      <option disabled value="">Choose an issue</option>
                      {commonIssues.map(({ label }) => (
                        <option key={label} value={label}>{label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="cc-form-divider" />

                  <div className="cc-common">
                    <div className="cc-common-head">
                      <Zap size={16} className="cc-field-icon" aria-hidden="true" />
                      <span>Common issues</span>
                    </div>
                    <div className="cc-chips">
                      {commonIssues.map(({ label, Icon }) => (
                        <button
                          key={label}
                          type="button"
                          className={issue === label ? 'cc-chip active' : 'cc-chip'}
                          onClick={() => setIssue(label)}
                        >
                          <Icon size={14} aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button type="submit" className="cc-submit">
                    <span>Create Case</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </form>
              </section>

              {/* Right visual + info card */}
              <aside className="cc-right-col">
                <FolderIllustration />

                <div className="cc-next-card">
                  <h3>
                    <Sparkles size={17} className="cc-field-icon" aria-hidden="true" />
                    <span>What happens next?</span>
                  </h3>
                  <ul>
                    {nextItems.map(item => (
                      <li key={item}>
                        <span className="cc-check-circle"><Check size={11} strokeWidth={3} /></span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="ck-create ck-upload-view">
      <header className="cc-topbar">
        <button type="button" className="cc-brand" onClick={home}>
          <img src="/claimkit.png" alt="ClaimKit" />
        </button>
        <div className="cc-top-right">
          <button type="button" className="cc-top-link" onClick={() => goTo('terms')}>Terms</button>
          <span className="cc-divider" aria-hidden="true">|</span>
          <button type="button" className="cc-top-link" onClick={() => goTo('privacy')}>Privacy</button>
          <button type="button" className="cc-top-cta" onClick={() => jump(2)}>
            <span>Open the Tool</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="cc-shell">
        <aside className="cc-sidebar">
          <nav className="cc-side-nav" aria-label="Primary">
            <button type="button" className="cc-side-item" onClick={home}>
              <Home size={17} aria-hidden="true" />
              <span>Home</span>
            </button>
            <button type="button" className="cc-side-item" onClick={() => jump(2)}>
              <History size={17} aria-hidden="true" />
              <span>Case History</span>
            </button>
            <button type="button" className="cc-side-item" onClick={() => jump(7)}>
              <FileText size={17} aria-hidden="true" />
              <span>Templates</span>
            </button>
            <button type="button" className="cc-side-item" onClick={home}>
              <Info size={17} aria-hidden="true" />
              <span>About</span>
            </button>
          </nav>

          <div className="cc-priority-card">
            <BrandShield size={28} />
            <strong>Your Evidence.<br />Our Priority.</strong>
          </div>
        </aside>

        <div className="cc-flow-wrap">
          <section className="cc-upload-stage" id="step-2">
            <div className="cc-eyebrow-wrap">
              <span className="cc-eyebrow">02 · UPLOAD EVIDENCE</span>
              <div className="cc-eyebrow-line"><span className="cc-bar-step2" /></div>
            </div>

            <div className="cc-upload-grid">
              {/* Vertical 8-step stepper */}
              <ol className="cc-stepper cc-stepper-interactive" aria-label="Case steps">
                {createSteps.map(({ Icon, title, copy }, index) => {
                  const num = index + 1
                  const isDone = num === 1
                  const isCurrent = num === 2
                  const stepCopy = num === 1 ? 'Company and issue details are set.' : copy
                  return (
                    <li key={title} className={`cc-step${isDone ? ' done' : ''}${isCurrent ? ' active' : ''}`}>
                      <span className="cc-step-dot" aria-hidden="true">
                        {isDone && <Check size={9} strokeWidth={3.2} />}
                      </span>
                      <button
                        type="button"
                        className="cc-step-body cc-step-btn"
                        onClick={() => (num === 1 ? setDetails(null) : jump(num))}
                      >
                        {num === 1 || num === 2 || num === 3 ? (
                          <span className={`cc-step-num${isDone ? ' done' : isCurrent ? '' : ' muted'}`}>0{num}</span>
                        ) : (
                          <span className="cc-step-icon">
                            {num === 4 ? <Calendar size={15} aria-hidden="true" /> : <Icon size={15} aria-hidden="true" />}
                          </span>
                        )}
                        <div>
                          <strong>{title}</strong>
                          <small>{stepCopy}</small>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ol>

              {/* Center Upload Your Evidence column */}
              <div className="cc-upload-center">
                <h1>Upload Your <span className="cc-blue">Evidence</span></h1>
                <p className="cc-lead cc-upload-lead">
                  Add all relevant documents, screenshots, emails and chats. Gemma 4 will read each file, extract key details and build a verified timeline for your case.
                </p>

                <Evidence documents={documents} setDocuments={setDocuments} caseId={caseId} variant="light" onOpen={setSource} />

                <div className="cc-upload-footer">
                  <button type="button" className="cc-back-btn" onClick={() => setDetails(null)}>
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>Back</span>
                  </button>
                  <button type="button" className="cc-continue-btn" onClick={() => jump(3)}>
                    <span>Continue to Read Documents</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Right column: What to upload + Case Deadlines */}
              <aside className="cc-upload-right">
                <div className="cc-next-card">
                  <h3>
                    <Sparkles size={17} className="cc-field-icon" aria-hidden="true" />
                    <span>What to upload?</span>
                  </h3>
                  <ul className="cc-check-green">
                    {uploadChecklist.map(item => (
                      <li key={item}>
                        <span className="cc-check-circle green"><Check size={11} strokeWidth={3} /></span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Deadlines
                  variant="card"
                  complaintDate={complaintDate}
                  setComplaintDate={setComplaintDate}
                  causeOfActionDate={causeOfActionDate}
                  setCauseOfActionDate={setCauseOfActionDate}
                />
              </aside>
            </div>
          </section>

          {/* Steps 03–05 + Deadlines redesigned to match light ClaimKit dashboard */}
          <div className="cc-dash">
            <div className="cc-dash-bar">
              <div className="cc-dash-title">
                <Folder size={16} className="cc-dash-muted-icon" aria-hidden="true" />
                <strong>{details.company}</strong>
                <span className="cc-dash-sep" aria-hidden="true">·</span>
                <span>{details.issue}</span>
              </div>
              <div className="cc-dash-pills">
                <span className="cc-stat-pill">
                  <FileText size={13} className="cc-green-icon" aria-hidden="true" />
                  {documents.length} {documents.length === 1 ? 'document' : 'documents'}
                </span>
                <span className={`cc-mode-pill${mode === 'live' ? ' live' : ''}`}>
                  <span className="cc-mode-dot" aria-hidden="true" />
                  {mode === 'live' ? 'Live' : mode === 'mock' ? 'Mock' : mode}
                </span>
              </div>
            </div>

            {/* 03 · EXTRACTED FACTS */}
            <section className="cc-dash-card" id="step-3">
              <div className="cc-dash-head">
                <h2>
                  <ScanText size={18} className="cc-field-icon" aria-hidden="true" />
                  <span>03 · EXTRACTED FACTS</span>
                </h2>
                <p>Key details extracted from your documents. Every fact is linked to its source file.</p>
              </div>
              <div className="cc-facts-layout">
                <div className="cc-case-summary">
                  <Package size={24} className="cc-summary-icon" aria-hidden="true" />
                  <div>
                    <strong>Case Summary</strong>
                    <small>{details.issue}</small>
                    <span className={`cc-conf-pill${uncertain ? ' warn' : documents.some(d => d.status === 'extracted') ? ' ok' : ''}`}>
                      <Check size={11} strokeWidth={3} aria-hidden="true" />
                      {uncertain ? 'Needs confirmation' : documents.some(d => d.status === 'extracted') ? 'High confidence' : 'Awaiting upload'}
                    </span>
                  </div>
                </div>
                <div className="cc-facts-grid-wrap">
                  {documents.some(d => d.status === 'extracted') ? (
                    <Facts documents={documents} caseId={caseId.current} setDocuments={setDocuments} onOpen={setSource} />
                  ) : (
                    <p className="cc-empty-hint">Upload and read your evidence images above to populate extracted facts.</p>
                  )}
                </div>
              </div>
            </section>

            {/* 04 · EVIDENCE TIMELINE + 05 · CHECK & VERIFY */}
            <div className="cc-dash-split">
              <section className="cc-dash-card" id="step-4">
                <div className="cc-dash-head">
                  <h2>
                    <GitBranch size={18} className="cc-field-icon" aria-hidden="true" />
                    <span>04 · EVIDENCE TIMELINE</span>
                  </h2>
                  <p>A date-wise view of events from your documents.</p>
                </div>
                {!data.timeline.length && !conflicts.length && (
                  <p className="cc-empty-hint">Confirmed dates will appear here in order.</p>
                )}
                <Timeline documents={documents} caseId={caseId.current} onOpen={setSource} data={data} setData={setData}
                  onResolve={() => setDecisionVersion(version => version + 1)} />
              </section>

              <section className="cc-dash-card" id="step-5">
                <div className="cc-dash-head">
                  <h2>
                    <ShieldCheck size={18} className="cc-field-icon" aria-hidden="true" />
                    <span>05 · CHECK &amp; VERIFY</span>
                  </h2>
                  <p>We check for missing evidence and any conflicts across your documents.</p>
                </div>
                <Completeness documents={documents} variant="light" onOpen={setSource} onUpload={() => jump(2)} />
                <div className="cc-verify-actions">
                  <p className="cc-verify-status">{blocked || 'No pending confirmations. Check the source files before you continue.'}</p>
                  <div className="cc-verify-btns">
                    {uncertain && (
                      <button type="button" className="cc-back-btn" onClick={() => jump(3)}>Review uncertain values</button>
                    )}
                    {!!conflicts.length && (
                      <button type="button" className="cc-back-btn" onClick={() => jump(4)}>Review conflicts ({conflicts.length})</button>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* Deadlines full-width card */}
            <Deadlines
              variant="wide"
              complaintDate={complaintDate}
              setComplaintDate={setComplaintDate}
              causeOfActionDate={causeOfActionDate}
              setCauseOfActionDate={setCauseOfActionDate}
            />

            {/* 06 · FIND GRIEVANCE CONTACT */}
            <section className="cc-dash-card" id="step-6">
              <div className="cc-dash-head">
                <h2>
                  <Building2 size={18} className="cc-field-icon" aria-hidden="true" />
                  <span>06 · FIND GRIEVANCE CONTACT</span>
                </h2>
                <p>Use a hand-verified grievance officer contact or enter the official email address yourself.</p>
              </div>
              <div className="cc-contact-grid">
                <div className={`cc-contact-box${contact ? ' verified' : ' empty'}`}>
                  <div className="cc-contact-top">
                    <strong>{details.company}</strong>
                    {contact && (
                      <span className="cc-conf-pill ok">
                        <Check size={11} strokeWidth={3} aria-hidden="true" />
                        Verified source
                      </span>
                    )}
                  </div>
                  {contact ? (
                    <div className="cc-contact-details">
                      <span className="cc-contact-role">{contact.role}</span>
                      <code>{contact.email}</code>
                      <div className="cc-contact-actions">
                        <a className="cc-source-link" href={contact.url} target="_blank" rel="noreferrer">
                          Check official source ↗
                        </a>
                        <button type="button" className="cc-back-btn" onClick={() => setRecipient(contact.email)}>
                          {recipient === contact.email ? 'Address selected' : 'Use this address'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="cc-contact-none">
                      No verified contact on file. Check the company’s official help page for its grievance address.
                    </p>
                  )}
                </div>

                <label className="cc-recipient-field">
                  <span>Recipient for this complaint (optional)</span>
                  <input
                    type="email"
                    value={recipient}
                    onChange={e => setRecipient(e.target.value)}
                    placeholder="Enter a verified address"
                  />
                </label>
              </div>
            </section>

            {/* 07 · GENERATE COMPLAINT */}
            <section className="cc-dash-card cc-email-card" id="step-7">
              <div className="cc-dash-head">
                <h2>
                  <Mail size={18} className="cc-field-icon" aria-hidden="true" />
                  <span>07 · GENERATE COMPLAINT</span>
                </h2>
                <p>Prepare a grounded complaint draft built from your confirmed evidence and resolved timeline.</p>
              </div>
              <EmailDraft {...{ documents, decisionVersion, draft, setDraft, recipient, setRecipient, blocked, complaintDate }}
                caseId={caseId.current} issue={details.issue} />
            </section>

            {/* 08 · DOWNLOAD CASE PACK */}
            <section className="cc-dash-card" id="step-8">
              <div className="cc-dash-head">
                <h2>
                  <Download size={18} className="cc-field-icon" aria-hidden="true" />
                  <span>08 · DOWNLOAD CASE PACK</span>
                </h2>
                <p>Export your organised case file as a ready-to-review PDF package.</p>
              </div>
              <div className="cc-pack-box">
                <div className="cc-pack-info">
                  <span className="cc-pack-icon">
                    <FileCheck2 size={22} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>Case pack (PDF)</strong>
                    <p>
                      Edited complaint letter, case summary, dated timeline, evidence index and {documents.length} {documents.length === 1 ? 'evidence image' : 'evidence images'}.
                    </p>
                    <small>Check for personal information first. The PDF includes unmasked images and your edits.</small>
                  </div>
                </div>
                <div className="cc-pack-cta">
                  <button type="button" className="cc-continue-btn" disabled={!ready || exporting} onClick={download}>
                    <Download size={16} aria-hidden="true" />
                    <span>{exporting ? 'Preparing PDF…' : 'Download PDF'}</span>
                  </button>
                  {!ready && <small>Prepare a current complaint draft to enable download.</small>}
                </div>
              </div>
              {error && <p className="ev-alert cc-pack-err" role="alert">{error}</p>}
            </section>
          </div>
        </div>
      </div>
      {source && <SourceViewer doc={source} onClose={() => setSource(null)} />}
    </div>
  )
}
