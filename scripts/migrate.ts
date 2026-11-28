/** Aplica migrations versionadas (database/migrations) no Neon via driver HTTP serverless. */
import 'dotenv/config';
import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL ausente (.env)');
neonConfig.fetchEndpoint = (host) => `https://${host}/sql`;
const sql = neon(url);
await sql`CREATE EXTENSION IF NOT EXISTS vector`;
await sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`;
await migrate(drizzle(sql), { migrationsFolder: './database/migrations' });
console.log('Migrations aplicadas.');
