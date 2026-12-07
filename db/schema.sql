-- 同频 · PostgreSQL 16 schema（gen_random_uuid() 自 13 起内置，无需 pgcrypto）
-- 与 app/src/api/types.ts 的 DTO 一一对应；app 里的 mock 契约是它的子集。


-- ---------- 账号与合规 ----------

CREATE TABLE users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_hash      bytea NOT NULL UNIQUE,          -- 手机号只存哈希，明文不落库
  phone_masked    text NOT NULL,                  -- 展示用 138****6621
  nickname        text NOT NULL,
  birthday        date NOT NULL,                  -- 18+ 由服务端校验
  gender          text NOT NULL CHECK (gender IN ('male','female','other')),
  seeking         text NOT NULL CHECK (seeking IN ('male','female','all')),
  city            text,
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
  last_seen_at    timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz
);
CREATE INDEX users_feed_idx ON users (status, geohash_500m) WHERE deleted_at IS NULL;

CREATE TABLE user_photos (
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
CREATE INDEX user_photos_ready_idx ON user_photos (user_id) WHERE review_state = 'approved';

CREATE TABLE user_interests (
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tag      text NOT NULL,
  PRIMARY KEY (user_id, tag)
);
CREATE INDEX user_interests_tag_idx ON user_interests (tag);

-- ---------- 认证 ----------

-- 验证码只存哈希；一个手机号同时只有一条有效码
CREATE TABLE otp_codes (
  phone_hash   bytea PRIMARY KEY,
  code_hash    bytea NOT NULL,
  sent_at      timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL,
  attempts     smallint NOT NULL DEFAULT 0
);

-- refresh token 存哈希，可撤销、可多设备
CREATE TABLE refresh_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  bytea NOT NULL UNIQUE,
  device_id   text,
  expires_at  timestamptz NOT NULL,
  revoked_at  timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX refresh_tokens_user_idx ON refresh_tokens (user_id) WHERE revoked_at IS NULL;

CREATE TABLE consents (
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  privacy_version text NOT NULL,
  accepted_at     timestamptz NOT NULL DEFAULT now(),
  ip              inet,
  user_agent      text,
  PRIMARY KEY (user_id, privacy_version)          -- 政策改版要重新同意
);

CREATE TABLE user_prefs (
  user_id           uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  age_min           smallint NOT NULL DEFAULT 22,
  age_max           smallint NOT NULL DEFAULT 30,
  distance_km       smallint NOT NULL DEFAULT 10,
  show_online       boolean NOT NULL DEFAULT true,
  verified_only     boolean NOT NULL DEFAULT true,
  hide_distance     boolean NOT NULL DEFAULT false,
  photo_visibility  text NOT NULL DEFAULT 'matched',   -- matched | all
  personalized_feed boolean NOT NULL DEFAULT true,     -- 算法推荐开关（可关闭）
  push_enabled      boolean NOT NULL DEFAULT true,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CHECK (age_min >= 18 AND age_max <= 80 AND age_min <= age_max)
);

-- 推荐服务写这张表：同频度与距离都是「对某个观察者」而言，不属于用户本身。
-- 客户端只读，不参与计算——避免把算法逻辑编译进 App。
CREATE TABLE feed_scores (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  peer_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score       smallint NOT NULL CHECK (score BETWEEN 0 AND 100),
  distance_m  integer NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, peer_id)
);
CREATE INDEX feed_scores_rank_idx ON feed_scores (user_id, score DESC);

-- ---------- 互动 ----------

CREATE TABLE likes (
  id         bigserial PRIMARY KEY,
  from_user  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       text NOT NULL DEFAULT 'like' CHECK (kind IN ('like','super')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (from_user, to_user)                    -- 重复喜欢幂等
);
CREATE INDEX likes_inbox_idx ON likes (to_user, created_at DESC);
CREATE INDEX likes_outbox_idx ON likes (from_user, created_at DESC);

CREATE TABLE passes (
  from_user  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (from_user, to_user)
);

CREATE TABLE matches (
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
CREATE UNIQUE INDEX matches_pair_idx ON matches (user_a, user_b);
CREATE INDEX matches_inbox_idx ON matches (user_b, last_message_at DESC);
CREATE INDEX matches_inbox2_idx ON matches (user_a, last_message_at DESC);

CREATE TABLE messages (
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
CREATE INDEX messages_thread_idx ON messages (match_id, created_at DESC);

-- 高并发下按月分区，示例：
-- CREATE TABLE messages_2026_01 PARTITION OF messages FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');

CREATE TABLE message_reads (
  message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  read_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id)
);

-- ---------- 安全与运营 ----------

CREATE TABLE reports (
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
CREATE INDEX reports_open_idx ON reports (status, created_at) WHERE status IN ('open','reviewing');

CREATE TABLE blocks (
  blocker_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id)
);
CREATE INDEX blocks_blocked_idx ON blocks (blocked_id);

CREATE TABLE moderation_results (
  id          bigserial PRIMARY KEY,
  target_kind text NOT NULL CHECK (target_kind IN ('message','photo','profile_text')),
  target_id   text NOT NULL,
  provider    text NOT NULL,                     -- 自研 / 云厂商
  verdict     text NOT NULL CHECK (verdict IN ('pass','review','block')),
  score       numeric(4,3),
  labels      jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX moderation_target_idx ON moderation_results (target_kind, target_id);

CREATE TABLE devices (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  push_token text NOT NULL,
  platform   text NOT NULL CHECK (platform IN ('android','ios')),
  last_seen  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (push_token)
);

CREATE TABLE audit_log (
  id         bigserial PRIMARY KEY,
  actor_id   uuid,
  action     text NOT NULL,
  target     text,
  meta       jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_actor_idx ON audit_log (actor_id, created_at DESC);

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
