import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

loadEnvConfig(process.cwd());

const directDatabaseUrl = process.env.DIRECT_DATABASE_URL?.trim();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  migrations: {
    prefix: "supabase",
  },
  strict: true,
  verbose: true,
  ...(directDatabaseUrl
    ? { dbCredentials: { url: directDatabaseUrl } }
    : {}),
});
