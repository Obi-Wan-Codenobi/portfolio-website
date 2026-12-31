import postgres, { type Sql } from "postgres";
import { studioConfig } from "./config";
import { MIGRATIONS } from "./migrations";

const MIGRATION_LOCK = 7203114;

async function connect(url: string): Promise<Sql> {
  const sql = postgres(url, { max: 5, connect_timeout: 5, idle_timeout: 60, onnotice: () => {} });
  try {
    await sql.begin(async (tx) => {
      await tx`set local lock_timeout = '5s'`;
      await tx`select pg_advisory_xact_lock(${MIGRATION_LOCK})`;
      await tx`create table if not exists schema_migrations (version int primary key)`;
      const [{ version }] = await tx`select coalesce(max(version), 0)::int as version from schema_migrations`;
      for (let next = version; next < MIGRATIONS.length; next++) {
        await tx.unsafe(MIGRATIONS[next]);
        await tx`insert into schema_migrations (version) values (${next + 1})`;
      }
    });
    return sql;
  } catch (error) {
    await sql.end({ timeout: 1 });
    throw error;
  }
}

const shared = globalThis as typeof globalThis & { studioDb?: Promise<Sql> };

export async function db(): Promise<Sql> {
  const config = studioConfig();
  if (!config) throw new Error("Studio is not configured");
  shared.studioDb ??= connect(config.databaseUrl).catch((error) => {
    shared.studioDb = undefined;
    throw error;
  });
  return shared.studioDb;
}
