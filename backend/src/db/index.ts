import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@172.18.0.2:5432/mamangaldi_db';

// Client untuk query runtime
const client = postgres(connectionString, { max: 10 });
export const db = drizzle(client, { schema });
