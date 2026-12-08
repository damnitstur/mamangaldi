import { NextRequest, NextResponse } from 'next/server';

// GET - Get all wishlists from cookie storage
export async function GET(request: NextRequest) {
  try {
    const wishlistCookie = request.cookies.get('wishlist_items')?.value;
    const wishlist = wishlistCookie ? JSON.parse(wishlistCookie) : [];
    return NextResponse.json({ data: wishlist });
  } catch (error) {
    console.error('Error fetching wishlists from cookies:', error);
    return NextResponse.json({ data: [] });
  }
}

// POST - Add to wishlist in cookie storage
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { villaId, villaSlug, villaName } = body;

    if (!villaId) {
      return NextResponse.json(
        { error: 'villaId is required' },
        { status: 400 }
      );
    }

    const wishlistCookie = request.cookies.get('wishlist_items')?.value;
    let wishlist = wishlistCookie ? JSON.parse(wishlistCookie) : [];

    // Check if already in wishlist
    const existing = wishlist.find((item: any) => item.villaId === villaId);
    if (existing) {
      return NextResponse.json(
        { error: 'Already in wishlist', data: existing },
        { status: 409 }
      );
    }

    // Add new item
    const newItem = {
      id: `wish_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      sessionId: 'cookie_session',
      villaId,
      villaSlug,
      villaName,
      createdAt: new Date().toISOString(),
    };

    wishlist.unshift(newItem);

    const response = NextResponse.json({ data: newItem });
    response.cookies.set('wishlist_items', JSON.stringify(wishlist), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365, // 1 year
    });

    return response;
  } catch (error) {
    console.error('Error adding to wishlist cookie:', error);
    return NextResponse.json(
      { error: 'Failed to add to wishlist' },
      { status: 500 }
    );
  }
}

// DELETE - Remove from wishlist in cookie storage
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const villaId = searchParams.get('villaId');

    if (!villaId) {
      return NextResponse.json(
        { error: 'villaId is required' },
        { status: 400 }
      );
    }

    const wishlistCookie = request.cookies.get('wishlist_items')?.value;
    let wishlist = wishlistCookie ? JSON.parse(wishlistCookie) : [];

    wishlist = wishlist.filter((item: any) => item.villaId !== villaId);

    const response = NextResponse.json({ success: true });
    response.cookies.set('wishlist_items', JSON.stringify(wishlist), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365, // 1 year
    });

    return response;
  } catch (error) {
    console.error('Error removing from wishlist cookie:', error);
    return NextResponse.json(
      { error: 'Failed to remove from wishlist' },
      { status: 500 }
    );
  }
}
