import { mkdirSync } from "node:fs";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Configure it in .env.local for Supabase PostgreSQL.");
}

const client = new Pool({ connectionString });
await migrate(drizzle(client), { migrationsFolder: "drizzle" });
console.log(`Migrations applied to ${new URL(connectionString).host}`);
client.end();
