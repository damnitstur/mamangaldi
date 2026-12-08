const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function checkAllCategories() {
  try {
    const images = await prisma.gallery_images.findMany({
      include: {
        villa: {
          select: {
            name: true,
            id: true
          }
        }
      },
      orderBy: [
        { id: 'asc' },
        { order: 'asc' }
      ]
    })

    console.log(`\nTotal gallery images in database: ${images.length}\n`)
    
    if (images.length === 0) {
      console.log('No gallery images found in database.')
      await prisma.$disconnect()
      return
    }

    // Group by id
    const byPostId = {}
    images.forEach(img => {
      if (!byPostId[img.id]) {
        byPostId[img.id] = {
          villaName: img.villa.name,
          images: []
        }
      }
      byPostId[img.id].images.push(img)
    })

    console.log('Gallery Images by Villa:')
    console.log('='.repeat(80))
    
    Object.entries(byPostId).forEach(([id, data]) => {
      console.log(`\nVilla: ${data.villaName} (Villa ID: ${id})`)
      console.log(`Total images: ${data.images.length}`)
      
      const categoryGroups = {}
      data.images.forEach(img => {
        const cat = img.category || 'other'
        if (!categoryGroups[cat]) {
          categoryGroups[cat] = []
        }
        categoryGroups[cat].push(img)
      })
      
      console.log('Categories:')
      Object.entries(categoryGroups).forEach(([cat, imgs]) => {
        console.log(`  ${cat}: ${imgs.length} images`)
        imgs.slice(0, 2).forEach(img => {
          const url = img.imageUrl.substring(0, 60)
          console.log(`    - ${url}...`)
        })
      })
    })

    // Overall statistics
    const categoryCounts = {}
    images.forEach(img => {
      const cat = img.category || 'other'
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1
    })

    console.log('\n' + '='.repeat(80))
    console.log('\nOverall Category Distribution:')
    Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]).forEach(([cat, count]) => {
      const percentage = ((count / images.length) * 100).toFixed(1)
      console.log(`  ${cat.padEnd(15)}: ${count.toString().padStart(4)} images (${percentage}%)`)
    })

    const otherCount = images.filter(img => !img.category || img.category === 'other').length
    const withCategoryCount = images.filter(img => img.category && img.category !== 'other').length
    
    console.log(`\nSummary:`)
    console.log(`  Total images: ${images.length}`)
    console.log(`  Images with category: ${withCategoryCount} (${((withCategoryCount / images.length) * 100).toFixed(1)}%)`)
    console.log(`  Images without category (other): ${otherCount} (${((otherCount / images.length) * 100).toFixed(1)}%)`)
    
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkAllCategories()

