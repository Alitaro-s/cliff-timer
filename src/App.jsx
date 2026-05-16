import { useState, useRef, useCallback } from 'react'
import './App.css'

const HISTORY_MAX = 5
const SWIPE_OPEN = -76
const SWIPE_THRESH = -40

function CliffIcon() {
  return (
    <svg className="cliff-icon" viewBox="0 0 66 38" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M2 36 L2 12 L20 12 L20 36"
        stroke="currentColor" strokeWidth="2.5"
        strokeLinecap="round" strokeLinejoin="round"
      />
      <line x1="20" y1="36" x2="64" y2="36"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.28"
      />
      <line x1="24" y1="12" x2="33" y2="12"
        stroke="var(--accent)" strokeWidth="2" strokeLinecap="round"
      />
      <line x1="28.5" y1="14" x2="28.5" y2="32"
        stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="3 2.5"
      />
      <line x1="24" y1="34" x2="33" y2="34"
        stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"
      />
      <circle cx="52" cy="16" r="4.5" fill="var(--accent)" />
      <line x1="52" y1="22" x2="52" y2="31"
        stroke="var(--accent)" strokeWidth="1.5"
        strokeDasharray="2.5 2.5" strokeLinecap="round" opacity="0.5"
      />
    </svg>
  )
}

function formatTime(ms) {
  const absMs = Math.max(0, ms)
  const totalSec = Math.floor(absMs / 1000)
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  const millis = Math.floor(absMs % 1000)
  const secStr = String(sec).padStart(2, '0')
  const milStr = String(millis).padStart(3, '0')
  return min > 0 ? `${min}:${secStr}.${milStr}` : `${secStr}.${milStr}`
}

function calcHeight(ms) {
  const t = ms / 1000
  return { seconds: t, meters: 4.9 * t * t, feet: 16.087 * t * t }
}

