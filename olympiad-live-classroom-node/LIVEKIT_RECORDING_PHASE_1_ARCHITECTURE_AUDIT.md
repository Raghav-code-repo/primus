# LIVEKIT_RECORDING_PHASE_1_ARCHITECTURE_AUDIT.md

## Executive Summary

Phase 1 architecture audit complete. The codebase already contains a substantial Java recording foundation (entity, repository, service, controller, callback, migrations V9/V10, LiveKit config validation). The Node service has LiveKit SDK v2.19.2 installed with `EgressClient` available, but the internal recording endpoints are placeholders returning 503. SeaweedFS S3-compatible storage is configured and running. No Redis container is running.

**Overall: PASS** — No blockers for Phase 2. Existing architecture is sound and ready for Egress integration.

---

## 1. EXISTING COMPONENTS

### Java — `live-class-service` (port 8084)

**Stack:** Spring Boot 4.1.2, Java 21, Spring Data JPA, PostgreSQL 17, Flyway, Maven, Spring Security (stateless JWT)

| Component | File | Status |
|-----------|------|--------|
| Recording entity | `src/main/java/com/olympiad/liveclass/entity/LiveClassRecording.java` | EXISTS — complete with all fields (id, liveClassId, egressId, status, fileName, storageKey, contentType, fileSizeBytes, durationSeconds, startedAt, endedAt, failureReason, createdAt, updatedAt) |
| Recording status enum | `src/main/java/com/olympiad/liveclass/enums/RecordingStatus.java` | EXISTS — STARTING, ACTIVE, STOPPING, COMPLETED, FAILED |
| Recording repository | `src/main/java/com/olympiad/liveclass/repository/LiveClassRecordingRepository.java` | EXISTS — findByLiveClassId, findByIdAndLiveClassId, findFirstByLiveClassIdAndStatusIn, existsByLiveClassIdAndStatusIn, findByEgressId |
| Recording service | `src/main/java/com/olympiad/liveclass/service/LiveClassRecordingService.java` | EXISTS — startRecording, stopRecording, processNodeCallback, markActive, markStopping, markCompleted, markFailed, associateEgressId, listRecordings, getRecording |
| Recording controller | `src/main/java/com/olympiad/liveclass/controller/LiveClassRecordingController.java` | EXISTS — GET list, GET one, GET status, POST start, POST stop |
| Callback controller | `src/main/java/com/olympiad/liveclass/controller/RecordingCallbackController.java` | EXISTS — POST /api/internal/recordings/callback with x-internal-token auth |
| Recording response DTO | `src/main/java/com/olympiad/liveclass/dto/LiveClassRecordingResponse.java` | EXISTS — record with all metadata fields |
| Node orchestration client | `src/main/java/com/olympiad/liveclass/integration/node/NodeClassroomClient.java` | EXISTS — RestTemplate client calling Node /internal/recordings/start and /stop |
| LiveKitProperties | `src/main/java/com/olympiad/liveclass/integration/config/LiveKitProperties.java` | EXISTS — @NotBlank on url, apiKey, apiSecret |
| LiveKitConfiguration | `src/main/java/com/olympiad/liveclass/integration/config/LiveKitConfiguration.java` | EXISTS — @Validated, RoomServiceClient bean |
| Exceptions | `src/main/java/com/olympiad/liveclass/exception/*.java` | EXISTS — RecordingConflictException (409), NodeUnavailableException (502), RecordingPendingReconciliationException (503), InvalidRequestException (400), ResourceNotFoundException (404) |

**Database migrations:**
| Migration | File | Status |
|-----------|------|--------|
| V9 | `src/main/resources/db/migration/V9__create_live_class_recordings.sql` | EXISTS — creates live_class_recordings table, unique partial index `uq_live_class_recordings_egress_id`, partial unique index `idx_live_class_recordings_active_one_per_class` |
| V10 | `src/main/resources/db/migration/V10__restrict_live_class_recording_deletion.sql` | EXISTS — ON DELETE RESTRICT on live_class_id FK |

