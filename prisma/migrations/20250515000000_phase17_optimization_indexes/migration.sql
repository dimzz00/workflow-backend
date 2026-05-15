-- Phase 17: query optimization indexes

CREATE UNIQUE INDEX IF NOT EXISTS "step_executions_execution_id_step_id_key"
  ON "step_executions"("execution_id", "step_id");

CREATE INDEX IF NOT EXISTS "executions_tenant_id_status_created_at_idx"
  ON "executions"("tenant_id", "status", "created_at");

CREATE INDEX IF NOT EXISTS "executions_tenant_id_status_duration_ms_idx"
  ON "executions"("tenant_id", "status", "duration_ms");

CREATE INDEX IF NOT EXISTS "workflow_versions_workflow_id_idx"
  ON "workflow_versions"("workflow_id");

CREATE UNIQUE INDEX IF NOT EXISTS "api_keys_key_hash_key"
  ON "api_keys"("key_hash");

CREATE INDEX IF NOT EXISTS "api_keys_tenant_id_idx"
  ON "api_keys"("tenant_id");
