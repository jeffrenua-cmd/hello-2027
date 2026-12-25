
import { randomUUID, createHash } from 'crypto'
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

const MAX_TOTAL_FILE_SIZE = 4 * 1024 * 1024

async function hasValidSignature(file: File, type: string) {
  const bytes = new Uint8Array(
    await file.slice(0, 12).arrayBuffer()
  )

  const matches = (signature: number[]) =>
    signature.every((byte, index) => bytes[index] === byte)

  if (type === 'image/jpeg') return matches([0xff, 0xd8, 0xff])

  if (type === 'image/png') {
    return matches([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  }

  if (type === 'image/webp') {
    return (
      matches([0x52, 0x49, 0x46, 0x46]) &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    )
  }

  if (type === 'video/mp4' || type === 'video/quicktime') {
    return (
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70
    )
  }

  if (type === 'video/webm') return matches([0x1a, 0x45, 0xdf, 0xa3])

  return false
}

export async function POST(request: Request) {
  const uploadedFiles: string[] = []

  try {
    const contentLength = Number(request.headers.get('content-length') || 0)

    if (contentLength > 4.4 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Your upload is too large. Please use smaller files.' },
        { status: 413 }
      )
    }

    const formData = await request.formData()

    const slug = String(formData.get('slug') || '').trim()
    const senderName = String(formData.get('senderName') || '').trim()
    const message = String(formData.get('message') || '').trim()

    const photoValue = formData.get('photo')
    const videoValue = formData.get('video')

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

    if (
      (photoValue !== null && !(photoValue instanceof File)) ||
      (videoValue !== null && !(videoValue instanceof File))
    ) {
      return NextResponse.json(
        { error: 'Invalid file upload.' },
        { status: 400 }
      )
    }

    const photo =
      photoValue instanceof File && photoValue.size > 0 ? photoValue : null

    const video =
      videoValue instanceof File && videoValue.size > 0 ? videoValue : null

    if (!message && !photo && !video) {
      return NextResponse.json(
        { error: 'Please add a letter, photo or video.' },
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

    // FILE SIZE VALIDATION.
    if (
      (photo && photo.size > MAX_TOTAL_FILE_SIZE) ||
      (video && video.size > MAX_TOTAL_FILE_SIZE) ||
      (photo && video && photo.size + video.size > MAX_TOTAL_FILE_SIZE)
    ) {
      return NextResponse.json(
        { error: 'Your combined photo and video size must be under 4 MB.' },
        { status: 400 }
      )
    }

    const allowedPhotoTypes = ['image/jpeg', 'image/png', 'image/webp']
    const allowedVideoTypes = ['video/mp4', 'video/webm', 'video/quicktime']

    if (
      photo &&
      (!allowedPhotoTypes.includes(photo.type) ||
        !(await hasValidSignature(photo, photo.type)))
    ) {
      return NextResponse.json(
        { error: 'Invalid photo. Use a genuine JPG, PNG or WebP image.' },
        { status: 400 }
      )
    }

    if (
      video &&
      (!allowedVideoTypes.includes(video.type) ||
        !(await hasValidSignature(video, video.type)))
    ) {
      return NextResponse.json(
        { error: 'Invalid video. Use a genuine MP4, WebM or MOV video.' },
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
    let videoPath: string | null = null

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

    // UPLOAD VIDEO.
    if (video) {
      const extensions: Record<string, string> = {
        'video/mp4': 'mp4',
        'video/webm': 'webm',
        'video/quicktime': 'mov',
      }

      videoPath = `${page.id}/${randomUUID()}.${extensions[video.type]}`

      const { error } = await supabaseAdmin.storage
        .from('glow-gifts')
        .upload(videoPath, video, {
          contentType: video.type,
          upsert: false,
        })

      if (error) throw error

      uploadedFiles.push(videoPath)
    }

    // SAVE GIFT.
    const { error: giftError } = await supabaseAdmin
      .from('gift_page_gifts')
      .insert({
        page_id: page.id,
        sender_name: senderName,
        message: message || null,
        photo_url: photoPath,
        video_url: videoPath,
      })

    if (giftError) throw giftError

    return NextResponse.json({
      success: true,
      message: 'Your gift has been saved!',
    })
  } catch (error) {
    if (uploadedFiles.length > 0) {
      const { error: cleanupError } = await supabaseAdmin.storage
        .from('glow-gifts')
        .remove(uploadedFiles)

      if (cleanupError) {
        console.error('File cleanup failed:', cleanupError)
      }
    }

    console.error('Gift saving error:', error)

    return NextResponse.json(
      { error: 'We could not save your gift. Please try again.' },
      { status: 500 }
    )
  }
}
