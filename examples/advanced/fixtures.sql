-- 仅初始化选修专用空库。用真实的 05 表结构，演员和工单不进入主线库。
CREATE ROLE workhub_app LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD 'local_lab';
GRANT SELECT ON users, memberships, tenants TO workhub_app;
GRANT SELECT, INSERT, UPDATE ON tickets TO workhub_app;
GRANT SELECT, INSERT ON audit_events TO workhub_app;

INSERT INTO tenants (id, name, slug, updated_at)
SELECT uuidv7(), slug, slug, now() FROM unnest(ARRAY['acme','nova','desk','bench']) AS slug;

INSERT INTO users (id, name, email, password_hash, updated_at)
SELECT uuidv7(), actor, actor || '@workhub.local', 'no-password-login', now()
FROM unnest(ARRAY['lin','bo']) AS actor;

INSERT INTO memberships (id, tenant_id, user_id, role)
SELECT uuidv7(), t.id, u.id, m.role::"MemberRole"
FROM (VALUES
  ('lin','acme','owner'), ('lin','nova','member'), ('bo','nova','owner'),
  ('lin','desk','owner'), ('bo','desk','agent'), ('lin','bench','owner')
) AS m(actor, slug, role)
JOIN tenants t ON m.slug = t.slug
JOIN users u ON m.actor = u.name;

-- 固定负载，其他专题的练习不会改变这个公司的工单数。
INSERT INTO tickets (id, tenant_id, title, created_by_id, updated_at)
SELECT uuidv7(), t.id, '测量工单 ' || i, u.id, now()
FROM generate_series(1, 5000) AS i, tenants t, users u
WHERE t.slug = 'bench' AND u.name = 'lin';
ANALYZE tickets;