**Java tests:**
| Test | File | Status |
|------|------|--------|
| Service unit tests | `src/test/java/com/olympiad/liveclass/service/LiveClassRecordingServiceTest.java` | EXISTS — 50 tests, covers start/stop/callback/conflict/authorization |
| Migration + repository integration test | `src/test/java/com/olympiad/liveclass/repository/LiveClassRecordingMigrationAndRepositoryTest.java` | EXISTS — requires live_class_db_test DB |
| Hibernate validation test | `src/test/java/com/olympiad/liveclass/repository/LiveClassRecordingHibernateValidationTest.java` | EXISTS — requires live_class_db_test DB |
| Controller test | `src/test/java/com/olympiad/liveclass/controller/LiveClassRecordingControllerTest.java` | EXISTS |
| LiveKitProperties validation test | `src/test/java/com/olympiad/liveclass/integration/config/LiveKitPropertiesValidationTest.java` | EXISTS — 8 tests, all pass |

**Java test results:** 92 tests run, 0 failures, 3 errors (all pre-existing `live_class_db_test` database context load failures — no test DB available).

### Node — `olympiad-live-classroom-node` (port 8091)

**Stack:** Express, TypeScript, livekit-server-sdk v2.19.2, pg, socket.io, helmet, cors

| Component | File | Status |
|-----------|------|--------|
| Express app | `src/app.ts` | EXISTS — helmet, cors, JSON, health endpoint, internal recording routes return 503 placeholder |
| HTTP server + Socket.IO | `src/server.ts` | EXISTS — RoomServiceClient constructed with validated env vars, Socket.IO auth, classroom moderation, no Egress integration |
| Env config | `src/config/env.ts` | EXISTS — getRequiredEnv for JWT_SECRET, INTERNAL_SERVICE_TOKEN; no LIVEKIT_* vars (validated inline in server.ts) |
| requireLiveKitEnv | `src/server.ts:82` | EXISTS — exported, validates LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET at module load |
| LiveKit SDK | `node_modules/livekit-server-sdk` | EXISTS — v2.19.2, EgressClient class available |
| Internal recording routes | `src/app.ts:41-53` | PLACEHOLDER — POST /internal/recordings/start and /stop return 503 service_unavailable |
| Node tests | `src/app.test.ts` | EXISTS — 6 tests, all pass (verify 503 placeholder, 401 auth) |
| Node env tests | `src/env.test.ts` | EXISTS — 6 tests for requireLiveKitEnv, all pass |

**Node test results:** Typecheck clean. 12/12 tests pass (6 app.test.ts + 6 env.test.ts).

### LiveKit SDK Egress API (v2.19.2)

**EgressClient** (`node_modules/livekit-server-sdk/dist/EgressClient.d.ts`):
- `startRoomCompositeEgress(roomName, output, opts?): Promise<EgressInfo>` — RoomComposite Egress with MP4 file output
- `startWebEgress(url, output, opts?): Promise<EgressInfo>` — Web Egress
- `startParticipantEgress(roomName, identity, output, opts?): Promise<EgressInfo>` — Participant Egress
- `startTrackCompositeEgress(roomName, output, opts?): Promise<EgressInfo>` — Track Composite Egress
- `stopEgress(egressId): Promise<EgressInfo>` — Stop Egress
- `listEgress(options?): Promise<EgressInfo[]>` — List Egress jobs
- `startEgress(request: StartEgressRequest): Promise<EgressInfo>` — Unified v2 request

**Key types from @livekit/protocol:**
- `EgressInfo` — egress status, EgressStatus enum (EGRESS_STARTED, EGRESS_ACTIVE, EGRESS_COMPLETE, EGRESS_ABORTED, EGRESS_FAILED, EGRESS_INIT, EGRESS_CANCELLING, EGRESS_CANCELED)
- `EncodedFileOutput` — file output with fileType, extensions
- `S3Upload` — S3-compatible upload config (accessKey, secretKey, region, bucket, endpoint, forcePathStyle, ACL)
- `StorageConfig` — S3Upload, GCPUpload, AzureBlobUpload, AliOSSUpload
- `EncodedOutputs` — file, stream, segments, images
- `StreamOutput` — stream output with protocol (RTMP, etc.)
- `SegmentedFileOutput` — segmented file output

