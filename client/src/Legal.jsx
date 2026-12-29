import React from 'react'

const terms = [
  ['What ClaimKit is', 'ClaimKit organises your evidence and prepares correspondence. You can review dates, compare sources and download your case pack.'],
  ['What it is not', 'ClaimKit is not a law firm and does not give legal advice or replace a lawyer. Using it creates no lawyer-client relationship.'],
  ['Outcomes', 'ClaimKit cannot promise a refund or a resolution. It cannot predict success in any forum.'],
  ['Your responsibility', 'Confirm the extracted facts and review every draft. You send each message and file each complaint yourself.'],
  ['Accuracy', 'Automated reading can be wrong. Check each fact against its linked file and confirm uncertain values before using them.'],
  ['Acceptable use', 'Only upload documents you are entitled to hold. Get permission before uploading someone else’s documents.'],
  ['Prototype status', 'This hackathon prototype may become unavailable at any time. There is no permanent case storage, so keep your originals and download a copy of your work.'],
]
const privacy = [
  ['What we collect', 'ClaimKit receives uploaded images and extracts facts from them. We require no account, name or email address and use no tracking, analytics or app cookies. Your files may contain personal information, and the optional signature and recipient stay in your browser until you export or open a mail app.'],
  ['Where your documents go', <>In live mode, the server sends your original images to Google’s Gemini API for a Gemma 4 model to read. Mock mode uses sample data without sending images to Google. See <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google's privacy policy</a>. The browser also requests fonts from Google.</>],
  ['How long we keep it', 'ClaimKit stores cases in server memory without a database or disk-based case files. Closing the tab removes access from the page but the server can keep data until it restarts. Server logs may contain filenames and request timings.'],
  ['Redaction', 'Generated email drafts mask runs of nine or more digits, keeping the last four, except for the confirmed order number. This can miss formatted identity, card or account numbers. Original images, displayed facts and PDF image copies are not masked, so review them before sharing.'],
  ['Local processing', 'Gemma has open weights. A future version could read documents entirely on your device. This build does not run the model locally.'],
  ['What we never do', 'We do not sell your data or share it with the company you are complaining about. We never contact anyone on your behalf.'],
]

export function Legal({ view, navigate }) {
  const isTerms = view === 'terms'
  return <main className="legal">
    <button className="text-link" onClick={() => navigate('landing')}>← Back to ClaimKit</button>
    <div>
      <h1>{isTerms ? 'Terms' : 'Privacy'}</h1>
      <p className="notice">Hackathon prototype. These terms have not been reviewed by a lawyer.</p>
    </div>
    {(isTerms ? terms : privacy).map(([title, copy], index) => <div key={title}>
      <h2>{index + 1}. {title}</h2>
      <p>{copy}</p>
    </div>)}
  </main>
}

