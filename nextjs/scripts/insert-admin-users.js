#!/usr/bin/env node
/**
 * Script untuk insert admin users ke database
 * Usage: node scripts/insert-admin-users.js
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();

async function insertUsers() {
    try {
        console.log('🔧 Inserting admin users...\n');

        // User 1: tur@vilarian.com (admin)
        const user1Email = 'tur@vilarian.com';
        const user1Password = 'vlrvlr1';
        const user1HashedPassword = await bcrypt.hash(user1Password, 10);

        const user1 = await prisma.users.upsert({
            where: { email: user1Email },
            update: {
                password: user1HashedPassword,
                role: 'admin',
                name: 'Tur Admin',
                updatedAt: new Date(),
            },
            create: {
                id: crypto.randomUUID(),
                email: user1Email,
                name: 'Tur Admin',
                password: user1HashedPassword,
                role: 'admin',
                avatar: '/avatars/default.png',
                updatedAt: new Date(),
            },
        });

        console.log('✅ User 1 inserted:');
        console.log(`   Email: ${user1.email}`);
        console.log(`   Role: ${user1.role}`);
        console.log(`   ID: ${user1.id}\n`);

        // User 2: admin@vilarian.com (editor)
        const user2Email = 'admin@vilarian.com';
        const user2Password = 'vlrvlr';
        const user2HashedPassword = await bcrypt.hash(user2Password, 10);

        const user2 = await prisma.users.upsert({
            where: { email: user2Email },
            update: {
                password: user2HashedPassword,
                role: 'editor',
                name: 'Admin Editor',
                updatedAt: new Date(),
            },
            create: {
                id: crypto.randomUUID(),
                email: user2Email,
                name: 'Admin Editor',
                password: user2HashedPassword,
                role: 'editor',
                avatar: '/avatars/default.png',
                updatedAt: new Date(),
            },
        });

        console.log('✅ User 2 inserted:');
        console.log(`   Email: ${user2.email}`);
        console.log(`   Role: ${user2.role}`);
        console.log(`   ID: ${user2.id}\n`);

        console.log('✅ All users inserted successfully!\n');
    } catch (error) {
        console.error('❌ Error inserting users:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

insertUsers();
