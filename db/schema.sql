-- 同频 · PostgreSQL 16 schema（gen_random_uuid() 自 13 起内置，无需 pgcrypto）
-- 与 app/src/api/types.ts 的 DTO 一一对应；app 里的 mock 契约是它的子集。


-- ---------- 账号与合规 ----------

CREATE TABLE IF NOT EXISTS users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_hash      bytea NOT NULL UNIQUE,          -- 手机号只存哈希，明文不落库
  phone_masked    text NOT NULL,                  -- 展示用 138****6621
  nickname        text NOT NULL,
  birthday        date NOT NULL,                  -- 18+ 由服务端校验
  gender          text NOT NULL CHECK (gender IN ('male','female','other')),
  seeking         text NOT NULL CHECK (seeking IN ('male','female','all')),
  city            text,
  district        text,
  job             text,
  mbti            char(4),
  bio             text CHECK (char_length(bio) <= 120),
  avatar_url      text,
  verified_at     timestamptz,                    -- 实名认证通过时间
  member_until    timestamptz,
  status          text NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active','shadow_banned','banned','deleted')),
  -- 位置只存模糊格：500m 级别，永不存精确坐标（隐私红线）
  geohash_500m    text,
  geo_updated_at  timestamptz,
  last_seen_at    timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz
);
CREATE INDEX IF NOT EXISTS users_feed_idx ON users (status, geohash_500m) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS user_photos (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  url          text NOT NULL,
  position     smallint NOT NULL CHECK (position BETWEEN 0 AND 8),
  -- 审核流水：上传即过机审，未通过的图不下发给别人
  review_state text NOT NULL DEFAULT 'pending'
               CHECK (review_state IN ('pending','approved','rejected')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, position)
);
CREATE INDEX IF NOT EXISTS user_photos_ready_idx ON user_photos (user_id) WHERE review_state = 'approved';

CREATE TABLE IF NOT EXISTS user_interests (
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tag      text NOT NULL,
  PRIMARY KEY (user_id, tag)
);
CREATE INDEX IF NOT EXISTS user_interests_tag_idx ON user_interests (tag);

-- ---------- 认证 ----------

-- 验证码只存哈希；一个手机号同时只有一条有效码
CREATE TABLE IF NOT EXISTS otp_codes (
  phone_hash   bytea PRIMARY KEY,
  code_hash    bytea NOT NULL,
  sent_at      timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL,
  attempts     smallint NOT NULL DEFAULT 0
);

-- refresh token 存哈希，可撤销、可多设备
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  bytea NOT NULL UNIQUE,
  device_id   text,
  expires_at  timestamptz NOT NULL,
  revoked_at  timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS refresh_tokens_user_idx ON refresh_tokens (user_id) WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS consents (
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  privacy_version text NOT NULL,
  accepted_at     timestamptz NOT NULL DEFAULT now(),
  ip              inet,
  user_agent      text,
  PRIMARY KEY (user_id, privacy_version)          -- 政策改版要重新同意
);

CREATE TABLE IF NOT EXISTS user_prefs (
  user_id           uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  age_min           smallint NOT NULL DEFAULT 22,
  age_max           smallint NOT NULL DEFAULT 30,
  distance_km       smallint NOT NULL DEFAULT 10,
  show_online       boolean NOT NULL DEFAULT true,
  verified_only     boolean NOT NULL DEFAULT true,
  hide_distance     boolean NOT NULL DEFAULT false,
  photo_visibility  text NOT NULL DEFAULT 'matched',   -- matched | all
  personalized_feed boolean NOT NULL DEFAULT true,     -- 算法推荐开关（可关闭）
  same_city_only    boolean NOT NULL DEFAULT false,     -- 同城交友：只推荐同城
  push_enabled      boolean NOT NULL DEFAULT true,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CHECK (age_min >= 18 AND age_max <= 80 AND age_min <= age_max)
);

