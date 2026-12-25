
import { randomUUID, createHash } from 'crypto'
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

const MAX_PHOTO_SIZE = 4 * 1024 * 1024

async function hasValidSignature(file: File) {
  const bytes = new Uint8Array(
    await file.slice(0, 12).arrayBuffer()
  )

  if (file.type === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  }

  if (file.type === 'image/png') {
    return [137, 80, 78, 71, 13, 10, 26, 10]
      .every((byte, index) => bytes[index] === byte)
  }

  if (file.type === 'image/webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    )
  }

  return false
}

export async function POST(request: Request) {
  const uploadedFiles: string[] = []

  try {
    const contentLength = Number(request.headers.get('content-length') || 0)

    if (contentLength > 4.4 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Your photo is too large. Please use a smaller image.' },
        { status: 413 }
      )
    }

    const formData = await request.formData()

    const slug = String(formData.get('slug') || '').trim()
    const senderName = String(formData.get('senderName') || '').trim()
    const message = String(formData.get('message') || '').trim()

    const photoValue = formData.get('photo')

    if (!/^[a-f0-9]{16}$/i.test(slug)) {
      return NextResponse.json(
        { error: 'Invalid gift page.' },
        { status: 400 }
      )
    }

    if (!senderName || senderName.length > 60 || message.length > 3000) {
      return NextResponse.json(
        { error: 'Please check your name and message.' },
        { status: 400 }
      )
    }

    if (photoValue !== null && !(photoValue instanceof File)) {
      return NextResponse.json(
        { error: 'Invalid photo upload.' },
        { status: 400 }
      )
    }

    const photo =
      photoValue instanceof File && photoValue.size > 0
        ? photoValue
        : null

    if (!message && !photo) {
      return NextResponse.json(
        { error: 'Please add a letter or photo.' },
        { status: 400 }
      )
    }

    // RATE LIMIT: 5 submissions per visitor per hour.
    const forwardedFor = request.headers.get('x-forwarded-for')
    const realIp = request.headers.get('x-real-ip')
    const visitorIp = forwardedFor?.split(',')[0].trim() || realIp

    if (!visitorIp) {
      return NextResponse.json(
        { error: 'Unable to verify your connection. Please try again.' },
        { status: 503 }
      )
    }

    const visitorKey = createHash('sha256')
      .update(visitorIp)
      .digest('hex')

    const { data: allowed, error: limitError } = await supabaseAdmin.rpc(
      'check_gift_rate_limit',
      {
        p_key: visitorKey,
        p_limit: 5,
        p_window_seconds: 3600,
      }
    )

    if (limitError) {
      console.error('Rate limit error:', limitError)
      return NextResponse.json(
        { error: 'We could not process your gift. Please try again.' },
        { status: 503 }
      )
    }

    if (!allowed) {
      return NextResponse.json(
        { error: 'You have reached the submission limit. Please try again in an hour.' },
        { status: 429 }
      )
    }

    // PHOTO VALIDATION.
    if (
      photo &&
      (
        photo.size > MAX_PHOTO_SIZE ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) ||
        !(await hasValidSignature(photo))
      )
    ) {
      return NextResponse.json(
        { error: 'Photos must be valid JPG, PNG or WebP images under 4 MB.' },
        { status: 400 }
      )
    }

    // FIND RECIPIENT PAGE.
    const { data: page, error: pageError } = await supabaseAdmin
      .from('gift_pages')
      .select('id')
      .eq('public_slug', slug)
      .single()

    if (pageError || !page) {
      return NextResponse.json(
        { error: 'The recipient page could not be found.' },
        { status: 404 }
      )
    }

    let photoPath: string | null = null

    // UPLOAD PHOTO.
    if (photo) {
      const extensions: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      }

      photoPath = `${page.id}/${randomUUID()}.${extensions[photo.type]}`

      const { error } = await supabaseAdmin.storage
        .from('glow-gifts')
        .upload(photoPath, photo, {
          contentType: photo.type,
          upsert: false,
        })

      if (error) throw error

      uploadedFiles.push(photoPath)
    }

    // SAVE GIFT.
    const { error: giftError } = await supabaseAdmin
      .from('gift_page_gifts')
      .insert({
        page_id: page.id,
        sender_name: senderName,
        message: message || null,
        photo_url: photoPath,
        video_url: null,
      })

    if (giftError) throw giftError

    return NextResponse.json({
      success: true,
      message: 'Your gift has been saved!',
    })
  } catch (error) {
    if (uploadedFiles.length > 0) {
      await supabaseAdmin.storage
        .from('glow-gifts')
        .remove(uploadedFiles)
    }

    console.error('Gift saving error:', error)

    return NextResponse.json(
      { error: 'We could not save your gift. Please try again.' },
      { status: 500 }
    )
  }
}