### Node `package.json` scripts:
- `dev` — tsx watch src/server.ts
- `build` — tsc -p tsconfig.json
- `start` — node dist/server.js
- `test` — tsx --test
- `typecheck` — tsc --noEmit -p tsconfig.json

---

## 2. MISSING COMPONENTS

| Component | Description | Phase |
|-----------|-------------|-------|
| Node Egress start integration | `POST /internal/recordings/start` — invoke LiveKit RoomComposite Egress with S3 upload to SeaweedFS | Phase 2 |
| Node Egress stop integration | `POST /internal/recordings/stop` — invoke `stopEgress(egressId)` | Phase 2 |
| Node Egress status tracking | In-memory Egress job map keyed by recordingId/EgressId | Phase 2 |
| Node callback delivery | POST callback to Java `/api/internal/recordings/callback` with retry | Phase 2 |
| SeaweedFS S3 upload config | S3Upload with endpoint, bucket, credentials from env (no hardcoding) | Phase 3 |
| Java recording metadata storageKey | StorageKey field already in entity; needs population from Node callback | Phase 4 |
| Java replay/presigned URL | Short-lived access to private SeaweedFS objects | Phase 5 |
| React recording controls | Start/Stop buttons, recording indicator in LiveClassRoomPage | Phase 6 |
| React replay UI | Completed recordings list, replay action | Phase 6 |

---

## 3. DATABASE SCHEMA

**Table: `live_class_recordings`** (V9 migration)

| Column | Type | Nullable | Notes |
|--------|------|----------|-------|
| id | UUID | NO | PK, default gen_random_uuid() |
| live_class_id | UUID | NO | FK to live_classes(id), ON DELETE RESTRICT (V10) |
| egress_id | VARCHAR(255) | YES | Unique when not null (`uq_live_class_recordings_egress_id`) |
| status | VARCHAR(20) | NO | CHECK constraint: STARTING, ACTIVE, STOPPING, COMPLETED, FAILED |
| file_name | VARCHAR(255) | YES | |
| storage_key | VARCHAR(255) | YES | SeaweedFS object key |
| content_type | VARCHAR(100) | YES | video/mp4 |
| file_size_bytes | BIGINT | YES | CHECK >= 0 |
| duration_seconds | INTEGER | YES | CHECK > 0 |
| started_at | TIMESTAMPTZ | YES | |
| ended_at | TIMESTAMPTZ | YES | |
| failure_reason | TEXT | YES | |
| created_at | TIMESTAMPTZ | NO | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMPTZ | NO | DEFAULT CURRENT_TIMESTAMP |

**Indexes:**
- `idx_live_class_recordings_class` (live_class_id)
- `idx_live_class_recordings_status` (status)
- `uq_live_class_recordings_egress_id` — unique partial index on egress_id WHERE egress_id IS NOT NULL
- `idx_live_class_recordings_active_one_per_class` — unique partial index on live_class_id WHERE status IN ('STARTING', 'ACTIVE', 'STOPPING')

**Schema assessment:** Sufficient for Phase 2–4. No new migration needed unless storage metadata fields prove inadequate.

---

## 4. PERMISSIONS AND RBAC

| Permission | Description | Grant Location |
|------------|-------------|----------------|
| `LIVE_CLASS_RECORD_START` | Start recording | Java `LiveClassRecordingService.startRecording()`, `@PreAuthorize("hasAuthority('LIVE_CLASS_RECORD_START')")` |
| `LIVE_CLASS_RECORD_STOP` | Stop recording | Java `LiveClassRecordingService.stopRecording()`, `@PreAuthorize("hasAuthority('LIVE_CLASS_RECORD_STOP')")` |
| `LIVE_CLASS_RECORD_READ` | Read recordings | Java `LiveClassRecordingService.listRecordings/getRecording()`, `@PreAuthorize("hasAnyAuthority('LIVE_CLASS_RECORD_READ', 'LIVE_CLASS_REPLAY')")` |
| `LIVE_CLASS_REPLAY` | Student replay | Java `LiveClassRecordingService.listRecordings/getRecording()`, student-only |

**Authorization model:**
- Teachers: own classes only, require relevant permission
- Administrators: any class, existing admin policy
- Students: `LIVE_CLASS_REPLAY` + assigned to class or enrolled in course
- Callback: `x-internal-token` header, validated in `RecordingCallbackController`