export default function App() {
  const [phase, setPhase] = useState('idle')
  const [elapsed, setElapsed] = useState(0)
  const [unit, setUnit] = useState('m')
  const [history, setHistory] = useState([])
  const [howToOpen, setHowToOpen] = useState(false)
  const [pulsing, setPulsing] = useState(false)
  const [editingNameId, setEditingNameId] = useState(null)
  const [editingNameValue, setEditingNameValue] = useState('')
  const [swipeOpenId, setSwipeOpenId] = useState(null)
  const [swipingId, setSwipingId] = useState(null)
  const [swipeDx, setSwipeDx] = useState(0)
  const [confirmClearAll, setConfirmClearAll] = useState(false)

  const startRef = useRef(null)
  const rafRef = useRef(null)
  const resultRef = useRef(null)
  const measureCountRef = useRef(0)
  const touchRef = useRef({ startX: 0, startY: 0, dir: null })
  const sheetRef = useRef(null)
  const sheetDragRef = useRef({ startY: 0, dragging: false })

  const triggerPulse = () => {
    setPulsing(true)
    setTimeout(() => setPulsing(false), 300)
  }

  const handleStart = useCallback(() => {
    triggerPulse()
    startRef.current = performance.now()
    const tick = () => {
      setElapsed(performance.now() - startRef.current)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    setPhase('running')
  }, [])

  const handleStop = useCallback(() => {
    const ms = performance.now() - startRef.current
    cancelAnimationFrame(rafRef.current)
    const result = calcHeight(ms)
    resultRef.current = result
    setElapsed(ms)
    measureCountRef.current += 1
    const num = measureCountRef.current
    setHistory(prev =>
      [{ id: Date.now(), ...result, name: '', num }, ...prev].slice(0, HISTORY_MAX)
    )
    triggerPulse()
    setPhase('stopped')
  }, [])

  const handleReset = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    resultRef.current = null
    triggerPulse()
    setElapsed(0)
    setPhase('idle')
  }, [])

  const confirmName = (id) => {
    setHistory(prev =>
      prev.map(item => item.id === id ? { ...item, name: editingNameValue.trim() } : item)
    )
    setEditingNameId(null)
    setEditingNameValue('')
  }

  const deleteItem = (id) => {
    setSwipeOpenId(null)
    setHistory(prev =>
      prev.map(item => item.id === id ? { ...item, _removing: true } : item)
    )
    setTimeout(() => {
      setHistory(prev => prev.filter(item => item.id !== id))
    }, 350)
  }

  const clearAll = () => {
    setConfirmClearAll(false)
    setSwipeOpenId(null)
    setHistory([])
  }

  const rowStyle = (id) => {
    if (swipingId === id) {
      return { transform: `translateX(${swipeDx}px)`, transition: 'none' }
    }
    if (swipeOpenId === id) {
      return { transform: `translateX(${SWIPE_OPEN}px)` }
    }
    return { transform: 'translateX(0px)' }
  }

  const handleTouchStart = (e, id) => {
    if (swipeOpenId && swipeOpenId !== id) setSwipeOpenId(null)
    const t = e.touches[0]
    touchRef.current = { startX: t.clientX, startY: t.clientY, dir: null }
    setSwipingId(id)
    setSwipeDx(swipeOpenId === id ? SWIPE_OPEN : 0)
  }

  const handleTouchMove = (e, id) => {
    if (swipingId !== id) return
    const t = e.touches[0]
    const dx = t.clientX - touchRef.current.startX
    const dy = t.clientY - touchRef.current.startY
    if (touchRef.current.dir === null) {
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return
      touchRef.current.dir = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v'
    }
    if (touchRef.current.dir === 'v') { setSwipingId(null); return }
    const base = swipeOpenId === id ? SWIPE_OPEN : 0
    setSwipeDx(Math.min(0, Math.max(SWIPE_OPEN * 1.15, base + dx)))
  }

  const handleTouchEnd = (e, id) => {
    if (swipingId !== id) return
    setSwipingId(null)
    setSwipeOpenId(swipeDx <= SWIPE_THRESH ? id : null)
  }

  const handleSheetPointerDown = (e) => {
    sheetDragRef.current.startY = e.clientY
    sheetDragRef.current.dragging = true
    e.currentTarget.setPointerCapture(e.pointerId)
    if (sheetRef.current) sheetRef.current.style.transition = 'none'
  }

  const handleSheetPointerMove = (e) => {
    if (!sheetDragRef.current.dragging) return
    e.preventDefault()
    const dy = Math.max(0, e.clientY - sheetDragRef.current.startY)
    if (sheetRef.current) sheetRef.current.style.transform = `translateY(${dy}px)`
  }

  const handleSheetPointerUp = (e) => {
    if (!sheetDragRef.current.dragging) return
    sheetDragRef.current.dragging = false
    const dy = Math.max(0, e.clientY - sheetDragRef.current.startY)
    if (!sheetRef.current) return
    sheetRef.current.style.transition = ''
    if (dy > 100) {
      sheetRef.current.style.transform = 'translateY(100%)'
      setTimeout(() => {
        setHowToOpen(false)
        if (sheetRef.current) {
          sheetRef.current.style.transform = ''
          sheetRef.current.style.transition = ''
        }
      }, 380)
    } else {
      sheetRef.current.style.transform = 'translateY(0)'
      setTimeout(() => {
        if (sheetRef.current) sheetRef.current.style.transform = ''
      }, 380)
    }
  }

  const result = phase === 'stopped' ? resultRef.current : null

  return (
    <div className="app" data-phase={phase}>

      <header className="hdr">
        <CliffIcon />
        <span className="hdr-title">CLIFF TIMER</span>
        <div className={`rec-dot${phase === 'running' ? ' active' : ''}`} />
        <button className="help-btn" onClick={() => setHowToOpen(true)} aria-label="How to use">
          <svg className="help-icon" viewBox="0 0 18 18" fill="none">
            <circle cx="9" cy="9" r="7.5" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M9 8v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
            <circle cx="9" cy="5.5" r="0.85" fill="currentColor"/>
          </svg>
        </button>
      </header>

      <main className="main">

        <section className="timer-card">
          <span className="timer-badge">
            {phase === 'idle'    && 'READY'}
            {phase === 'running' && 'TIMING'}
            {phase === 'stopped' && 'RESULT'}
          </span>
          <div className="timer-face">{formatTime(elapsed)}</div>
          <span className="timer-sub">sec . ms</span>
        </section>

        <p className="hint">
          {phase === 'idle'    && 'Drop the stone — tap START the moment you release it'}
          {phase === 'running' && 'Tap STOP the instant you hear it hit the ground'}
        </p>

        {phase !== 'stopped' && (
          <button
            className={`btn-action btn--${phase}${pulsing ? ' tapped' : ''}`}
            onClick={phase === 'idle' ? handleStart : handleStop}
          >
            {phase === 'idle' ? 'START' : 'STOP'}
          </button>
        )}

        {result && (
          <div className="result-card">
            <div className="unit-tabs">
              {[['m', 'M'], ['ft', 'FT']].map(([val, label]) => (
                <button
                  key={val}
                  className={`unit-tab${unit === val ? ' active' : ''}`}
                  onClick={() => setUnit(val)}
                >
                  {label}
                </button>
              ))}
            </div>
            {unit === 'm' && (
              <div className="result-row">
                <span className="result-num">{result.meters.toFixed(1)}</span>
                <span className="result-unit">meters</span>
              </div>
            )}
            {unit === 'ft' && (
              <div className="result-row">
                <span className="result-num">{result.feet.toFixed(1)}</span>
                <span className="result-unit">feet</span>
              </div>
            )}
          </div>
        )}

        {phase === 'stopped' && (
          <button
            className={`btn-reset${pulsing ? ' tapped' : ''}`}
            onClick={handleReset}
          >
            ↺ Measure Again
          </button>
        )}

        {history.length > 0 && (
          <section className="history">

            <div className="history-header">
              <h3 className="section-label">Session History</h3>
              {confirmClearAll ? (
                <div className="clear-confirm">
                  <span className="clear-confirm-text">Clear all?</span>
                  <button className="clear-cancel-btn" onClick={() => setConfirmClearAll(false)}>Cancel</button>
                  <button className="clear-go-btn" onClick={clearAll}>Clear</button>
                </div>
              ) : (
                <button className="clear-all-btn" onClick={() => setConfirmClearAll(true)}>
                  Clear All
                </button>
              )}
            </div>

            {history.map((item, i) => {
              const isEditing = editingNameId === item.id
              const displayName = item.name || `Measurement #${item.num}`
              return (
                <div
                  key={item.id}
                  className={`swipe-wrapper${item._removing ? ' removing' : ''}${i === 0 ? ' latest' : ''}`}
                >
                  <div
                    className="history-row"
                    style={rowStyle(item.id)}
                    onTouchStart={e => handleTouchStart(e, item.id)}
                    onTouchMove={e => handleTouchMove(e, item.id)}
                    onTouchEnd={e => handleTouchEnd(e, item.id)}
                  >
                    <div className="h-main">
                      <div className="h-top">
                        <span className="h-rank">#{i + 1}</span>
                        {isEditing ? (
                          <input
                            className="h-name-input"
                            value={editingNameValue}
                            maxLength={30}
                            autoFocus
                            onChange={e => setEditingNameValue(e.target.value)}
                            onBlur={() => confirmName(item.id)}
                            onKeyDown={e => e.key === 'Enter' && confirmName(item.id)}
                          />
                        ) : (
                          <span
                            className="h-name"
                            onClick={() => {
                              setEditingNameId(item.id)
                              setEditingNameValue(item.name)
                            }}
                          >
                            {displayName}
                          </span>
                        )}
                      </div>
                      <div className="h-bottom">
                        <span className="h-time">{item.seconds.toFixed(3)} s</span>
                        <span className="h-vals">{item.meters.toFixed(1)} m / {item.feet.toFixed(1)} ft</span>
                      </div>
                    </div>
                  </div>
                  <button
                    className="swipe-delete-btn"
                    onClick={() => deleteItem(item.id)}
                  >
                    Delete
                  </button>
                </div>
              )
            })}

          </section>
        )}

        <div className="safe-bottom" />
      </main>

      {/* Bottom sheet modal — always in DOM, animated via CSS class */}
      <div
        className={`sheet-overlay${howToOpen ? ' open' : ''}`}
        onClick={() => setHowToOpen(false)}
      >
        <div
          className="bottom-sheet"
          ref={sheetRef}
          onClick={e => e.stopPropagation()}
        >
          <div
            className="sheet-drag-zone"
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={handleSheetPointerUp}
          >
            <div className="sheet-handle" />
            <div className="sheet-header">
              <span className="sheet-title">How to Use</span>
              <button className="sheet-close" onClick={() => setHowToOpen(false)}>✕</button>
            </div>
          </div>
          <div className="sheet-body">
            <ol>
              <li>Stand safely at the edge of a cliff or tall structure.</li>
              <li>Hold a stone over the edge, ready to drop.</li>
              <li>Tap <strong>START</strong> the exact moment you release it.</li>
              <li>Listen carefully. Tap <strong>STOP</strong> the instant you hear impact.</li>
              <li>Read the calculated height.</li>
            </ol>
            <p className="formula">
              h = ½ × g × t²<br />
              h = 4.9 × t² (meters)<br />
              h = 16.087 × t² (feet)
            </p>
            <p className="caution">
              ⚠ Reaction time (~0.2 s) adds error. Best for drops over 5 s.
            </p>
            <p className="sheet-footer">© Ali Saad</p>
          </div>
        </div>
      </div>
    </div>
  )
}
