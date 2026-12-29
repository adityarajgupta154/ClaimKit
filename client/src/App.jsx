import React, { useState } from 'react'
import Workspace from './Workspace.jsx'
import { Landing } from './Pages.jsx'
import { Legal } from './Legal.jsx'

export default function App() {
  const [view, setView] = useState('landing')
  const [started, setStarted] = useState(false)
  function navigate(next) {
    if (next === 'app') setStarted(true)
    setView(next)
    window.scrollTo(0, 0)
  }
  return <>
    {view === 'landing' && <Landing navigate={navigate} started={started} />}
    {started && <div hidden={view !== 'app'}><Workspace home={() => navigate('landing')} navigate={navigate} /></div>}
    {(view === 'terms' || view === 'privacy') && <Legal view={view} navigate={navigate} />}
  </>
}
