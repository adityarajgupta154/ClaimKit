import React, { useState } from 'react'
import Workspace from './Workspace.jsx'
import { Landing } from './Pages.jsx'
import { Legal } from './Legal.jsx'

export default function App() {
  const [view, setView] = useState('landing')
  const [started, setStarted] = useState(false)
  const [intro, setIntro] = useState(true)
  function navigate(next) {
    setIntro(false)
    if (next === 'app') setStarted(true)
    setView(next)
    window.scrollTo(0, 0)
  }
  return <>
    {intro && <div className="entry-cutout" aria-hidden="true" onAnimationEnd={event => {
      if (event.animationName === 'curtain') setIntro(false)
    }}><img src="/claimkit.png" alt=""/></div>}
    {view === 'landing' && <Landing navigate={navigate} started={started} />}
    {started && <div className="workspace-page" hidden={view !== 'app'}><Workspace home={() => navigate('landing')} navigate={navigate} /></div>}
    {(view === 'terms' || view === 'privacy') && <Legal key={view} view={view} navigate={navigate} />}
  </>
}