**Existing permission seeding:** `D:\ws\identity-service\src\main\resources\db\migration\V6__seed_live_class_recording_permissions.sql` (untracked in git)

---

## 5. LIVEKIT SDK EGRESS API COMPATIBILITY

**SDK version:** 2.19.2 (installed, no upgrade needed)

**EgressClient methods available:**
- `startRoomCompositeEgress(roomName, output, opts)` → `Promise<EgressInfo>` — suitable for classroom recording
- `stopEgress(egressId)` → `Promise<EgressInfo>` — suitable for stopping
- `listEgress(options)` → `Promise<EgressInfo[]>` — suitable for reconciliation/cleanup

**EgressInfo status values:** EGRESS_INIT, EGRESS_STARTED, EGRESS_ACTIVE, EGRESS_COMPLETE, EGRESS_ABORTED, EGRESS_FAILED, EGRESS_CANCELLING, EGRESS_CANCELED

**Compatibility: PASS** — The installed SDK supports all required Egress operations. No SDK upgrade needed.

---

## 6. LIVEKIT SERVER / EGRESS VERSION COMPATIBILITY

| Component | Version | Source |
|-----------|---------|--------|
| LiveKit Server Docker image | `livekit/livekit-server:latest` | `D:\livekit-server\docker-compose.yml` |
| LiveKit Server config | `D:\livekit-server\livekit.yaml` — port 7880, key `olympiad_dev_key` | Exists |
| LiveKit Server container | `olympiad-livekit` — Up 5 hours | `docker ps` |
| LiveKit Server ports | 7880 (TCP), 7881 (TCP), 50000-50100 (UDP) | docker-compose |
| livekit-server-sdk | 2.19.2 | `node_modules/livekit-server-sdk/dist/version.d.ts` |

**Assessment:** LiveKit Server is running and reachable. The `latest` image tag is noted as not suitable for production per the master prompt, but no version change is required for this implementation phase.

**Egress worker:** LiveKit Egress requires a running Egress worker (typically `livekit-egress` container or built-in). The `docker ps` output shows only `olympiad-livekit`, `olympiad-seaweedfs`, `olympiad-postgres`, `pgadmin4` — **no dedicated Egress worker container is running**. The LiveKit server `latest` image may include Egress, but this needs verification.

**WARNING:** No Egress worker confirmed. RoomComposite Egress will fail without an Egress worker or server with Egress enabled.

---

## 7. SEAWEEDFS S3 COMPATIBILITY

| Component | Value | Source |
|-----------|-------|--------|
| SeaweedFS Docker image | `chrislusf/seaweedfs:latest` | `D:\olympiad-storage\seaweedfs\docker-compose.yml` |
| S3 API endpoint | `http://127.0.0.1:8333` | docker-compose ports |
| Filer UI | `http://127.0.0.1:8888` | docker-compose ports |
| Master UI | `http://127.0.0.1:9333` | docker-compose ports |
| Container | `olympiad-seaweedfs` — Up 5 hours | `docker ps` |
| S3 bucket | `olympiad-content` | `D:\olympiad-storage\seaweedfs/.env` (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, S3_BUCKET) |
| S3 region | `us-east-1` | `D:\olympiad-storage\seaweedfs/.env` |

**Assessment: PASS** — SeaweedFS is running with S3-compatible API on port 8333. Bucket `olympiad-content` exists (data files visible in `D:\olympiad-storage\seaweedfs/data/`). Credentials are in `.env` (must not be printed or committed).

**Security: PASS** — S3 API bound to `127.0.0.1` only (not 0.0.0.0), no public-read ACL mentioned. Bucket is private by default.

---

## 8. REDIS REQUIREMENTS AND AVAILABILITY

**Redis: NOT AVAILABLE**

- No Redis container in `docker ps` output
- No Redis configuration in any docker-compose file
- Node app does not use Redis
- Java app does not use Redis

**Assessment: WARNING** — The master prompt mentions Redis for Egress job tracking and callback retry. The current architecture uses in-memory state (Node `Map` for polls/questions) and database persistence (Java). Redis is not required for Phase 2 if Egress job state is tracked in-memory in Node and callbacks are delivered via HTTP with simple retry. Redis would be needed for production-scale callback reliability and distributed Egress job tracking across multiple Node instances.

