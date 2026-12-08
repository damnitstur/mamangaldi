const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function checkCategories() {
  try {
    const images = await prisma.gallery_images.findMany({
      take: 20,
      include: {
        villa: {
          select: {
            name: true,
            id: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    console.log(`\nTotal gallery images found: ${images.length}\n`)
    
    if (images.length === 0) {
      console.log('No gallery images found in database.')
      await prisma.$disconnect()
      return
    }

    // Count by category
    const categoryCounts = {}
    images.forEach(img => {
      const cat = img.category || 'other'
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1
    })

    console.log('Category Distribution:')
    Object.entries(categoryCounts).forEach(([cat, count]) => {
      console.log(`  ${cat}: ${count} images`)
    })

    console.log('\nSample Images:')
    images.slice(0, 10).forEach(img => {
      console.log(`  - Villa ID: ${img.id}, Villa: ${img.villa.name}, Category: ${img.category || 'other'}`)
    })

    // Check how many have 'other' category
    const otherCount = images.filter(img => !img.category || img.category === 'other').length
    const withCategoryCount = images.filter(img => img.category && img.category !== 'other').length
    
    console.log(`\nSummary:`)
    console.log(`  Images with category: ${withCategoryCount}`)
    console.log(`  Images without category (other): ${otherCount}`)
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkCategories()

