
import { createHash, timingSafeEqual } from 'crypto'
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; token: string }> }
) {
  try {
    const { slug, token } = await params

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { error: 'Invalid private link.' },
        { status: 404 }
      )
    }

    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex')

    const { data: page, error } = await supabaseAdmin
      .from('gift_pages')
      .select('id, owner_name, owner_token_hash')
      .eq('public_slug', slug)
      .single()

    if (error || !page) {
      return NextResponse.json(
        { error: 'Invalid private link.' },
        { status: 404 }
      )
    }

    const storedHash = Buffer.from(page.owner_token_hash, 'hex')
    const suppliedHash = Buffer.from(tokenHash, 'hex')

    if (
      storedHash.length !== suppliedHash.length ||
      !timingSafeEqual(storedHash, suppliedHash)
    ) {
      return NextResponse.json(
        { error: 'Invalid private link.' },
        { status: 404 }
      )
    }

    const dateParts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Lagos',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date())

    const dateValues = Object.fromEntries(
      dateParts.map(part => [part.type, part.value])
    )

    const today = `${dateValues.year}-${dateValues.month}-${dateValues.day}`
    const locked = today < '2027-01-01'

    const { data: gifts, error: giftsError } = await supabaseAdmin
      .from('gift_page_gifts')
      .select('id, sender_name, message, photo_url, created_at')
      .eq('page_id', page.id)
      .order('created_at', { ascending: false })

    if (giftsError) throw giftsError

    // Before January 1, return gift previews only.
    if (locked) {
      const previews = (gifts || []).map(gift => ({
        id: gift.id,
        sender_name: gift.sender_name,
        has_message: Boolean(gift.message),
        has_photo: Boolean(gift.photo_url),
        created_at: gift.created_at,
      }))

      return NextResponse.json({
        locked: true,
        ownerName: page.owner_name,
        gifts: previews,
        unlockDate: 'January 1, 2027',
      })
    }

    // After January 1, return the actual gifts.
    const giftsWithLinks = await Promise.all(
      (gifts || []).map(async gift => {
        let photoUrl = null

        if (gift.photo_url) {
          const { data, error } = await supabaseAdmin.storage
            .from('glow-gifts')
            .createSignedUrl(gift.photo_url, 3600)

          if (error) throw error
          photoUrl = data.signedUrl
        }

        return {
          ...gift,
          photo_url: photoUrl,
        }
      })
    )

    return NextResponse.json({
      locked: false,
      ownerName: page.owner_name,
      gifts: giftsWithLinks,
    })
  } catch (error) {
    console.error('Owner gifts error:', error)

    return NextResponse.json(
      { error: 'Could not load your gifts.' },
      { status: 500 }
    )
  }
}
