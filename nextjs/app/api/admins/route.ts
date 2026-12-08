import { NextResponse } from 'next/server'
import { fetchAvailableAdminsFromR2 } from '@/app/lib/whatsapp-admins'

// Pure On-Demand ISR: Cached until explicitly revalidated via /api/admin/revalidate
export const revalidate = false

export async function GET() {
  try {
    const admins = await fetchAvailableAdminsFromR2()
    return NextResponse.json({
      success: true,
      data: admins,
    })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message, data: [] },
      { status: 500 }
    )
  }
}
