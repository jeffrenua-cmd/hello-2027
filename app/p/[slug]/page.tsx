
'use client'

import { useEffect, useState } from 'react'

export default function GiftPage() {
  const [slug, setSlug] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [senderName, setSenderName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [continued, setContinued] = useState(false)

  const [message, setMessage] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [video, setVideo] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [videoPreview, setVideoPreview] = useState('')
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)

  // Get the page slug from the URL
  useEffect(() => {
    const currentSlug =
      window.location.pathname.split('/').pop() || ''

    setSlug(currentSlug)
  }, [])

  // Load recipient's name
  useEffect(() => {
    if (!slug) return

    async function loadPage() {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(
          `/api/pages/${encodeURIComponent(slug)}`
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Gift page not found.')
        }

        setOwnerName(data.ownerName)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Something went wrong.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadPage()
  }, [slug])

  // Create photo preview
  useEffect(() => {
    if (!photo) {
      setPhotoPreview('')
      return
    }

    const url = URL.createObjectURL(photo)
    setPhotoPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [photo])

  // Create video preview
  useEffect(() => {
    if (!video) {
      setVideoPreview('')
      return
    }

    const url = URL.createObjectURL(video)
    setVideoPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [video])

  // Continue after entering sender's name
  function continueToGift() {
    const cleanName = senderName.trim()

    if (!cleanName) {
      setError('Please enter your name first.')
      return
    }

    setSenderName(cleanName)
    setError('')
    setContinued(true)
  }

  // Save and send the gift
  async function sendGift() {
    if (!message.trim() && !photo && !video) {
      setError('Please add a letter, photo or video.')
      return
    }

    setSaving(true)
    setError('')

    try {
      const formData = new FormData()

      formData.append('slug', slug)
      formData.append('senderName', senderName)
      formData.append('message', message)

      if (photo) formData.append('photo', photo)
      if (video) formData.append('video', video)

      const response = await fetch('/api/gifts', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || 'Could not send your gift.'
        )
      }

      setSuccess(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Loading screen
  if (loading) {
    return (
      <main className="gift-page">
        <p>Preparing something magical...</p>
      </main>
    )
  }

  // Error screen
  if (error && !ownerName) {
    return (
      <main className="gift-page">
        <div className="gift-card">
          <h1>Oops!</h1>
          <p className="gift-description">{error}</p>
          <a href="/" className="secondary-btn">
            Back to homepage
          </a>
        </div>
      </main>
    )
  }

  // Successful gift screen
  if (success) {
    return (
      <main className="gift-page">
        <div className="gift-card">
          <div className="gift-symbol">✧</div>

          <p className="gift-eyebrow">
            A LITTLE MAGIC DELIVERED
          </p>

          <h1>
            Your gift has been <span>sent!</span>
          </h1>

          <p className="gift-description">
            Thank you, {senderName}. Your surprise for {ownerName}
            {' '}has been safely saved.
          </p>

          <div className="name-divider">✦ ✧ ✦</div>

          <p className="gift-note">
            Your gift will be waiting for them on January 1, 2027.
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="gift-page">
      <div className="gift-stars">
        ✦　 ✧　　 ✦　　✧　 ✦
      </div>

      <div className="gift-brand">
        GLOW <span>2027</span>
      </div>

      <div className="gift-card">
        <div className="gift-symbol">✧</div>

        {!continued ? (
          <>
            <p className="gift-eyebrow">
              A LITTLE SURPRISE IS WAITING
            </p>

            <h1>
              Someone special,
              <br />
              <span>{ownerName}</span>
              <br />
              is waiting for you!
            </h1>

            <p className="gift-description">
              You're about to make someone's New Year a little
              more magical. Let's make it personal.
            </p>

            <div className="name-divider">✦ ✧ ✦</div>

            <label className="gift-label" htmlFor="senderName">
              FIRST, WHAT SHOULD WE CALL YOU?
            </label>

            <input
              id="senderName"
              className="gift-input"
              type="text"
              placeholder="Enter your beautiful name"
              value={senderName}
              onChange={(e) => {
                setSenderName(e.target.value)
                setError('')
              }}
              maxLength={60}
            />

            {error && (
              <p className="gift-error">{error}</p>
            )}

            <button
              className="gift-button"
              onClick={continueToGift}
            >
              Continue to your gift <span>→</span>
            </button>

            <p className="gift-note">
              Your name will appear with the gift you send.
            </p>
          </>
        ) : (
          <>
            <p className="gift-eyebrow">
              CREATE A GIFT FOR {ownerName.toUpperCase()}
            </p>

            <h1>
              Make it <span>personal.</span>
            </h1>

            <p className="gift-description">
              Write something heartfelt, share a memory,
              or add a video message.
            </p>

            <div className="name-divider">✦ ✧ ✦</div>

            <label className="gift-label" htmlFor="giftMessage">
              YOUR PERSONAL LETTER
            </label>

            <textarea
              id="giftMessage"
              className="gift-input"
              placeholder="Write something special..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
              maxLength={3000}
            />

            <p className="gift-note">
              {message.length}/3000 characters
            </p>

            <div className="gift-upload">
              <label className="gift-label" htmlFor="giftPhoto">
                ADD A PHOTO
              </label>

              <input
                id="giftPhoto"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  setPhoto(e.target.files?.[0] || null)
                }}
              />

              {photoPreview && (
                <div className="gift-preview">
                  <img
                    src={photoPreview}
                    alt="Your selected gift photo"
                  />

                  <button
                    type="button"
                    onClick={() => setPhoto(null)}
                  >
                    Remove photo
                  </button>
                </div>
              )}
            </div>

            <div className="gift-upload">
              <label className="gift-label" htmlFor="giftVideo">
                ADD A VIDEO
              </label>

              <input
                id="giftVideo"
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(e) => {
                  setVideo(e.target.files?.[0] || null)
                }}
              />

              {videoPreview && (
                <div className="gift-preview">
                  <video src={videoPreview} controls />

                  <button
                    type="button"
                    onClick={() => setVideo(null)}
                  >
                    Remove video
                  </button>
                </div>
              )}
            </div>

            <p className="gift-note">
              Sending as {senderName}
            </p>

            {error && (
              <p className="gift-error">{error}</p>
            )}

            <button
              className="gift-button"
              type="button"
              onClick={sendGift}
              disabled={saving}
            >
              {saving ? 'Sending your gift...' : 'Send my gift →'}
            </button>
          </>
        )}
      </div>

      <p className="gift-footer">
        MADE WITH LOVE FOR A BRIGHTER 2027 ✨
      </p>
    </main>
  )
}
