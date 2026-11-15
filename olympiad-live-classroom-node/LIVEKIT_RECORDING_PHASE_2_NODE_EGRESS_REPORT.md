# LIVEKIT_RECORDING_PHASE_2_NODE_EGRESS_REPORT.md

## Phase Objective and Scope

Implement LiveKit RoomComposite Egress orchestration in the Node service (`olympiad-live-classroom-node`), replacing the existing HTTP 503 placeholder endpoints with real Egress start/stop operations, while preserving the existing Java–Node authentication and callback contract.

**In scope:**
1. LiveKit Egress client initialization
2. RoomComposite Egress start operation
3. Egress stop operation
4. Recording lifecycle state/error handling in Node
5. Authenticated callback reporting to Java
6. Automated tests using mocks
7. Environment configuration validation
8. Documentation of required Egress and storage configuration

**Out of scope (not implemented):**
- React recording controls or student replay
- SeaweedFS bucket or access-policy changes
- Egress worker installation or configuration
- Redis or new database
- Java recording lifecycle changes
- Docker Compose changes
- `.env` file changes
- Production recording tests

---

## Initial Architecture Findings

### Contracts Verified

**Java → Node (Java calls Node):**
- `POST /internal/recordings/start` — Body: `{"classId": "<UUID>", "roomName": "<string>"}`, Header: `x-internal-token`
- `POST /internal/recordings/stop` — Body: `{"recordingId": "<UUID>", "egressId": "<string>"}`, Header: `x-internal-token`
- Java expects start response to contain `egressId` field (extracted via `extractEgressId()`)

**Node → Java callback (Node calls Java):**
- `POST /api/internal/recordings/callback` — Header: `x-internal-token`, Body: `RecordingCallbackRequest` with fields `classId`, `recordingId`, `egressId`, `status`, `failureReason`, `fileName`, `contentType`, `fileSizeBytes`, `durationSeconds`
- Valid callback transitions: STARTING→ACTIVE/FAILED, STOPPING→COMPLETED/FAILED, ACTIVE→FAILED

**SDK:** `livekit-server-sdk@2.19.2` — `EgressClient` with `startRoomCompositeEgress(roomName, output, opts)`, `stopEgress(egressId)`, `listEgress(options)`

**Contract defect identified:** Java does not send `recordingId` to Node in the start request (only `classId` and `roomName`). Node cannot include the Java recording UUID in callbacks because it never receives it. Java must pass `recordingId` in the start request body for callback-driven state transitions to work correctly. This requires a Java-side change (out of scope for Phase 2).

---

## Backup Path and SHA-256 Verification

**Backup directory:** `D:\olympiad-recording-pilot-backup-20261110-154722\phase-2-node-egress\`

**SHA-256 hashes (original files):**
```
70CE5BA1067D657B1BCB92D6EFE9B704F8F137D2DE64343E6745421A2C5A197E  app.ts
BFDE16A4EB9B11A3DE64F5A1E167E8B4EE0B17718310F69052FCC7510F4DDD0D  server.ts
B59D261F79B51DA92DBD86C1A52FFCD3621E7DC1775C600EF6CD53706F935923  env.ts
66C7E807413F6250C0F8CC3759929DCE7C2FF47B34066E0C3D99CF3F720124CB  app.test.ts
AD3F677928561CC08E2EDF836A8F8AF182A6A50147013EEAC54EB63AB59979A4  env.test.ts
9CB6D411058BB8F8ABAB46B125163E86ACE0E5B87E1FEEEAF0B7348EEB2A37AA  package.json
3AC4A98C205D93BA8DC55D5FEF0957B9CDAFA1DBDE89441460B0F32CDDF7E2C2  tsconfig.json
```

Backup copies match originals (verified via `SHA256SUMS.txt` in backup directory).

---

## Files Modified

| File | Change |
|------|--------|
| `src/app.ts` | Replaced 503 placeholder handlers with real Egress start/stop; added callback delivery; exports `egressService` instance |
| `src/server.ts` | Added Egress status poller (10s interval); imports `egressService`, `deliverCallback`, `buildCallbackPayload`, `mapEgressStatusToJava`; clears poller on shutdown |
| `src/config/env.ts` | Added `livekitUrl`, `livekitApiKey`, `livekitApiSecret` (required via `getRequiredEnv`); `javaCallbackBaseUrl` (optional, default `http://localhost:8084`); `s3Endpoint`, `s3Bucket`, `s3AccessKey`, `s3SecretKey`, `s3Region` (optional, no defaults) |

**Files Created:**
| File | Purpose |
|------|---------|
| `src/egress.ts` | EgressService class: SDK wrapper, job tracking, S3 output config builder, status mapping |
| `src/callback.ts` | Callback delivery to Java: HTTP client with bounded retries, payload builder |
| `src/egress.test.ts` | Unit tests for EgressService (mocked SDK) — 11 tests |
| `src/callback.test.ts` | Unit tests for callback delivery (mocked fetch) — 6 tests |