-- 推荐服务写这张表：同频度与距离都是「对某个观察者」而言，不属于用户本身。
-- 客户端只读，不参与计算——避免把算法逻辑编译进 App。
CREATE TABLE IF NOT EXISTS feed_scores (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  peer_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score       smallint NOT NULL CHECK (score BETWEEN 0 AND 100),
  distance_m  integer NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, peer_id)
);
CREATE INDEX IF NOT EXISTS feed_scores_rank_idx ON feed_scores (user_id, score DESC);

-- ---------- 互动 ----------

CREATE TABLE IF NOT EXISTS likes (
  id         bigserial PRIMARY KEY,
  from_user  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       text NOT NULL DEFAULT 'like' CHECK (kind IN ('like','super')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (from_user, to_user)                    -- 重复喜欢幂等
);
CREATE INDEX IF NOT EXISTS likes_inbox_idx ON likes (to_user, created_at DESC);
CREATE INDEX IF NOT EXISTS likes_outbox_idx ON likes (from_user, created_at DESC);

CREATE TABLE IF NOT EXISTS passes (
  from_user  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (from_user, to_user)
);

CREATE TABLE IF NOT EXISTS matches (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  -- 7 天未互动由定时任务置为 expired，不物理删除，便于埋点
  status          text NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active','expired','blocked')),
  CHECK (user_a < user_b)                        -- 两个用户只可能有一条
);
CREATE UNIQUE INDEX IF NOT EXISTS matches_pair_idx ON matches (user_a, user_b);
CREATE INDEX IF NOT EXISTS matches_inbox_idx ON matches (user_b, last_message_at DESC);
CREATE INDEX IF NOT EXISTS matches_inbox2_idx ON matches (user_a, last_message_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id   uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  sender_id  uuid NOT NULL REFERENCES users(id),
  kind       text NOT NULL CHECK (kind IN ('text','voice','image')),
  body       text,                               -- kind=text；<=1000 chars
  media_url  text,                               -- kind=voice/image
  duration_s smallint,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at    timestamptz,
  -- 审核状态：pending 只对发送者可见；rejected 不下发给接收者
  review_state text NOT NULL DEFAULT 'pending'
               CHECK (review_state IN ('pending','approved','rejected')),
  CHECK ((kind = 'text' AND body IS NOT NULL) OR (kind <> 'text' AND media_url IS NOT NULL))
);
-- 按会话时间倒序分页的主索引
CREATE INDEX IF NOT EXISTS messages_thread_idx ON messages (match_id, created_at DESC);

-- 高并发下按月分区，示例：
-- CREATE TABLE IF NOT EXISTS messages_2026_01 PARTITION OF messages FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');

CREATE TABLE IF NOT EXISTS message_reads (
  message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  read_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id)
);

-- ---------- 安全与运营 ----------

CREATE TABLE IF NOT EXISTS reports (
  id           bigserial PRIMARY KEY,
  reporter_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_kind  text NOT NULL CHECK (target_kind IN ('profile','message','photo')),
  target_id_ref uuid,
  reason       text NOT NULL CHECK (reason IN (
                 'fake_profile','harassment','fraud','porn','minor','spam','other')),
  note         text,
  status       text NOT NULL DEFAULT 'open'
               CHECK (status IN ('open','reviewing','resolved','dismissed')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  handled_at   timestamptz,
  handler_id   uuid
);
CREATE INDEX IF NOT EXISTS reports_open_idx ON reports (status, created_at) WHERE status IN ('open','reviewing');

CREATE TABLE IF NOT EXISTS blocks (
  blocker_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id)
);
CREATE INDEX IF NOT EXISTS blocks_blocked_idx ON blocks (blocked_id);

