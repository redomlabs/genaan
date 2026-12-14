import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../app/lib/db/schema";
import { upsertAdminFromEnv } from "./admin-lib";

// Creates an admin, or resets an existing admin's password, from
// ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_NAME.
const client = new Pool({
  connectionString: process.env.DATABASE_URL,
});
await upsertAdminFromEnv(drizzle(client, { schema }), { resetPassword: true });
client.end();
