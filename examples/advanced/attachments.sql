-- 只给本机选修库增加附件登记表。已有表和练习记录都保留。
DO $$
BEGIN
  IF to_regclass('public.course_attachments') IS NULL THEN
    CREATE TABLE course_attachments (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      ticket_id uuid NOT NULL REFERENCES tickets(id),
      user_id uuid NOT NULL REFERENCES users(id),
      ready boolean NOT NULL DEFAULT false
    );
    ALTER TABLE course_attachments ENABLE ROW LEVEL SECURITY;
    ALTER TABLE course_attachments FORCE ROW LEVEL SECURITY;
    CREATE POLICY course_attachments_tenant ON course_attachments
      USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
      WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
    GRANT SELECT, INSERT, UPDATE (ready), DELETE ON course_attachments TO workhub_app;
  END IF;
END
$$;
