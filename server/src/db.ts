import { PGlite } from '@electric-sql/pglite';
import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.resolve(here, '../../db/schema.sql');
const DATA_DIR = process.env.PGLITE_DIR ?? fileURLToPath(new URL('../.pgdata', import.meta.url));

/**
 * 两种驱动，一个接口：
 *   - 有 DATABASE_URL → postgres-js（生产）
 *   - 没有 → PGlite（本地，数据落在 .pgdata/）
 * 业务代码只看到 exec / query。
 */
type Runner = {
  name: string;
  exec(sql: string): Promise<void>;
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
  close(): Promise<void>;
};

function pgliteRunner(): Runner {
  const db = new PGlite(DATA_DIR);
  const ready = db.waitReady.then(() => undefined);
  return {
    name: 'pglite',
    async exec(sql) {
      await ready;
      await db.exec(sql);
    },
    async query<T>(sql: string, params: unknown[] = []) {
      await ready;
      const result = await db.query<T>(sql, params as never[]);
      return result.rows;
    },
    close: () => db.close(),
  };
}

function postgresRunner(url: string): Runner {
  const sql = postgres(url, { max: 10, idle_timeout: 30, prepare: false });
  return {
    name: 'postgres',
    async exec(statement) {
      await sql.unsafe(statement);
    },
    async query<T>(query: string, params: unknown[] = []) {
      const rows = await sql.unsafe(query, params as never[]);
      return rows as unknown as T[];
    },
    close: () => sql.end({ timeout: 5 }),
  };
}

export const db: Runner = process.env.DATABASE_URL ? postgresRunner(process.env.DATABASE_URL) : pgliteRunner();

let ready: Promise<void> | null = null;

/** schema.sql 全部 IF NOT EXISTS，可重复执行；加表直接改文件即可 */
export function ensureSchema(): Promise<void> {
  ready ??= (async () => {
    await db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  })();
  return ready;
}

export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ensureSchema();
  return db.query<T>(sql, params);
}

export async function one<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function closeDb(): Promise<void> {
  await db.close();
}

export const driverName = db.name;
