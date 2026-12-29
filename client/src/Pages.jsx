import React, { useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, FileText, Image, IndianRupee, MessageSquareText, Plus, ShieldCheck, X } from 'lucide-react'
import './styles/pages.css'

const examples = [
  { name: 'Invoice', icon: FileText, file: 'invoice.png', title: 'Tax invoice', lines: [['Order', 'ORD-48217'], ['Item', 'Laptop'], ['Total', '₹25,000']] },
  { name: 'Payment', icon: IndianRupee, file: 'payment.png', title: 'Payment successful', lines: [['Method', 'UPI'], ['Paid on', '1 Dec 2026'], ['Amount', '₹25,000']] },
  { name: 'Support chat', icon: MessageSquareText, file: 'support_chat.png', title: 'Support conversation', lines: [['Customer', 'When will my order arrive?'], ['Support', 'Delivery is expected by 8 Dec 2026.']] },
]
const steps = [
  ['Upload your evidence', 'Add invoices, screenshots and chats as PNG, JPEG or WebP images.', 'Evidence', [['Invoice', 'invoice.png'], ['Payment', 'payment.png'], ['Order', 'order_email.png'], ['Support chat', 'support_chat.png']]],
  ['Check the extracted facts', 'In live mode, Gemma 4 reads each image. Open the source beside a value to check it yourself.', 'Extracted facts', [['Order number', 'ORD-48217'], ['Amount', '₹25,000'], ['Payment date', '1 Dec 2026']]],
  ['Resolve conflicting dates', 'Two delivery dates? Compare the original files and confirm which date belongs in your complaint.', 'Delivery date conflict', [['order_email.png', '5 Dec 2026'], ['support_chat.png', '8 Dec 2026']]],
  ['Organise your timeline', 'Review the sequence of events and see which types of evidence are missing.', 'Case timeline', [['1 Dec', 'Order placed'], ['1 Dec', 'Payment successful'], ['5 Dec', 'Expected delivery']]],
  ['Review your complaint', 'Edit the draft, check the recipient and download a PDF with the evidence index and your original images. You decide when to send it.', 'Complaint draft', [['Subject', 'Order ORD-48217'], ['Message', 'I paid ₹25,000 on 1 December. Please confirm the delivery status of my order.']]],
]
const questions = [
  ['What can I upload?', 'Use PNG, JPEG or WebP images. For a PDF or an email, take a clear screenshot of the relevant page. Include the order number and date where possible.'],
  ['Where do my files go?', 'The server keeps case data in memory. In live mode, original images go to Google’s Gemini API for Gemma 4 to read. In demo mode, ClaimKit uses sample data.'],
  ['Can I correct a mistake?', 'Open the linked source to check each value. ClaimKit asks you to confirm uncertain facts and choose between conflicting values. You can edit the draft before sending.'],
  ['Does ClaimKit file my complaint?', 'No. You review the draft and send or file it yourself. ClaimKit does not give legal advice or predict the outcome.'],
]

export function BrandShield({ size }) {
  return <span className="logo-symbol" style={{ width: size, height: size }} aria-hidden="true"><img src="/claimkit.png" alt="" /></span>
}

function FolderScene() {
  const [selection, select] = useState(0)
  const sample = examples[selection]
  const dialog = useRef(null)
  function tilt(event) {
    if (event.pointerType !== 'mouse') return
    const node = event.currentTarget
    const box = node.getBoundingClientRect()
    node.style.setProperty('--yaw', ((event.clientX - box.left) / box.width - 0.5) * 19 + 'deg')
    node.style.setProperty('--pitch', (0.5 - (event.clientY - box.top) / box.height) * 14 + 'deg')
  }
  return <div className="scene" onPointerMove={tilt} onPointerLeave={event => {
    event.currentTarget.style.removeProperty('--yaw')
    event.currentTarget.style.removeProperty('--pitch')
  }}>
    <div className="orbit">
      <svg className="paths" viewBox="0 0 560 470" fill="none" aria-hidden="true">
        <ellipse cx="280" cy="235" rx="276" ry="142" transform="rotate(-28 280 235)" stroke="#afc9f4" strokeDasharray="5 6"/>
        <ellipse cx="280" cy="235" rx="254" ry="169" transform="rotate(31 280 235)" stroke="#ccdcf8"/>
        <circle cx="482" cy="85" r="5" fill="#ffb900"/><circle cx="80" cy="356" r="6" fill="#7ba7ff"/>
        <path d="M156 54v18m-9-9h18M500 310v16m-8-8h16" stroke="#608ff5" strokeWidth="3" strokeLinecap="round"/>
      </svg>
      <img className="folder-art" src="/folder.png" alt="A blue case folder holding receipts and documents" fetchPriority="high" />
      {examples.map(({ name, icon: Icon }, i) =>
        <button className={'proof proof-' + i} key={name} aria-label={'View sample ' + name} aria-haspopup="dialog"
          onClick={() => { select(i); dialog.current.showModal() }}>
          <span><Icon size={20} strokeWidth={2.2}/></span>{name}
        </button>)}
    </div>
    <dialog ref={dialog} aria-labelledby="sample-title" onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <div className="sample-sheet">
        <button className="dismiss" aria-label="Close sample" onClick={() => dialog.current.close()}><X size={20}/></button>
        <small>Sample evidence</small>
        <h2 id="sample-title">{sample.title}</h2>
        <code>{sample.file}</code>
        <Rows lines={sample.lines}/>
        <button className="next-proof" onClick={() => select((selection + 1) % examples.length)}>Next sample <ArrowRight size={16}/></button>
      </div>
    </dialog>
  </div>
}

