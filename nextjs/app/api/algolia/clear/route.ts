import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)

const ALGOLIA_APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || ''
const ALGOLIA_ADMIN_API_KEY = process.env.ALGOLIA_ADMIN_API_KEY || ''
const ALGOLIA_INDEX_NAME = process.env.NEXT_PUBLIC_ALGOLIA_INDEX_NAME || 'villas'
const ALGOLIA_GALLERY_INDEX_NAME = process.env.NEXT_PUBLIC_ALGOLIA_GALLERY_INDEX_NAME || 'gallery'

export async function POST(request: NextRequest) {
    try {
        const secretToken = request.headers.get('x-revalidate-secret') || request.nextUrl.searchParams.get('secret')
        const isValidSecret = secretToken && secretToken === process.env.REVALIDATE_SECRET

        if (!isValidSecret) {
            const session = await getServerSession(authOptions)
            if (!session || session.user?.role !== 'admin') {
                return NextResponse.json(
                    { error: 'Unauthorized' },
                    { status: 401 }
                )
            }
        }

        if (!ALGOLIA_APP_ID || !ALGOLIA_ADMIN_API_KEY) {
            return NextResponse.json(
                { error: 'Algolia configuration not found' },
                { status: 400 }
            )
        }

        // Initialize Algolia client
        const algoliaModule = require('algoliasearch')
        const algoliasearch = algoliaModule.algoliasearch || algoliaModule.default || algoliaModule

        if (typeof algoliasearch !== 'function') {
            throw new Error(`algoliasearch is not a function`)
        }

        const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_ADMIN_API_KEY)

        // Clear villas index
        console.log(`🗑️ Clearing index ${ALGOLIA_INDEX_NAME}...`)
        try {
            await client.clearObjects({
                indexName: ALGOLIA_INDEX_NAME,
            })
            console.log(`✅ Successfully cleared index ${ALGOLIA_INDEX_NAME}`)
        } catch (error: any) {
            console.warn(`⚠️ Warning clearing villas index: ${error.message}`)
        }

        // Clear gallery index
        console.log(`🗑️ Clearing index ${ALGOLIA_GALLERY_INDEX_NAME}...`)
        try {
            await client.clearObjects({
                indexName: ALGOLIA_GALLERY_INDEX_NAME,
            })
            console.log(`✅ Successfully cleared index ${ALGOLIA_GALLERY_INDEX_NAME}`)
        } catch (error: any) {
            console.warn(`⚠️ Warning clearing gallery index: ${error.message}`)
        }

        return NextResponse.json({
            success: true,
            message: 'Successfully cleared all Algolia indices',
        })
    } catch (error: any) {
        console.error('❌ Error clearing Algolia indices:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to clear Algolia indices' },
            { status: 500 }
        )
    }
}
