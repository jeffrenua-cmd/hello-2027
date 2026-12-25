
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  const { data, error } = await supabaseAdmin
    .from('gift_pages')
    .select('owner_name, public_slug')
    .eq('public_slug', slug)
    .single()

  if (error || !data) {
    return NextResponse.json(
      { error: 'This gift page could not be found.' },
      { status: 404 }
    )
  }

  return NextResponse.json({
    ownerName: data.owner_name,
  })
}
