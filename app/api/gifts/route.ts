
import { randomUUID } from 'crypto'
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function POST(request: Request) {
  const uploadedFiles: string[] = []

  try {
    const formData = await request.formData()

    const slug = String(formData.get('slug') || '').trim()
    const senderName = String(formData.get('senderName') || '').trim()
    const message = String(formData.get('message') || '').trim()

    const photo = formData.get('photo')
    const video = formData.get('video')

    if (!slug || !senderName) {
      return NextResponse.json(
        { error: 'Missing page or sender information.' },
        { status: 400 }
      )
    }

    if (senderName.length > 60 || message.length > 3000) {
      return NextResponse.json(
        { error: 'Your name or message is too long.' },
        { status: 400 }
      )
    }

    if (
      !message &&
      !(photo instanceof File && photo.size > 0) &&
      !(video instanceof File && video.size > 0)
    ) {
      return NextResponse.json(
        { error: 'Please add a letter, photo or video.' },
        { status: 400 }
      )
    }

    // Find the recipient's page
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

    // Upload photo
    if (photo instanceof File && photo.size > 0) {
      const allowedPhotoTypes = [
        'image/jpeg',
        'image/png',
        'image/webp',
      ]

      if (
        !allowedPhotoTypes.includes(photo.type) ||
        photo.size > 5 * 1024 * 1024
      ) {
        return NextResponse.json(
          { error: 'Photos must be JPG, PNG or WebP and under 5 MB.' },
          { status: 400 }
        )
      }

      const extension = photo.type.split('/')[1]
      photoPath = `${page.id}/${randomUUID()}.${extension}`

      const { error } = await supabaseAdmin.storage
        .from('glow-gifts')
        .upload(photoPath, photo, {
          contentType: photo.type,
          upsert: false,
        })

      if (error) throw error

      uploadedFiles.push(photoPath)
    }

    // Upload video
    if (video instanceof File && video.size > 0) {
      const allowedVideoTypes = [
        'video/mp4',
        'video/webm',
        'video/quicktime',
      ]

      if (
        !allowedVideoTypes.includes(video.type) ||
        video.size > 25 * 1024 * 1024
      ) {
        return NextResponse.json(
          { error: 'Videos must be MP4, WebM or MOV and under 25 MB.' },
          { status: 400 }
        )
      }

      const extension =
        video.type === 'video/quicktime'
          ? 'mov'
          : video.type.split('/')[1]

      videoPath = `${page.id}/${randomUUID()}.${extension}`

      const { error } = await supabaseAdmin.storage
        .from('glow-gifts')
        .upload(videoPath, video, {
          contentType: video.type,
          upsert: false,
        })

      if (error) throw error

      uploadedFiles.push(videoPath)
    }

    // Save gift details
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
    // Remove uploaded files if saving the gift fails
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
