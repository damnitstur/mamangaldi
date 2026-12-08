import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const type = body.type || 'all';
    const slug = body.slug;

    const secret = body.secret || request.headers.get('x-revalidate-secret') || (request.headers.get('authorization')?.startsWith('Bearer ') ? request.headers.get('authorization')?.slice(7) : null);
    if (process.env.REVALIDATE_SECRET && secret && secret !== process.env.REVALIDATE_SECRET) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Invalid revalidate secret' }, { status: 401 });
    }

    console.log(`[Revalidate] Triggered for type: ${type}, slug: ${slug || 'none'}`);

    // 1. Revalidate all fetch caches tagged with 'r2-json'
    try {
      (revalidateTag as any)('r2-json', 'default');
      (revalidateTag as any)('r2-json', 'max');
      if (slug) {
        (revalidateTag as any)(`r2-availability-${slug}`, 'default');
      }
    } catch (tagErr) {
      console.warn('[Revalidate] revalidateTag error:', tagErr);
    }

    // 2. Revalidate pages (both static roots and dynamic templates)
    revalidatePath('/', 'layout');
    revalidatePath('/', 'page');
    revalidatePath('/villas', 'page');
    revalidatePath('/gallery', 'page');
    revalidatePath('/calendar', 'page');
    revalidatePath('/villa/[id]', 'page');
    revalidatePath('/calendar/[id]', 'page');

    // 3. Revalidate specific API routes that Next.js caches
    revalidatePath('/api/villas', 'page');
    revalidatePath('/api/admins', 'page');
    revalidatePath('/api/availability', 'page');
    revalidatePath('/api/gallery', 'page');
    revalidatePath('/api/gallery/calendar-thumbs', 'page');

    if (slug) {
      revalidatePath(`/villa/${slug}`, 'page');
      revalidatePath(`/calendar/${slug}`, 'page');
      revalidatePath(`/api/villas/${slug}`, 'page');
    }

    return NextResponse.json({
      success: true,
      message: `Next.js cache revalidated successfully for type: ${type}`,
    });
  } catch (error: any) {
    console.error('[Revalidate] Error processing request:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
