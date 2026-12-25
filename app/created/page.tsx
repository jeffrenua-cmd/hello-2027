
'use client'

import { useEffect, useState } from 'react'

export default function CreatedPage() {
  const [publicUrl, setPublicUrl] = useState('')
  const [ownerUrl, setOwnerUrl] = useState('')

  useEffect(() => {
    setPublicUrl(new URLSearchParams(window.location.search).get('public') || '')
    setOwnerUrl(sessionStorage.getItem('glowOwnerUrl') || '')
  }, [])

  function copyLink(link: string) {
    navigator.clipboard.writeText(link)
    alert('Link copied!')
  }

  return (
    <main className="hero">
      <p className="eyebrow">✦ YOUR GLOW 2027 PAGE IS READY ✦</p>
      <h1>Your page is <span>created!</span></h1>

      <p className="intro">
        Share your gift link with friends and family.
        They'll be able to send you special digital surprises.
      </p>

      <div className="create-form">
        <h3>Your public gift link</h3>
        <input readOnly value={publicUrl} />
        <button onClick={() => copyLink(publicUrl)} disabled={!publicUrl}>
          Copy Gift Link
        </button>

        <h3>Your private owner link</h3>
        <input readOnly value={ownerUrl} />
        <button onClick={() => copyLink(ownerUrl)} disabled={!ownerUrl}>
          Copy Owner Link
        </button>

        <p className="form-error">
          Keep your owner link private. Anyone with it may be able to access your gifts.
          Save it somewhere safe.
        </p>
      </div>

      <a href="/" className="secondary-btn">Back to homepage</a>
    </main>
  )
}
