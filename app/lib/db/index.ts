import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { genaanPool?: Pool; genaanDb?: Database };

export function connectionConfig() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Configure it in .env.local for Supabase PostgreSQL.");
  }
  return { connectionString };
}

/** One shared connection pool per server instance (and across dev hot reloads). */
export function getDb(): Database {
  if (!globalForDb.genaanDb) {
    globalForDb.genaanPool = new Pool(connectionConfig());
    globalForDb.genaanDb = drizzle(globalForDb.genaanPool, { schema });
  }
  return globalForDb.genaanDb;
}

export { schema };
