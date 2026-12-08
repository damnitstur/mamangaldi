import { NextRequest, NextResponse } from 'next/server';
import { getLocalVillas } from '@/lib/local-villas';

async function getVillasWithPricing(idsArray: string[]) {
    try {
        const villas = await getLocalVillas();
        if (idsArray.length === 0) {
            return villas;
        }
        return villas.filter((v: any) => idsArray.includes(v.id));
    } catch (error) {
        console.error('Error getting villas with pricing from JSON:', error);
        return [];
    }
}

function mapVillaData(villa: any) {
    const bp = villa.pricing || {};
    return {
        id: villa.id,
        villa_name: villa.name,
        villa_slug: villa.slug,
        villa_thumbnail: villa.thumbnail || villa.media?.thumbnail,
        pricing: {
            weekday: bp.weekday || 0,
            friday: bp.friday || 0,
            weekend: bp.weekend || 0,
            pricing_rules: bp.pricing_rules || [],
            updated_at: villa.updatedAt || new Date().toISOString(),
        },
        discounts: bp.discounts || [],
    };
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');
        const ids_str = searchParams.get('ids');

        let idsArray: string[] = [];
        if (id) {
            idsArray.push(id);
        } else if (ids_str) {
            idsArray = ids_str.split(',').map((s: string) => s.trim()).filter(Boolean);
        }

        const villas = await getVillasWithPricing(idsArray);
        const data = villas.map(mapVillaData);

        return NextResponse.json({ success: true, data, meta: { total_active: data.length } }, { status: 200 });
    } catch (error) {
        console.error('[Pricing API Error]', error);
        return NextResponse.json({ success: false, message: 'Internal Server Error', error: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { ids } = body;

        const incomingIds = ids;
        let idsArray: string[] = [];
        if (Array.isArray(incomingIds)) {
            idsArray = incomingIds.map((id: any) => String(id).trim()).filter(Boolean);
        } else if (typeof incomingIds === 'string') {
            idsArray = incomingIds.split(',').map((id: string) => id.trim()).filter(Boolean);
        }

        const villas = await getVillasWithPricing(idsArray);
        const data = villas.map(mapVillaData);

        return NextResponse.json({ success: true, data, meta: { total_active: data.length, source: 'local_json' } }, { status: 200 });
    } catch (error) {
        console.error('[Pricing API POST Error]', error);
        return NextResponse.json({ success: false, message: 'Internal Server Error', error: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
    }
}