function Rows({ lines }) {
  return <dl>{lines.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
}

export function Landing({ navigate, started }) {
  const [step, setStep] = useState(0)
  const open = () => navigate('app')
  function jump(id) {
    document.getElementById(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return <div className="ck-home" id="home">
    <header className="site-bar">
      <div className="page-width">
        <button className="wordmark" aria-label="ClaimKit home" onClick={() => jump('home')}><img src="/claimkit.png" alt="ClaimKit"/></button>
        <nav aria-label="Main navigation">
          <button onClick={() => jump('guide')}>How it works</button>
          <button onClick={() => jump('about')}>About</button>
          <button onClick={() => jump('faq')}>FAQs</button>
        </nav>
        <button className="action" onClick={open}>{started ? 'Resume case' : 'Open the tool'} <ArrowUpRight size={17}/></button>
      </div>
    </header>
    <main>
      <section className="hero-band">
        <div className="page-width intro">
          <div className="pitch">
            <div className="category"><span/> Consumer complaint assistant</div>
            <h1>Your evidence.<br/><em>One clear case.</em></h1>
            <p>Turn invoices, screenshots and chats into a timeline and a complaint you can review, with every fact linked to its source.</p>
            <div className="hero-actions">
              <button className="action" onClick={open}>{started ? 'Continue your case' : 'Start a case'} <ArrowRight size={19}/></button>
              <button className="tour" onClick={() => jump('guide')}>How it works <ArrowDown size={17}/></button>
            </div>
            <div className="assurance"><ShieldCheck size={17}/> No sign-up required <span/> You review and send</div>
          </div>
          <FolderScene/>
        </div>
      </section>
      <section className="page-width guide" id="guide">
        <div>
          <h2>How it works</h2>
          {steps.map(([name, copy], i) => <div className="stage" key={name}>
            <button aria-expanded={step === i} aria-controls={'guide-'+i} onClick={() => setStep(i)}>
              <span>0{i+1}</span>{name}<ChevronDown size={18}/>
            </button>
            <p id={'guide-'+i} hidden={step !== i}>{copy}</p>
          </div>)}
        </div>
        <div className="preview" aria-live="polite">
          <div className="paper" key={step}>
            <small><Image size={15}/> Sample case · ORD-48217</small>
            <h3>{steps[step][2]}</h3>
            <Rows lines={steps[step][3]}/>
          </div>
          <button onClick={() => setStep((step + 1) % steps.length)}>Next step <ArrowRight size={16}/></button>
        </div>
      </section>
      <section id="about">
        <div className="page-width about-grid">
          <h2>About ClaimKit</h2>
          <div>
            <p>When a delivery date changes in a chat or a refund stalls, keeping track of what happened can take hours. ClaimKit brings your records together so you can check the details and explain the issue in your own words.</p>
            <p>Built for HACKCEMBER ’26 by participants at X Builders Club, Parul University. Live document reading uses Google DeepMind’s Gemma 4.</p>
            <button className="action" onClick={open}>{started ? 'Resume case' : 'Start a case'} <ArrowRight size={18}/></button>
          </div>
        </div>
      </section>
      <section className="page-width faq" id="faq">
        <h2>Frequently asked questions</h2>
        <div>{questions.map(([question, answer]) => <details key={question} name="questions">
          <summary>{question}<Plus size={18}/></summary><p>{answer}</p>
        </details>)}</div>
      </section>
    </main>
    <footer className="page-width">
      <button className="wordmark" aria-label="Back to top" onClick={() => jump('home')}><img src="/claimkit.png" alt="ClaimKit"/></button>
      <button onClick={() => jump('guide')}>How it works</button>
      <button onClick={() => navigate('terms')}>Terms</button>
      <button onClick={() => navigate('privacy')}>Privacy</button>
    </footer>
  </div>
}
