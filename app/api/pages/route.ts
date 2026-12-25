
import { createHash, randomBytes } from 'crypto'
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function POST(request: Request) {
  try {
    const body = await request.json()

    const ownerName =
      typeof body.name === 'string' ? body.name.trim() : ''

    if (!ownerName || ownerName.length > 60) {
      return NextResponse.json(
        { error: 'Please enter a name between 1 and 60 characters.' },
        { status: 400 }
      )
    }

    // Generate unique public link identifier
    const publicSlug = randomBytes(8).toString('hex')

    // Generate private owner access token
    const ownerToken = randomBytes(32).toString('hex')

    // Store only the hash of the private token
    const ownerTokenHash = createHash('sha256')
      .update(ownerToken)
      .digest('hex')

    const { error } = await supabaseAdmin
      .from('gift_pages')
      .insert({
        owner_name: ownerName,
        public_slug: publicSlug,
        owner_token_hash: ownerTokenHash,
      })

    if (error) {
  console.error('Page creation failed:', error)

  return NextResponse.json(
    {
      error: 'Could not create your page.',
      details: error.message,
    },
    { status: 500 }
  )
}

    const baseUrl = new URL(request.url).origin

    return NextResponse.json({
      success: true,
      publicUrl: `${baseUrl}/p/${publicSlug}`,
      ownerUrl: `${baseUrl}/owner/${publicSlug}/${ownerToken}`,
    })
  } catch {
    return NextResponse.json(
      { error: 'Something went wrong.' },
      { status: 500 }
    )
  }
}
