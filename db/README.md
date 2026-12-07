# 数据库

一份 `schema.sql`，PostgreSQL 16。服务端与文档都指向它，不存在第二份 DDL。

## 应用

```bash
# 真库
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f schema.sql

# 本地校验（Postgres 16 的 WASM 版，不装数据库）
npm i @electric-sql/pglite && node verify.mjs
```

`verify.mjs` 会建表、插两个用户、建会话、发消息，再调 `conversation_inbox()` 检查未读数——用来防止改 DDL 时把数据路径改坏。

## 表分组

| 组 | 表 | 关键约束 |
|---|---|---|
| 认证 | `otp_codes`、`refresh_tokens` | 验证码只存哈希；refresh token 存哈希、可撤销、可多设备 |
| 账号 | `users`、`user_photos`、`user_interests`、`consents`、`user_prefs` | 手机号只存哈希；生日必填（18+）；`consents` 按政策版本主键，改版必须重新同意 |
| 推荐 | `feed_scores` | 同频度与距离是「对某个观察者」的，不属于用户本身 |
| 互动 | `likes`、`passes`、`matches` | `matches.user_a < user_b` + 唯一索引，一对用户只可能有一条；重复喜欢幂等 |
| 会话 | `messages`、`message_reads` | `review_state` 未通过的对外不可见；高频下按月分区 |
| 安全 | `reports`、`blocks`、`moderation_results`、`audit_log` | 举报有处理状态机；拉黑双向不可见 |
| 设备 | `devices` | 推送 token 唯一 |

## 三条硬约定

1. **手机号只存哈希**（`phone_hash bytea`），明文不落库；展示用 `phone_masked`。
2. **位置只存模糊格**（`geohash_500m`，约 500 米），精确坐标不进库。
3. **内容未审核不外发**：`messages.review_state`、`user_photos.review_state` 默认 `pending`，只有 `approved` 才出现在查询里。

## 函数

`conversation_inbox(p_user uuid)` —— 一次查出会话列表（对方、最后一条、未读数），避免 N+1。视图不能带参数，所以用函数。
