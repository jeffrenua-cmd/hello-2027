
'use client'

import { useEffect, useState } from 'react'

type Gift = {
  id: string
  sender_name: string
  message: string | null
  photo_url: string | null
  video_url: string | null
  created_at: string
}

export default function OwnerPage() {
  const [slug, setSlug] = useState('')
  const [token, setToken] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [gifts, setGifts] = useState<Gift[]>([])
  const [locked, setLocked] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const parts = window.location.pathname.split('/').filter(Boolean)

    if (parts.length !== 4) {
      setError('This private link is invalid.')
      setLoading(false)
      return
    }

    setSlug(parts[1])
    setToken(parts[2])
  }, [])

  useEffect(() => {
    if (!slug || !token) return

    async function loadGifts() {
      try {
        const response = await fetch(
          `/api/owner/${slug}/${token}`,
          { cache: 'no-store' }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Could not load your gifts.')
        }

        setOwnerName(data.ownerName)
        setLocked(data.locked)

        if (!data.locked) {
          setGifts(data.gifts || [])
        }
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

    loadGifts()
  }, [slug, token])

  if (loading) {
    return (
      <main className="gift-page">
        <div className="gift-card">
          <p className="gift-eyebrow">GLOW 2027</p>
          <h1>Opening your gifts...</h1>
          <p className="gift-description">
            A little magic is on its way.
          </p>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="gift-page">
        <div className="gift-card">
          <div className="gift-symbol">✧</div>
          <h1>Unable to open your page</h1>
          <p className="gift-description">{error}</p>
        </div>
      </main>
    )
  }

  if (locked) {
    return (
      <main className="gift-page">
        <div className="gift-card">
          <div className="gift-symbol">✧</div>
          <p className="gift-eyebrow">SOMETHING SPECIAL AWAITS</p>
          <h1>
            {ownerName}, your gifts are <span>waiting!</span>
          </h1>
          <p className="gift-description">
            Your friends and family have left something special
            for you. Your collection will unlock on January 1, 2027.
          </p>
          <div className="name-divider">✦ ✧ ✦</div>
          <p className="gift-note">A new year. A little more magic.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="gift-page">
      <div className="gift-card owner-card">
        <div className="gift-symbol">✧</div>
        <p className="gift-eyebrow">YOUR GLOW 2027 COLLECTION</p>
        <h1>
          Happy New Year, <span>{ownerName}!</span>
        </h1>
        <p className="gift-description">
          These special messages and memories were sent just for you.
        </p>

        <div className="name-divider">✦ ✧ ✦</div>

        <h2 className="owner-count">
          {gifts.length} {gifts.length === 1 ? 'gift' : 'gifts'} received
        </h2>

        {gifts.length === 0 ? (
          <p className="gift-note">
            Your collection is waiting for its first surprise.
          </p>
        ) : (
          <div className="owner-gifts">
            {gifts.map((gift) => (
              <article className="owner-gift" key={gift.id}>
                <p className="gift-eyebrow">A GIFT FROM</p>
                <h2>{gift.sender_name}</h2>

                {gift.message && (
                  <p className="owner-message">{gift.message}</p>
                )}

                {gift.photo_url && (
                  <img
                    className="owner-photo"
                    src={gift.photo_url}
                    alt={`A photo sent by ${gift.sender_name}`}
                  />
                )}

                {gift.video_url && (
                  <video
                    className="owner-video"
                    src={gift.video_url}
                    controls
                  />
                )}

                <p className="gift-date">
                  {new Date(gift.created_at).toLocaleDateString()}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