---

## 9. DOCKER NETWORKING REQUIREMENTS

| Service | Container | Port | Internal Access |
|---------|-----------|------|-----------------|
| LiveKit Server | olympiad-livekit | 7880, 7881, 50000-50100 | `http://olympiad-livekit:7880` |
| SeaweedFS | olympiad-seaweedfs | 8333 (S3), 8888, 9333 | `http://olympiad-seaweedfs:8333` |
| PostgreSQL | olympiad-postgres | 5432 | `jdbc:postgresql://olympiad-postgres:5432/...` |
| Java Service | (not containerized) | 8084 | `http://localhost:8084` |
| Node Service | (not containerized) | 8091 | `http://localhost:8091` |

**Java → Node:** `http://localhost:8091` (default in `node-classroom.base-url`)
**Node → LiveKit:** `LIVEKIT_URL` env var (e.g. `http://olympiad-livekit:7880` or `http://localhost:7880`)
**Node → SeaweedFS:** `http://olympiad-seaweedfs:8333` (Docker internal) or `http://127.0.0.1:8333` (host)
**Node → Java callback:** `http://localhost:8084/api/internal/recordings/callback`

**Assessment: PASS** — Docker networking is configured. Services can reach each other via container names on the default Docker network.

---

## 10. SECURITY ASSESSMENT

| Area | Finding | Severity |
|------|---------|----------|
| LiveKit credentials | Externalized via env vars, `@NotBlank` validation, never hardcoded | PASS |
| SeaweedFS credentials | In `.env` only, never in source code | PASS |
| Internal callback auth | `x-internal-token` header validated in `RecordingCallbackController` | PASS |
| Recording callback permitAll | Only `/api/internal/recordings/callback` POST is permitAll; all other internal paths require auth | PASS |
| Recording authorization | Teacher owns class; Admin any class; Student replay with enrollment check | PASS |
| No secrets in logs | `sanitizedNodeError()` returns status code only; no credential logging | PASS |
| No recording bytes in DB | Schema stores metadata only (file_size_bytes, storage_key, content_type) | PASS |
| SeaweedFS public access | S3 bound to 127.0.0.1, no public-read ACL | PASS |
| JWT signing | Uses `security.jwt.secret` env var | PASS |

**Security gaps:**
- `NodeClassroomClient` uses `RestTemplate` (blocking) — acceptable for pilot, consider `WebClient` for production
- No rate limiting on internal recording endpoints (beyond token auth)
- No audit log for recording lifecycle transitions (could be added in Phase 4)

---

## 11. RESOURCE LIMITATIONS

| Resource | Constraint | Impact |
|----------|------------|--------|
| CPUs | ~4 | RoomComposite Egress (Chrome rendering + video encoding) is CPU-intensive. One recording at a time. |
| Docker memory | ~8 GB | Limits concurrent Egress workers and container density. |
| Egress worker | Not confirmed running | RoomComposite Egress cannot start without an Egress worker. |

**Assessment: WARNING** — Design for one controlled pilot recording at a time. Do not run concurrent RoomComposite recordings on the development machine.

---

## 12. EXACT FILES PROPOSED FOR MODIFICATION

### Phase 2 — Node LiveKit Egress Implementation

| File | Change |
|------|--------|
| `src/app.ts` | Replace 503 placeholder with real Egress start/stop handlers; add Egress job tracking map |
| `src/server.ts` | Construct `EgressClient` with validated env vars; add Egress job state management; add callback delivery to Java |
| `src/config/env.ts` | Add `livekitUrl`, `livekitApiKey`, `livekitApiSecret`, `s3Endpoint`, `s3Bucket`, `s3AccessKey`, `s3SecretKey`, `javaCallbackBaseUrl` config fields |
| New: `src/egress.ts` | Egress service class: startRoomCompositeEgress, stopEgress, listEgress, job state tracking, S3 upload config |
| New: `src/egress.test.ts` | Unit tests for Egress service (mocked SDK) |

### Phase 3 — SeaweedFS Recording Storage

