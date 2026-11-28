import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from '../../database/schema';

/** Driver HTTP (stateless) do Neon: ideal para Workers — sem conexões persistentes nem pooling local. */
export function createDb(url: string) {
  return drizzle(neon(url), { schema });
}
export type Db = ReturnType<typeof createDb>;
export { schema };
