// 在真实的 Postgres 16（WASM 版）上跑一遍 schema，确认 DDL 和数据路径可用。
// 用法：cd db && npm i @electric-sql/pglite && node verify.mjs
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';

const db = await PGlite.create();
await db.exec(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
console.log('schema applied');

const a = (
  await db.query(
    "insert into users (phone_hash,phone_masked,nickname,birthday,gender,seeking) values (decode('01','hex'),'138****0000','林知夏','1998-01-01','female','all') returning id",
  )
).rows[0].id;
const b = (
  await db.query(
    "insert into users (phone_hash,phone_masked,nickname,birthday,gender,seeking) values (decode('02','hex'),'139****0000','段清和','1996-01-01','male','all') returning id",
  )
).rows[0].id;

await db.query('insert into user_prefs (user_id) select id from users');
const matchId = (
  await db.query(
    'insert into matches (user_a,user_b) values (least($1::uuid,$2::uuid), greatest($1::uuid,$2::uuid)) returning id',
    [a, b],
  )
).rows[0].id;
await db.query(
  "insert into messages (match_id,sender_id,kind,body,review_state) values ($1::uuid,$2::uuid,'text','hi','approved')",
  [matchId, b],
);

const inbox = await db.query('select * from conversation_inbox($1::uuid)', [a]);
console.log('inbox', JSON.stringify(inbox.rows));

await db.query(
  'insert into matches (user_a,user_b) values (least($1::uuid,$2::uuid), greatest($1::uuid,$2::uuid)) on conflict do nothing',
  [a, b],
);
console.log('duplicate match ignored');