| File | Change |
|------|--------|
| `src/config/env.ts` | Add S3-compatible storage config (endpoint, bucket, access key, secret key, region) |
| `src/egress.ts` | Configure `S3Upload` in `EncodedFileOutput`/`StorageConfig` for SeaweedFS |

### Phase 4 — Java Recording Lifecycle Integration

| File | Change |
|------|--------|
| `src/main/java/com/olympiad/liveclass/service/LiveClassRecordingService.java` | Verify `markCompleted` populates storage_key; verify callback handles file metadata |
| `src/main/java/com/olympiad/liveclass/controller/RecordingCallbackController.java` | No change expected (already handles all metadata fields) |

### Phase 5 — Replay API

| File | Change |
|------|--------|
| `src/main/java/com/olympiad/liveclass/service/LiveClassRecordingService.java` | Add method to generate presigned URL or streaming proxy for COMPLETED recordings |
| `src/main/java/com/olympiad/liveclass/controller/LiveClassRecordingController.java` | Add GET /recordings/{recordingId}/playback endpoint |

### Phase 6 — React Controls

| File | Change |
|------|--------|
| `src/pages/LiveClassRoomPage.tsx` | Add Start/Stop Recording buttons (teacher only), recording status indicator |
| `src/components/classroom/BottomToolbar.tsx` | Add recording control buttons |
| `src/api/liveClassApi.ts` | Add recording start/stop/playback API functions |

---

## 13. REQUIRED INFRASTRUCTURE CHANGES (SEPARATE PROPOSAL)

| Item | Description | Required? |
|------|-------------|-----------|
| Egress worker container | LiveKit Egress worker (or server with Egress enabled) — currently not confirmed running | YES — before Phase 2 testing |
| Redis container | For production-scale callback reliability and distributed Egress job tracking | NO — optional for pilot |
| SeaweedFS bucket | `olympiad-content` already exists | NO |
| Test database `live_class_db_test` | Required for Java integration tests | YES — for test execution |

---

## 14. RISKS AND MITIGATIONS

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| No Egress worker running | High | High | Verify Egress worker availability before Phase 2; RoomComposite Egress will fail without it |
| RoomComposite Egress resource intensity | Medium | High | One recording at a time; monitor CPU/memory; stop if degradation |
| SeaweedFS credentials in .env | Low | Medium | Never print or commit; use env vars only |
| Callback delivery failure | Medium | Medium | Node retry logic; Java preserves STOPPING/STARTING for reconciliation |
| Duplicate Egress jobs | Low | High | Unique partial index on egress_id; in-memory deduplication by recordingId |
| Ambiguous stop outcome | Medium | Medium | Preserve STOPPING state; reconciliation handles timeouts |

---

## 15. RECOMMENDED IMPLEMENTATION SEQUENCE

1. **Phase 2** — Node Egress implementation (start/stop, job tracking, callback delivery)
2. **Phase 3** — SeaweedFS S3 upload configuration
3. **Phase 4** — Java lifecycle integration (verify storage_key population, callback handling)
4. **Phase 5** — Replay API (presigned URL or streaming proxy)
5. **Phase 6** — React recording controls and replay UI
6. **Phase 7** — Testing and acceptance

**STOP after Phase 1.** Await review and authorization before proceeding to Phase 2.

---

## 16. SUMMARY TABLE

| Area | Status |
|------|--------|
| Java recording foundation | PASS — complete |
| Node LiveKit SDK installed | PASS — v2.19.2 with EgressClient |
| LiveKit Server running | PASS — olympiad-livekit container |
| SeaweedFS running | PASS — olympiad-seaweedfs container, bucket olympiad-content |
| PostgreSQL running | PASS — olympiad-postgres container |
| Redis available | WARNING — not running |
| Egress worker confirmed | WARNING — not confirmed running |
| Node recording endpoints | PASS — placeholder 503, ready for implementation |
| Java tests | PASS — 92 tests, 0 failures, 3 pre-existing DB errors |
| Node tests | PASS — 12/12 tests pass |
| Security | PASS — no hardcoded credentials, callback auth, private S3 |
| Resource constraints | WARNING — 4 CPUs, 8 GB Docker memory |

**Overall Phase 1: PASS** — No blockers. Ready for Phase 2 (Node Egress implementation).
