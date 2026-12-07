// 同一份 schema 连跑两遍，验证全部 IF NOT EXISTS（迁移可重复执行）
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';

const sql = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const db = await PGlite.create();
await db.exec(sql);
await db.exec(sql);
console.log('schema idempotent');
