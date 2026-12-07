import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.resolve(here, '../../db/schema.sql');

/**
 * 开发期用 PGlite（Postgres 16 编译成 WASM）：同一个 schema.sql，不装数据库。
 * 上线换 postgres-js：
 *   import postgres from 'postgres';
 *   export const db = postgres(process.env.DATABASE_URL);
 * 其余查询语句不用改。
 */
const DATA_DIR = process.env.PGLITE_DIR ?? fileURLToPath(new URL('../.pgdata', import.meta.url));

// 落盘：重启 API 数据不丢。PGlite 把 Postgres 的数据目录写到磁盘，行为与真库一致。
export const db = await PGlite.create(DATA_DIR);

let ready: Promise<void> | null = null;

/**
 * 迁移闸门：schema.sql 是幂等之外的完整 DDL，用一个版本表保证只应用一次。
 * 加迁移时递增 VERSION 并在下方追加对应 SQL。
 */
const SCHEMA_VERSION = 1;

export function ensureSchema(): Promise<void> {
  ready ??= (async () => {
    await db.exec('create table if not exists _schema_version (version int primary key, applied_at timestamptz not null default now())');
    const applied = await db.query<{ version: number }>('select version from _schema_version where version = $1', [SCHEMA_VERSION]);
    if (applied.rows.length > 0) return;

    const sql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    await db.exec(sql);
    await db.query('insert into _schema_version (version) values ($1)', [SCHEMA_VERSION]);
  })();
  return ready;
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  await ensureSchema();
  const result = await db.query<T>(sql, params as never[]);
  return result.rows;
}

export async function one<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}