CREATE TABLE IF NOT EXISTS moderation_results (
  id          bigserial PRIMARY KEY,
  target_kind text NOT NULL CHECK (target_kind IN ('message','photo','profile_text')),
  target_id   text NOT NULL,
  provider    text NOT NULL,                     -- 自研 / 云厂商
  verdict     text NOT NULL CHECK (verdict IN ('pass','review','block')),
  score       numeric(4,3),
  labels      jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS moderation_target_idx ON moderation_results (target_kind, target_id);

CREATE TABLE IF NOT EXISTS devices (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  push_token text NOT NULL,
  platform   text NOT NULL CHECK (platform IN ('android','ios')),
  last_seen  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (push_token)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id         bigserial PRIMARY KEY,
  actor_id   uuid,
  action     text NOT NULL,
  target     text,
  meta       jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_actor_idx ON audit_log (actor_id, created_at DESC);

-- ---------- 函数：对话列表一次查完，避免 N+1 ----------
-- 视图不能带参数，所以用函数；$1 换成形参名。

CREATE OR REPLACE FUNCTION conversation_inbox(p_user uuid)
RETURNS TABLE (
  match_id        uuid,
  peer_id         uuid,
  last_message_at timestamptz,
  body            text,
  kind            text,
  unread          bigint
)
LANGUAGE sql STABLE AS $$
  SELECT m.id,
         CASE WHEN m.user_a = p_user THEN m.user_b ELSE m.user_a END,
         m.last_message_at,
         last_msg.body,
         last_msg.kind,
         (SELECT count(*) FROM messages u
           WHERE u.match_id = m.id
             AND u.sender_id <> p_user
             AND u.read_at IS NULL) AS unread
    FROM matches m
    LEFT JOIN LATERAL (
      SELECT body, kind FROM messages
       WHERE match_id = m.id AND review_state = 'approved'
       ORDER BY created_at DESC LIMIT 1
    ) AS last_msg ON true
   WHERE (m.user_a = p_user OR m.user_b = p_user)
     AND m.status = 'active'
   ORDER BY m.last_message_at DESC;
$$;

-- ---------- 媒体与变现 ----------

-- 照片上传走预签名：服务端只存 key，具体对象在存储桶
ALTER TABLE messages ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE users ADD COLUMN IF NOT EXISTS district text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS geo_updated_at timestamptz;
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS same_city_only boolean NOT NULL DEFAULT false;

-- 会话清空按人记：清空后各自看不到历史，对方不受影响
CREATE TABLE IF NOT EXISTS match_clears (
  match_id   uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cleared_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (match_id, user_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sku          text NOT NULL,                 -- member_month | member_year
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  status       text NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending','paid','failed','refunded')),
  provider     text NOT NULL,                 -- alipay | wechat | apple
  provider_ref text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  paid_at      timestamptz
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id         bigserial PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('like','match','message','system','moderation')),
  title      text NOT NULL,
  body       text,
  data       jsonb,
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_inbox_idx ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS realname_requests (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider    text NOT NULL,
  status      text NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','approved','rejected')),
  reason      text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  handled_at  timestamptz
);
CREATE INDEX IF NOT EXISTS realname_pending_idx ON realname_requests (status, created_at);

-- ---------- 退款与对账 ----------

CREATE TABLE IF NOT EXISTS refunds (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  reason       text,
  status       text NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending','processing','succeeded','failed')),
  provider_ref text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  refunded_at  timestamptz
);
-- 一个订单只允许一条有效退款（部分退款扩展时去掉这条唯一约束）
CREATE UNIQUE INDEX IF NOT EXISTS refunds_order_idx ON refunds (order_id);

CREATE TABLE IF NOT EXISTS reconcile_runs (
  id              bigserial PRIMARY KEY,
  bill_date       date NOT NULL,
  provider        text NOT NULL,
  matched         integer NOT NULL DEFAULT 0,
  missing_local   integer NOT NULL DEFAULT 0,
  missing_bill    integer NOT NULL DEFAULT 0,
  amount_mismatch integer NOT NULL DEFAULT 0,
  report          jsonb,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reconcile_runs_date_idx ON reconcile_runs (bill_date DESC, provider);
