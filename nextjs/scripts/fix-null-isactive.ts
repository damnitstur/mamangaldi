import { PrismaClient } from '@prisma/client'

async function fixNullIsActive() {
    const prisma = new PrismaClient()

    try {
        console.log('Fixing NULL isActive values...')

        const result = await prisma.villas.updateMany({
            where: {
                isActive: null,
            },
            data: {
                isActive: true,
            },
        })

        console.log(`✅ Updated ${result.count} villas with isActive = null to true`)
    } catch (error) {
        console.error('❌ Error fixing isActive:', error)
    } finally {
        await prisma.$disconnect()
    }
}

fixNullIsActive()
