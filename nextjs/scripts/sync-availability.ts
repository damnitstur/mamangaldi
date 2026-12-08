import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Sync availability data from Laravel API to PostgreSQL
 * This creates/updates an availability_cache table for resilience
 * In case Laravel API goes down, we have fallback data
 */

async function syncAvailabilityData() {
    try {
        console.log('🔄 Syncing availability data from Laravel API...\n');

        const API_BASE = process.env.INTERNAL_API_BASE_URL || 'https://project.itstur.tech/api';
        const API_KEY = process.env.PUBLIC_API_KEY || '';

        if (!API_KEY) {
            console.error('❌ API_KEY not set in environment');
            process.exit(1);
        }

        // Get all villas
        const villas = await prisma.villas.findMany({
            select: {
                id: true,
                slug: true,
            },
        });

        console.log(`Found ${villas.length} villas to sync\n`);

        // Fetch availability for each villa
        const today = new Date();
        const endDate = new Date(today);
        endDate.setDate(endDate.getDate() + 90); // Check next 90 days

        const startDateStr = today.toISOString().split('T')[0];
        const endDateStr = endDate.toISOString().split('T')[0];

        let synced = 0;
        let failed = 0;

        for (const villa of villas) {
            try {
                const url = new URL(`${API_BASE}/calendar`);
                url.searchParams.set('id', villa.id);
                url.searchParams.set('start_date', startDateStr);
                url.searchParams.set('end_date', endDateStr);

                const response = await fetch(url.toString(), {
                    headers: {
                        'X-Public-Api-Key': API_KEY,
                        'Accept': 'application/json',
                    },
                });

                if (!response.ok) {
                    console.log(`⚠️  ${villa.slug}: API returned ${response.status}\n`);
                    failed++;
                    continue;
                }

                const data = await response.json();

                // Parse calendar response and extract booked dates
                if (data.data && Array.isArray(data.data)) {
                    const calendarData = data.data[0];
                    if (calendarData && calendarData.dates) {
                        const bookedDates = calendarData.dates
                            .filter((d: any) => d.events && d.events.is_booked)
                            .map((d: any) => d.date);

                        console.log(`✅ ${villa.slug}: ${bookedDates.length} booked dates found`);

                        // TODO: Store in database when availability_cache table is created
                        // For now, just log
                        if (bookedDates.length > 0) {
                            console.log(`   Booked: ${bookedDates.slice(0, 5).join(', ')}${bookedDates.length > 5 ? '...' : ''}`);
                        }

                        synced++;
                    }
                }
            } catch (error) {
                console.log(`❌ ${villa.slug}: Error - ${(error as Error).message}\n`);
                failed++;
            }
        }

        console.log(`\n📊 Availability Sync Summary:`);
        console.log(`   Total villas processed: ${villas.length}`);
        console.log(`   Successfully synced: ${synced}`);
        console.log(`   Failed: ${failed}`);

        console.log(`\n⚠️  NOTE: To persist availability data, create availability_cache table:`);
        console.log(`
    CREATE TABLE IF NOT EXISTS availability_cache (
      id VARCHAR(36) PRIMARY KEY,
      villaId VARCHAR(36) NOT NULL UNIQUE,
      villaSlug VARCHAR(255) NOT NULL,
      bookedDates JSONB NOT NULL DEFAULT '[]',
      syncedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expiresAt TIMESTAMP NOT NULL,
      
      FOREIGN KEY (villaId) REFERENCES villas(id) ON DELETE CASCADE,
      INDEX (villaSlug),
      INDEX (expiresAt)
    );
    `);
    } catch (error) {
        console.error('❌ Error syncing availability:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

syncAvailabilityData();
