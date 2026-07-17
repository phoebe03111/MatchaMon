import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "@/db/schema";

export class DatabaseConfigurationError extends Error {
  constructor() {
    super("DATABASE_URL is required before MatchaMon can access the database.");
    this.name = "DatabaseConfigurationError";
  }
}

function createDatabase(databaseUrl: string) {
  const client = postgres(databaseUrl, {
    max: 1,
    prepare: false,
  });

  return drizzle({ client, schema });
}

export type MatchaMonDatabase = ReturnType<typeof createDatabase>;

const globalForDatabase = globalThis as typeof globalThis & {
  matchaMonDatabase?: MatchaMonDatabase;
};

export function getDatabase() {
  if (globalForDatabase.matchaMonDatabase) {
    return globalForDatabase.matchaMonDatabase;
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    throw new DatabaseConfigurationError();
  }

  const database = createDatabase(databaseUrl);
  globalForDatabase.matchaMonDatabase = database;

  return database;
}
