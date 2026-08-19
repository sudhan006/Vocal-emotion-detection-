import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const emotions = [
  { label: 'Calm', color: '#7d9b82', score: 82 },
  { label: 'Focused', color: '#b6a071', score: 64 },
  { label: 'Warm', color: '#c77a60', score: 48 },
]

const recentAnalyses = [
  { title: 'Morning check-in', detail: 'Calm · 82%', time: 'Today, 9:42 AM', color: '#7d9b82' },
  { title: 'Product notes', detail: 'Focused · 76%', time: 'Yesterday, 4:18 PM', color: '#b6a071' },
  { title: 'Team reflection', detail: 'Warm · 68%', time: 'Mon, 11:06 AM', color: '#c77a60' },
]

function MicIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="8" y="3" width="8" height="12" rx="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22M9 22h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function ArrowIcon({ direction = 'right' }) {
  return (
    <svg className={direction === 'down' ? 'arrow-icon arrow-icon-down' : 'arrow-icon'} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h9M8.5 3.5 13 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function App() {
  const [inputMode, setInputMode] = useState('upload')
  const [sample, setSample] = useState(null)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [notice, setNotice] = useState('')
  const mediaRecorderRef = useRef(null)
  const streamRef = useRef(null)
  const timerRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
      streamRef.current?.getTracks().forEach((track) => track.stop())
      if (sample?.url) URL.revokeObjectURL(sample.url)
    }
  }, [sample])

  const selectMode = (mode) => {
    setInputMode(mode)
    setNotice('')
  }

  const acceptFile = (file) => {
    if (!file) return
    if (!file.type.startsWith('audio/')) {
      setNotice('Please choose an audio file to continue.')
      return
    }
    if (sample?.url) URL.revokeObjectURL(sample.url)
    setSample({ name: file.name, size: file.size, url: URL.createObjectURL(file), source: 'Uploaded file' })
    setAnalysis(null)
    setNotice('')
  }

  const handleFileChange = (event) => acceptFile(event.target.files?.[0])

  const handleDrop = (event) => {
    event.preventDefault()
    acceptFile(event.dataTransfer.files?.[0])
  }

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop()
      return
    }

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setNotice('Live recording is not supported in this browser. Try uploading an audio file.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      const chunks = []
      streamRef.current = stream
      mediaRecorderRef.current = recorder
      recorder.ondataavailable = (event) => chunks.push(event.data)
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
        if (sample?.url) URL.revokeObjectURL(sample.url)
        setSample({ name: 'Live voice sample', size: blob.size, url: URL.createObjectURL(blob), source: 'Recorded in browser' })
        setIsRecording(false)
        setRecordingTime(0)
        stream.getTracks().forEach((track) => track.stop())
        streamRef.current = null
        mediaRecorderRef.current = null
      }
      recorder.start()
      setIsRecording(true)
      setRecordingTime(0)
      timerRef.current = window.setInterval(() => setRecordingTime((time) => time + 1), 1000)
    } catch {
      setNotice('Microphone access was not granted. You can still upload an audio file.')
    }
  }

  useEffect(() => {
    if (!isRecording && timerRef.current) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [isRecording])

  const clearSample = () => {
    if (sample?.url) URL.revokeObjectURL(sample.url)
    setSample(null)
    setAnalysis(null)
    setNotice('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const runAnalysis = () => {
    if (!sample || isAnalyzing) return
    setIsAnalyzing(true)
    setAnalysis(null)
    window.setTimeout(() => {
      const variation = sample.size % emotions.length
      const lead = emotions[variation]
      setAnalysis({
        emotion: lead.label,
        confidence: lead.score,
        color: lead.color,
        secondary: emotions.filter((emotion) => emotion.label !== lead.label),
      })
      setIsAnalyzing(false)
    }, 850)
  }

  const scrollToWorkspace = () => document.querySelector('#workspace')?.scrollIntoView({ behavior: 'smooth' })

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="VocalSense home">
          <span className="brand-mark"><MicIcon size={17} /></span>
          <span>vocal<span className="brand-accent">sense</span></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#workspace">Workspace</a>
          <a href="#workflow">How it works</a>
          <a href="#history">Recent analyses</a>
        </nav>
        <button className="header-cta" onClick={scrollToWorkspace}>New sample <ArrowIcon /></button>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow"><span className="live-dot" /> Voice intelligence, made human</div>
            <h1>Understand the <em>feeling</em> in every voice.</h1>
            <p className="hero-description">VocalSense turns the subtle signals in speech into a clear emotional snapshot, so you can listen with more context.</p>
            <div className="hero-actions">
              <button className="button button-dark" onClick={scrollToWorkspace}>Analyze a sample <ArrowIcon /></button>
              <a className="text-link" href="#workflow">See how it works <ArrowIcon /></a>
            </div>
            <div className="hero-proof"><span className="proof-avatars"><i>J</i><i>M</i><i>A</i></span><span>Made for thoughtful conversations</span></div>
          </div>
          <div className="hero-visual" aria-label="Abstract sound wave visualization">
            <div className="visual-orbit visual-orbit-large" />
            <div className="visual-orbit visual-orbit-small" />
            <div className="visual-core"><MicIcon size={28} /></div>
            <div className="signal signal-one" /><div className="signal signal-two" /><div className="signal signal-three" />
            <div className="visual-caption"><span className="caption-label">Listening for</span><strong>tone · pace · energy</strong></div>
            <div className="visual-note note-top"><span className="note-line" /> 03 signals detected</div>
            <div className="visual-note note-bottom">Your voice, <strong>decoded.</strong></div>
          </div>
        </section>

        <section className="workspace-layout" id="workspace">
          <div className="workspace-card">
            <div className="section-heading">
              <div><span className="section-kicker">01 / Capture</span><h2>Bring in a voice sample</h2></div>
              <span className="privacy-pill"><span className="lock-icon">⌁</span> Private by default</span>
            </div>
            <div className="mode-tabs" role="tablist" aria-label="Sample source">
              <button className={inputMode === 'upload' ? 'mode-tab active' : 'mode-tab'} onClick={() => selectMode('upload')} role="tab" aria-selected={inputMode === 'upload'}><span className="tab-icon">↥</span> Upload audio</button>
              <button className={inputMode === 'record' ? 'mode-tab active' : 'mode-tab'} onClick={() => selectMode('record')} role="tab" aria-selected={inputMode === 'record'}><MicIcon size={16} /> Record live</button>
            </div>
            {inputMode === 'upload' ? (
              <div className="dropzone" onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
                <input ref={fileInputRef} id="audio-upload" className="visually-hidden" type="file" accept="audio/*" onChange={handleFileChange} />
                <label htmlFor="audio-upload" className="dropzone-label">
                  <span className="upload-icon">↥</span>
                  <strong>Drop your audio here</strong>
                  <span>or <u>browse files</u> · MP3, WAV, M4A up to 25 MB</span>
                </label>
              </div>
            ) : (
              <div className={isRecording ? 'record-panel is-recording' : 'record-panel'}>
                <div className="record-wave" aria-hidden="true">{Array.from({ length: 36 }, (_, index) => <i className={`record-bar record-bar-${(index % 6) + 1}`} key={index} />)}</div>
                <span className="record-time">{formatTime(recordingTime)}</span>
                <button className={isRecording ? 'record-button active' : 'record-button'} onClick={toggleRecording} aria-label={isRecording ? 'Stop recording' : 'Start recording'}><span className="record-button-icon">{isRecording ? '■' : <MicIcon size={22} />}</span>{isRecording ? 'Stop recording' : 'Start recording'}</button>
                <span className="record-hint">{isRecording ? 'Speak naturally — tap stop when you are done' : 'A 10–30 second sample works best'}</span>
              </div>
            )}
            {sample && (
              <div className="sample-preview">
                <div className="sample-icon"><MicIcon size={17} /></div>
                <div className="sample-details"><strong>{sample.name}</strong><span>{sample.source} · {formatBytes(sample.size)}</span></div>
                <audio controls src={sample.url} aria-label={`Play ${sample.name}`} />
                <button className="clear-button" onClick={clearSample} aria-label="Remove sample">×</button>
              </div>
            )}
            {notice && <p className="notice" role="alert">{notice}</p>}
            <div className="workspace-footer">
              <span className="sample-tip"><span>✦</span> We look at rhythm, pitch, and pauses.</span>
              <button className="button button-coral" disabled={!sample || isAnalyzing} onClick={runAnalysis}>{isAnalyzing ? 'Reading your voice…' : 'Read the emotion'} <ArrowIcon /></button>
            </div>
          </div>

          <aside className="insights-card" aria-live="polite">
            <div className="insights-header"><div><span className="section-kicker">02 / Insight</span><h2>Emotional snapshot</h2></div><span className="insights-status">{analysis ? 'Complete' : 'Waiting'}</span></div>
            {analysis ? (
              <div className="analysis-result">
                <div className={`result-orb result-orb-${analysis.emotion.toLowerCase()}`}><span>{analysis.emotion.slice(0, 1)}</span></div>
                <span className="result-label">Primary signal</span>
                <h3>{analysis.emotion}</h3>
                <p className="result-description">Your sample carries a steady, grounded quality with room for connection.</p>
                <div className="confidence-row"><span>Signal confidence</span><strong>{analysis.confidence}%</strong></div>
                <div className={`confidence-track confidence-track-${analysis.emotion.toLowerCase()}`}><span className="confidence-fill" /></div>
                <div className="secondary-signals">{analysis.secondary.map((emotion) => <div className="secondary-row" key={emotion.label}><span><i className={`signal-dot signal-dot-${emotion.label.toLowerCase()}`} />{emotion.label}</span><strong>{emotion.score}%</strong></div>)}</div>
                <span className="result-disclaimer">Prototype estimate · not a clinical assessment</span>
              </div>
            ) : (
              <div className="insights-empty">
                <div className="empty-graphic"><span className="empty-ring ring-one" /><span className="empty-ring ring-two" /><span className="empty-ring ring-three" /><span className="empty-dot" /></div>
                <h3>Your readout will appear here.</h3>
                <p>Add a voice sample, then let VocalSense find the signals beneath the words.</p>
                <div className="signal-list"><span><i /> Tone</span><span><i /> Rhythm</span><span><i /> Energy</span></div>
              </div>
            )}
          </aside>
        </section>

        <section className="workflow-section" id="workflow">
          <div className="workflow-intro"><span className="section-kicker">A gentler way to listen</span><h2>From sound to <em>self-awareness.</em></h2><p>Designed to turn an ambiguous feeling into a useful starting point — in under a minute.</p></div>
          <div className="workflow-steps">
            <article className="workflow-step"><span className="step-number">01</span><div className="step-icon">↥</div><h3>Share a sample</h3><p>Upload a short clip or record right here in your browser.</p></article>
            <article className="workflow-step"><span className="step-number">02</span><div className="step-icon">◌</div><h3>We listen closely</h3><p>VocalSense notices the rhythm, pitch, and energy in your speech.</p></article>
            <article className="workflow-step"><span className="step-number">03</span><div className="step-icon">✦</div><h3>Find your signal</h3><p>Get a simple emotional snapshot that adds context to the moment.</p></article>
          </div>
        </section>

        <section className="history-section" id="history">
          <div className="history-heading"><div><span className="section-kicker">Your listening log</span><h2>Recent analyses</h2></div><button className="text-link">View all <ArrowIcon /></button></div>
          <div className="history-list">{recentAnalyses.map((item) => <div className="history-item" key={item.title}><div className={`history-signal history-signal-${item.detail.split(' ')[0].toLowerCase()}`}><span /><span /><span /></div><div className="history-name"><strong>{item.title}</strong><span>{item.detail}</span></div><time>{item.time}</time><button className="history-arrow" aria-label={`Open ${item.title}`}><ArrowIcon /></button></div>)}</div>
        </section>
      </main>

      <footer className="site-footer"><a className="brand" href="#top"><span className="brand-mark"><MicIcon size={15} /></span><span>vocal<span className="brand-accent">sense</span></span></a><span>Listen deeper. Live clearer.</span><span>© 2024 VocalSense</span></footer>
    </div>
  )
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0')
  const remainder = (seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainder}`
}

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
