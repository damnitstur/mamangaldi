import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)

const ALGOLIA_APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || ''
const ALGOLIA_ADMIN_API_KEY = process.env.ALGOLIA_ADMIN_API_KEY || ''
const ALGOLIA_INDEX_NAME = process.env.NEXT_PUBLIC_ALGOLIA_INDEX_NAME || 'villas'

export async function GET(request: NextRequest) {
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
      return NextResponse.json({
        configured: false,
        error: 'Algolia configuration not found',
      })
    }

    // Initialize Algolia client
    const algoliaModule = require('algoliasearch')
    
    // In CommonJS, algoliasearch is a named export, not default
    // Try: named export -> default -> module itself
    const algoliasearch = algoliaModule.algoliasearch || algoliaModule.default || algoliaModule
    
    if (typeof algoliasearch !== 'function') {
      const moduleKeys = Object.keys(algoliaModule).join(', ')
      throw new Error(`algoliasearch is not a function. Got: ${typeof algoliasearch}. Module keys: ${moduleKeys}. Module type: ${typeof algoliaModule}`)
    }
    
    const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_ADMIN_API_KEY)
    
    // Algolia v5 doesn't use initIndex or searchIndex
    // Instead, pass indexName directly to methods

    // Get index settings
    const settings = await client.getSettings({
      indexName: ALGOLIA_INDEX_NAME,
    })

    // Search for any record to check if index has data
    const searchResponse = await client.search({
      requests: [
        {
          indexName: ALGOLIA_INDEX_NAME,
          query: '',
        },
      ],
    })
    
    const hits = searchResponse.results?.[0]?.hits || []
    const nbHits = searchResponse.results?.[0]?.nbHits || 0

    return NextResponse.json({
      configured: true,
      indexName: ALGOLIA_INDEX_NAME,
      totalRecords: nbHits,
      hasData: nbHits > 0,
      settings: {
        searchableAttributes: settings.searchableAttributes,
        attributesForFaceting: settings.attributesForFaceting,
      },
      sampleHits: hits.slice(0, 3).map((hit: any) => ({
        objectID: hit.objectID,
        name: hit.name,
        id: hit.id,
      })),
    })
  } catch (error: any) {
    console.error('Error checking Algolia status:', error)
    return NextResponse.json(
      {
        configured: false,
        error: error.message || 'Failed to check Algolia status',
      },
      { status: 500 }
    )
  }
}