---

## Egress Client Design

**EgressService class** (`src/egress.ts`):
- Constructor accepts `EgressClient` instance (dependency injection for testability) and optional `S3OutputConfig`
- `createEgressService()` factory creates the production instance with real `EgressClient` and config-driven S3 settings
- Jobs tracked in two maps: `jobsByEgressId` (for stop lookup) and `jobsByClassId` (for duplicate detection)
- `startRoomCompositeEgress(recordingId, classId, roomName)` — validates S3 config, builds `EncodedFileOutput` with `S3Upload` + `StorageConfig`, calls SDK, registers job, returns `{egressId, status, roomName}`
- `stopEgress(recordingId, egressId)` — looks up job by egressId, calls `stopEgress` SDK, updates job status
- `listEgress()` — delegates to SDK for reconciliation
- `mapEgressStatusToJava()` — maps `EgressStatus` enum to Java `RecordingStatus` strings

**S3 output configuration:** Built from env vars (`S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION`). `forcePathStyle: true` for SeaweedFS compatibility. Missing S3 config causes start to return 503 `configuration_missing`.

---

## Start Operation Behavior

**`POST /internal/recordings/start`:**
1. Validates `x-internal-token` header (401 if missing/invalid)
2. Validates `classId` and `roomName` in request body (400 if missing)
3. Checks for duplicate class (409 if class already has active Egress job)
4. Validates S3 output configuration (503 `configuration_missing` if missing)
5. Calls `egressClient.startRoomCompositeEgress(roomName, encodedOutputs)` with MP4 file output + S3 storage config
6. On success: registers job, sends callback to Java with status, returns `{egressId, status, roomName}` to Java
7. On SDK error: returns 502 `egress_error`
8. Does NOT mark recording successful merely because API request was submitted — status reflects actual Egress state from SDK response

---

## Stop Operation Behavior

**`POST /internal/recordings/stop`:**
1. Validates `x-internal-token` header (401 if missing/invalid)
2. Validates `recordingId` and `egressId` in request body (400 if missing)
3. Looks up job by egressId (404 if not found)
4. Returns early if job already terminal (COMPLETED/FAILED) without calling SDK
5. Calls `egressClient.stopEgress(egressId)`
6. Updates job status from SDK response
7. Returns `{egressId, status}` to Java
8. Does NOT claim MP4 finalized until completion confirmed via callback

---

## Idempotency and Error Handling

**Duplicate start protection:** `jobsByClassId` map prevents duplicate Egress jobs for the same class. Returns 409 `conflict` if class already has an active job.

**Error handling:**
- Missing S3 config → 503 `configuration_missing` (clear, actionable error)
- Duplicate class → 409 `conflict`
- Unknown egressId on stop → 404 `not_found`
- SDK errors → 502 `egress_error` with sanitized message (no stack traces or internal details)
- Network timeouts → SDK `requestTimeout: 30` seconds, caught and returned as 502

**Idempotency limits:**
- In-memory only — not durable across Node restarts (documented limitation)
- No Redis or new database (per constraints)
- If reconciliation cannot be safely performed, returns clear retriable error

---

## Java Callback Integration

**Callback delivery** (`src/callback.ts`):
- POST to `${javaCallbackBaseUrl}/api/internal/recordings/callback`
- Header: `x-internal-token` with `config.internalToken` value
- Body: `RecordingCallbackRequest` DTO matching Java contract exactly
- Bounded retries: 3 retries with 1s, 2s, 3s backoff (4 total attempts)
- 10-second timeout per attempt
- Non-fatal: callback failures do not affect start/stop response to Java
- Never logs the internal token

**Callback triggers:**
- After start: callback with status from SDK response (STARTING/ACTIVE/FAILED)
- After stop: callback with status from SDK response (STOPPING/COMPLETED/FAILED)
- Poller (server.ts, 10s interval): checks all jobs via `listEgress`, sends callback on status change, removes terminal jobs

**EgressStatus → Java RecordingStatus mapping:**
- EGRESS_STARTING → STARTING
- EGRESS_ACTIVE → ACTIVE
- EGRESS_ENDING → STOPPING
- EGRESS_COMPLETE → COMPLETED
- EGRESS_FAILED/EGRESS_ABORTED/EGRESS_LIMIT_REACHED → FAILED

---

## Environment Variables Required (names only)

