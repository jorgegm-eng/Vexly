import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
};

function createClient() {
  if (!connectionString) {
    throw new Error("DATABASE_URL no está configurada en las variables de entorno.");
  }

  // prepare: false es necesario con Supabase Transaction Pooler (puerto 6543)
  return postgres(connectionString, { prepare: false });
}

export function getDb() {
  if (!globalForDb.postgresClient) {
    globalForDb.postgresClient = createClient();
  }
  return drizzle(globalForDb.postgresClient, { schema });
}

export type Database = ReturnType<typeof getDb>;
