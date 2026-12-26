ALTER TABLE "tickets" ADD COLUMN "deleted_at" TIMESTAMPTZ(3);

CREATE TABLE "audit_events" (
  "id" UUID NOT NULL PRIMARY KEY,
  "tenant_id" UUID NOT NULL,
  "ticket_id" UUID NOT NULL,
  "actor_id" UUID NOT NULL,
  "action" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "audit_events_tenant_id_ticket_id_created_at_idx"
  ON "audit_events" ("tenant_id", "ticket_id", "created_at");

ALTER TABLE "audit_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_events" FORCE ROW LEVEL SECURITY;
CREATE POLICY "audit_tenant" ON "audit_events"
  USING ("tenant_id" = (SELECT NULLIF(current_setting('app.current_tenant_id', true), '')::uuid))
  WITH CHECK ("tenant_id" = (SELECT NULLIF(current_setting('app.current_tenant_id', true), '')::uuid));
