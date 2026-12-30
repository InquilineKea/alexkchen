-- Optional hosted PostgreSQL migration; keep this schema private, not in a public API.
-- Roles/authentication must be configured on the host. Do not expose service keys.
CREATE SCHEMA IF NOT EXISTS agent_coordination;
REVOKE ALL ON SCHEMA agent_coordination FROM PUBLIC;
CREATE TABLE agent_coordination.task (
 task_id text PRIMARY KEY, page_id text, question text NOT NULL, acceptance_criterion text NOT NULL,
 priority integer NOT NULL DEFAULT 0, state text NOT NULL DEFAULT 'todo' CHECK(state IN ('todo','running','blocked','done','cancelled')),
 lease_owner text, lease_expires_at timestamptz, fence bigint NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((state='running') = (lease_owner IS NOT NULL AND lease_expires_at IS NOT NULL)));
CREATE TABLE agent_coordination.task_event (event_id text PRIMARY KEY, task_id text REFERENCES agent_coordination.task(task_id), event_type text NOT NULL, authenticated_actor text NOT NULL, fence bigint, payload jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE agent_coordination.review_action (action_id text PRIMARY KEY, proposal_id text NOT NULL, content_sha256 text NOT NULL, action text NOT NULL CHECK(action IN ('approve','park','reject','reopen')), authenticated_human text NOT NULL, rationale text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE agent_coordination.run_cache (cache_key text PRIMARY KEY, input_sha256 text NOT NULL, parameter_sha256 text NOT NULL, tool_version text NOT NULL, model_version text, output_sha256 text NOT NULL, artifact_uri text NOT NULL, outcome text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX task_ready ON agent_coordination.task(state,priority DESC,lease_expires_at);
CREATE INDEX task_history ON agent_coordination.task_event(task_id,created_at);
REVOKE ALL ON ALL TABLES IN SCHEMA agent_coordination FROM PUBLIC;
-- Claim in a transaction; the service must derive actor from its authenticated identity:
-- WITH candidate AS (SELECT task_id FROM agent_coordination.task WHERE state='todo'
--   OR (state='running' AND lease_expires_at<=now()) ORDER BY priority DESC,task_id FOR UPDATE SKIP LOCKED LIMIT 1)
-- UPDATE agent_coordination.task t SET state='running',lease_owner=:actor,lease_expires_at=now()+interval '30 min',fence=fence+1,updated_at=now()
-- FROM candidate WHERE t.task_id=candidate.task_id RETURNING t.*;
-- Append an event in the SAME transaction. On completion require actor, matching fence, unexpired lease.
-- Never grant automated workers review_action INSERT: authenticated owner approval only, tied to content hash.

-- Private decision fork events: application validates decision-event.schema.json.
-- This is not a public table; authenticated roles/authorization are required before use.
CREATE TABLE agent_coordination.decision_event (
 event_id text PRIMARY KEY, fork_key text NOT NULL, recorded_at timestamptz NOT NULL,
 observer text NOT NULL, event_type text NOT NULL CHECK (event_type IN ('proposal','owner-steering','owner-correction','observed-outcome','policy-candidate')),
 branch_state text NOT NULL CHECK (branch_state IN ('open','chosen','parked','rejected','superseded','unknown')),
 review_state text NOT NULL CHECK (review_state IN ('needs-review','explicit-source-located','owner-confirmed','disputed','not-confirmed')),
 supersedes_event_id text REFERENCES agent_coordination.decision_event(event_id), payload jsonb NOT NULL,
 CHECK(event_type <> 'owner-correction' OR supersedes_event_id IS NOT NULL));
CREATE INDEX decision_event_fork_idx ON agent_coordination.decision_event(fork_key,recorded_at);
REVOKE ALL ON agent_coordination.decision_event FROM PUBLIC;
-- Event history is append-only by writer convention. Owner deletion/privacy requests remain possible.
-- Do not grant agent roles the ability to create authenticated owner approvals or publish private events.
