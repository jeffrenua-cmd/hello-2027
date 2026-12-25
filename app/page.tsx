
'use client'

import { useState } from 'react'

export default function Home() {
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function createPage() {
    if (!name.trim()) {
      setError('Please enter your name.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not create your page.')
      }

      sessionStorage.setItem('glowOwnerUrl', data.ownerUrl)

      window.location.href = `/created?public=${encodeURIComponent(data.publicUrl)}`
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setLoading(false)
    }
  }

  return (
    <main>
      <nav className="navbar">
        <a href="#" className="logo">GLOW<span>2027</span></a>
        <a href="#how-it-works" className="nav-link">How it works</a>
      </nav>

      <section className="hero">
        <div className="stars">✦　 ✧　　 ✦　　✧</div>
        <p className="eyebrow">✦ A NEW YEAR. A NEW KIND OF MAGIC ✦</p>

        <h1>Make someone's<br /><span>2027 unforgettable.</span></h1>

        <p className="intro">
          A little surprise can mean everything.
          Create your personal gift page, share your link
          and let the people you love make your New Year special.
        </p>

        <div className="create-form">
          <input
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
          />

          <button onClick={createPage} disabled={loading}>
            {loading ? 'Creating your page...' : 'Create My Gift Page →'}
          </button>

          {error && <p className="form-error">{error}</p>}
        </div>

        <div className="fireworks">
          <span>✧</span><span>✦</span><span>✧</span><span>✦</span><span>✧</span>
        </div>

        <div className="year">2027</div>
        <p className="hero-bottom">YOUR MOMENTS. YOUR PEOPLE. YOUR SURPRISES.</p>
      </section>

      <section className="how" id="how-it-works">
        <p className="eyebrow">SIMPLE. PERSONAL. MAGICAL.</p>
        <h2>How does it work?</h2>
        <p className="section-intro">
          Three simple steps to make someone's New Year special.
        </p>

        <div className="steps">
          <article className="step">
            <div className="step-icon">🌟</div>
            <h3>Create your page</h3>
            <p>Enter your name and get your own unique sharing link.</p>
          </article>

          <article className="step">
            <div className="step-icon">💌</div>
            <h3>Share the excitement</h3>
            <p>Send your link to friends and family so they can create digital gifts for you.</p>
          </article>

          <article className="step">
            <div className="step-icon">🎆</div>
            <h3>Unlock your surprises</h3>
            <p>On January 1, 2027, discover every gift sent to you.</p>
          </article>
        </div>
      </section>

      <section className="gift-section">
        <p className="eyebrow">A SURPRISE FROM SOMEONE SPECIAL</p>
        <h2>Every gift tells a story.</h2>
        <p>
          Heartfelt letters, beautiful memories, photos and video messages.
          There's no limit on how many surprises you can receive.
        </p>
        <div className="gift-types">
          <span>💌 Personal letters</span>
          <span>📸 Special memories</span>
          <span>🎥 Video messages</span>
          <span>✨ Creative surprises</span>
        </div>
      </section>

      <footer>
        <a href="#" className="logo">GLOW<span>2027</span></a>
        <p>A little magic goes a long way. ✨</p>
        <p>© 2026 Glow 2027</p>
      </footer>
    </main>
  )
}
