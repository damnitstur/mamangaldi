import { NextRequest, NextResponse } from 'next/server';

/**
 * Test endpoint untuk debug pricing API
 * GET /api/test-pricing?ids=v-001,v-002
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const ids = searchParams.get('ids') || 'v-001,v-002';

        const apiBase = process.env.INTERNAL_API_BASE_URL || process.env.NEXT_PUBLIC_ADMIN_URL || 'https://project.itstur.tech/api';
        const apiKey = process.env.PUBLIC_API_KEY || '';

        console.log('🔍 [TEST] Testing pricing endpoint...');
        console.log('🔍 [TEST] API Base:', apiBase);
        console.log('🔍 [TEST] API Key:', apiKey ? '✓ SET' : '✗ NOT SET');
        console.log('🔍 [TEST] IDs:', ids);

        const url = new URL(`${apiBase}/pricing`);
        url.searchParams.set('ids', ids);

        console.log('🔍 [TEST] Full URL:', url.toString());

        const response = await fetch(url.toString(), {
            headers: {
                'X-Public-Api-Key': apiKey,
                Accept: 'application/json',
            },
        });

        console.log('🔍 [TEST] Response Status:', response.status);
        console.log('🔍 [TEST] Response Headers:', Object.fromEntries(response.headers));

        const data = await response.json();

        console.log('🔍 [TEST] Response Data:', JSON.stringify(data, null, 2));

        return NextResponse.json({
            status: response.status,
            headers: Object.fromEntries(response.headers),
            data: data,
            debug: {
                apiBase,
                apiKeySet: !!apiKey,
                ids,
                url: url.toString(),
            },
        });
    } catch (error) {
        console.error('❌ [TEST] Error:', error);
        return NextResponse.json(
            {
                error: error instanceof Error ? error.message : 'Unknown error',
                stack: error instanceof Error ? error.stack : undefined,
            },
            { status: 500 }
        );
    }
}