| Variable | Required for | Notes |
|----------|-------------|-------|
| `LIVEKIT_URL` | Service startup | Already validated in `server.ts` |
| `LIVEKIT_API_KEY` | Service startup | Already validated in `server.ts` |
| `LIVEKIT_API_SECRET` | Service startup | Already validated in `server.ts` |
| `INTERNAL_SERVICE_TOKEN` | Service startup | Already validated in `env.ts` |
| `JAVA_CALLBACK_BASE_URL` | Service startup | Optional, defaults to `http://localhost:8084` |
| `S3_ENDPOINT` | Actual recording | Optional, no default — required for RoomComposite output |
| `S3_BUCKET` | Actual recording | Optional, no default |
| `S3_ACCESS_KEY` | Actual recording | Optional, no default |
| `S3_SECRET_KEY` | Actual recording | Optional, no default |
| `S3_REGION` | Actual recording | Optional, no default |

**Configuration tiers:**
- Required to start Node service: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `INTERNAL_SERVICE_TOKEN`
- Required to start an actual recording: `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION`
- Required only for future SeaweedFS deployment: Same S3 vars (used for `S3Upload` with `forcePathStyle: true`)

---

## Automated Test Results

| Suite | Tests | Passed | Failed | Skipped |
|-------|-------|--------|--------|---------|
| internal recording routes (app.test.ts) | 7 | 7 | 0 | 0 |
| callback delivery (callback.test.ts) | 6 | 6 | 0 | 0 |
| EgressService (egress.test.ts) | 11 | 11 | 0 | 0 |
| requireLiveKitEnv (env.test.ts) | 6 | 6 | 0 | 0 |
| **Total** | **30** | **30** | **0** | **0** |

**Test coverage:**
- Egress start: valid request, correct SDK invocation, Egress ID returned, missing S3 config, duplicate class, SDK error
- Egress stop: valid request, correct egressId, already-terminal, unknown job, SDK error
- Job tracking: getJobByEgressId, getJobByClassId, getAllJobs, removeJob
- Status mapping: all EgressStatus values mapped to Java RecordingStatus
- Callback: successful delivery, retry on non-OK, retry on fetch error, success on retry, payload building, null optional fields
- Regression: all existing tests (auth, session, health) continue to pass

**All existing Node tests continue to pass.** No existing test was removed or weakened.

---

## TypeScript and Lint Results

- **TypeScript:** `tsc --noEmit -p tsconfig.json` — PASS (no errors)
- **Lint:** No lint command configured in `package.json` (N/A)
- **SDK version:** `livekit-server-sdk@2.19.2` — confirmed, no upgrade

---

## Security Audit

| Check | Result |
|-------|--------|
| No hardcoded credentials | PASS — `dev-internal-token` only in test files as test values |
| No insecure defaults | PASS — all S3 config fields optional with no defaults; LiveKit uses `getRequiredEnv` |
| No token/secret logging | PASS — no `console.log` of credentials anywhere |
| Internal auth preserved | PASS — `requireInternalToken` middleware unchanged |
| Callback uses `x-internal-token` | PASS |
| Existing classroom routes unchanged | PASS — `/internal/classrooms/:classId/session` untouched |
| Camera/microphone untouched | PASS — no websocket or module changes |
| Chat/question untouched | PASS |
| Screen sharing untouched | PASS |
| No `.env` files changed | PASS |
| No Java source changed | PASS |
| No Docker/infrastructure changes | PASS |
| No new database or Redis | PASS |

---

## Known Limitations

1. **Contract defect:** Java does not send `recordingId` to Node in the start request. Node uses `classId` as `recordingId` in callbacks (best effort). Java must pass `recordingId` in the start request body for callback-driven state transitions to work correctly. This requires a Java-side change.

2. **In-memory job tracking:** Egress jobs are tracked in-memory only. State is lost on Node restart. Not durable across restarts (documented per constraints — no Redis or new database).

3. **Polling-based status checks:** Egress status is polled every 10 seconds via `listEgress`. No webhook endpoint configured in Phase 2. In production, webhooks from the Egress worker should replace polling.

4. **No Egress worker tested:** RoomComposite Egress requires a running Egress worker (not confirmed running in this environment). The implementation was tested with mocked SDK calls only. No actual Egress job was started against a real LiveKit server.

5. **S3 config required for recording:** Without `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION`, the start endpoint returns 503 `configuration_missing`. This is expected — SeaweedFS integration is Phase 3.

---

## Statement About Egress Worker Testing

**No real Egress worker was tested.** The implementation was validated using mocked `EgressClient` instances in unit tests. RoomComposite Egress requires a running Egress worker (or LiveKit server with Egress enabled), which was not confirmed available in this environment. Per the safety rules, no claim is made that a real recording works based only on mocked tests.

---

## Confirmation of Unchanged Items

The following were NOT modified in Phase 2:
- SeaweedFS configuration or buckets
- Docker Compose files
- LiveKit server configuration
- Actual `.env` files
- Any credentials or secrets
- Running services (no restarts)
- Java source code or database migrations
- React/frontend files
- Classroom camera, microphone, chat, question, screen-share, or WebSocket behavior

---

## Next Steps

Await explicit approval before proceeding to Phase 3 (SeaweedFS recording storage integration).
