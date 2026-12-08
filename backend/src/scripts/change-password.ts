import { db } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

const email = process.argv[2];
const newPassword = process.argv[3];

if (!email || !newPassword) {
  console.log('\n❌ Format salah!');
  console.log('Penggunaan:');
  console.log('  bun run change-password <email> <password_baru>\n');
  console.log('Contoh:');
  console.log('  bun run change-password admin@mamangaldi.com RahasiaBaru123!\n');
  process.exit(1);
}

try {
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(newPassword, salt);

  const updated = await db
    .update(users)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(users.email, email.toLowerCase().trim()))
    .returning({ id: users.id, email: users.email, name: users.name });

  if (updated.length === 0) {
    console.error(`\n❌ User dengan email "${email}" tidak ditemukan di database.\n`);
    process.exit(1);
  }

  console.log(`\n✅ Password untuk "${updated[0].email}" (${updated[0].name}) berhasil diubah! 🎉\n`);
  process.exit(0);
} catch (error: any) {
  console.error('\n❌ Terjadi kesalahan:', error.message);
  process.exit(1);
}
