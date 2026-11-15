# LIVEKIT_RECORDING_PHASE_2E_CONTRACT_ALIGNMENT_REPORT.md

## Phase Objective and Scope

Correct the recordingId contract mismatch between Java and Node identified in Phase 2.

**Problem:** Java `LiveClassRecordingService.startRecording()` persists a recording record (obtaining a real `recordingId` from the database), but `NodeClassroomClient.startRecording()` was sending only `classId` and `roomName` to Node — substituting `classId` for `recordingId`. Node then used `classId` as `recordingId` in callbacks to Java, which meant the wrong ID was recorded against Java's persisted recording entity.

**Required result:** The same actual recordingId must flow from Java database record → Node start request → Node job tracking → Java callback → Java recording lifecycle update.

**In scope:** Contract alignment between Java and Node recording endpoints, updated validation, updated tests.

**Out of scope:** SeaweedFS integration, Egress worker installation, Docker changes, credential rotation, `.env` modifications, Java schema changes, React UI, student replay, real recording tests, service restarts.

---

## Initial Mismatch

| Aspect | Before Phase 2E | After Phase 2E |
|--------|----------------|----------------|
| Java → Node start body | `{"classId": "...", "roomName": "..."}` | `{"recordingId": "...", "classId": "...", "roomName": "..."}` |
| Java `NodeClassroomClient.startRecording()` signature | `(UUID classId, String roomName)` | `(UUID recordingId, UUID classId, String roomName)` |
| Java service call to Node | `startRecording(classId, roomName)` | `startRecording(recording.getId(), classId, roomName)` |
| Node start body validation | `classId`, `roomName` | `recordingId`, `classId`, `roomName` |
| Node callback recordingId field | Used `classId` (wrong) | Uses actual `recordingId` from Java |
| Node EgressJob.recordingId | Populated with `classId` value | Populated with actual `recordingId` |

---

## Backup Directory and SHA-256 Verification

**Backup directory:** `D:\olympiad-recording-pilot-backup-20261110-162631\phase-2E-contract-alignment\`

**SHA-256 hashes (original files):**
```
AF8A3F69A9610BD53C59834D120D8FB4CF987BFF59E3175819BF8B088D18EDE4  java/NodeClassroomClient.java
1573F9D1E6F8A8A9175ABB8F89838AB878D0FECDC2F6299B1CBB2A998C0FADF9  java/LiveClassRecordingService.java
B6B1B1E7F42922270BF58D6F05A78CB8955E11087CCC3EDD999191AA2F85E6A7  java/LiveClassRecordingServiceTest.java
C92328F4AED6556C6BCC66C86CBC8DCC6AAF191F08A9D15F1F92C0FC08D22978  node/app.ts
16F19B33062318911DABD57778ACFC381095E4DF41A6C3E5A87667835DFDEFD8  node/egress.ts
E634D56257FDDB6E866CB335EC24517FAA6E4D73F33A58BACAE1524091D277B6  node/callback.ts
834444854C184298A12E76637FD5A95B8B873FFDE3F0973EFD3CCCC15D63309B  node/egress.test.ts
C7EC595ABD5DC166CB6ECA13D1B9C933082C32347E9B35700CBCA85951EC6871  node/callback.test.ts
89211AF703AF1F995DFA0FB7D80B9832F9F97F2F0B0F77CD35592073672686EE  node/app.test.ts
```

Backup copies match originals (verified via `SHA256SUMS.txt` in backup directory).

---

## Java Files Modified

| File | Change |
|------|--------|
| `src/main/java/com/olympiad/liveclass/integration/node/NodeClassroomClient.java` | Added `UUID recordingId` parameter to `startRecording()`; body now includes `"recordingId"` alongside `"classId"` and `"roomName"` |
| `src/main/java/com/olympiad/liveclass/service/LiveClassRecordingService.java` | `startRecording()` now passes `recording.getId()` (the persisted recording ID) to `nodeClassroomClient.startRecording(recording.getId(), classId, roomName)` |
| `src/test/java/com/olympiad/liveclass/service/LiveClassRecordingServiceTest.java` | Updated 3 test methods: mock `nodeClassroomClient.startRecording(eq(RECORDING_ID), eq(CLASS_ID), eq("test-room"))` and `verify()` calls match new 3-arg signature |

## Node Files Modified

| File | Change |
|------|--------|
| `src/app.ts` | Start handler now requires `recordingId` in request body (rejects missing/empty/whitespace with 400); passes actual `recordingId` to `egressService.startRoomCompositeEgress()`; callback payload uses `recordingId` instead of `classId` |
| `src/app.test.ts` | Updated start test to include `recordingId`; added 4 new tests: missing recordingId, empty recordingId, whitespace-only recordingId, missing classId, missing roomName |

## Node Files Created
(None — only existing files modified)

---

## Persisted RecordingId Flow

```
Java DB (LiveClassRecording entity)
    └─ recordingRepository.saveAndFlush() → recording.getId()
    └─ NodeClassroomClient.startRecording(recordingId=recording.getId(), classId, roomName)
    └─ HTTP POST /internal/recordings/start with body {recordingId, classId, roomName}
    └─ Node validates recordingId (non-empty, non-whitespace)
    └─ EgressService.startRoomCompositeEgress(recordingId, classId, roomName)
    └─ EgressJob stores: recordingId, classId, roomName, egressId
    └─ Node callback to Java POST /api/internal/recordings/callback
    └─ Body: {classId, recordingId=<actual ID>, egressId, status, ...}
    └─ Java processNodeCallback() looks up recording by recordingId
    └─ Validates classId matches recording's liveClassId
    └─ Validates egressId matches recording's egressId
    └─ Updates recording lifecycle status
```

---

## Updated Start Request Contract

**`POST /internal/recordings/start`**

Request body (all required):
```json
{
  "recordingId": "<persisted UUID from Java>",
  "classId": "<class UUID>",
  "roomName": "<LiveKit room name>"
}
```

Validation:
- `recordingId`: required, must be non-empty string, whitespace-only rejected (400)
- `classId`: required, must be string (400)
- `roomName`: required, must be string (400)
- `x-internal-token` header: required (401)

Response on success: `{ "egressId": "...", "status": "...", "roomName": "..." }`

---

## Updated Job Tracking Relationship

`EgressJob` interface already stored `recordingId`, `classId`, `roomName`, `egressId`, `status`. No structural changes needed. The fix ensures the correct `recordingId` (from Java) is stored instead of `classId`.

Duplicate prevention: `jobsByClassId` map prevents starting a second Egress job for the same class while one is active. `jobsByEgressId` map enables stop/poller lookup by Egress ID.

---

## Updated Callback Behavior

**`POST /api/internal/recordings/callback`**

Node now sends the actual `recordingId` from Java in every callback:

| Callback source | recordingId source | classId source | egressId source |
|----------------|-------------------|----------------|-----------------|
| Egress start | `recordingId` from Java start body | `classId` from job tracker or body | SDK `EgressInfo.egressId` |
| Egress status poller | `job.recordingId` | `job.classId` | SDK `EgressInfo.egressId` |
| Egress stop | `recordingId` from Java stop body | `classId` from job tracker or body | SDK `EgressInfo.egressId` |

Callback authentication via `x-internal-token` header unchanged. Bounded retries (3 retries, 1s/2s/3s backoff, 10s timeout) unchanged.

---

## Stop Request Contract Verification

**`POST /internal/recordings/stop`**

Java sends: `{"recordingId": "<UUID>", "egressId": "<string>"}` with `x-internal-token` header.

Node validates both fields (400 if missing), looks up job by `egressId` (404 if not found), calls `stopEgress(egressId)` SDK, returns `{ "egressId", "status" }`.

No changes needed — the stop contract already correctly used `recordingId` and `egressId` from the request body.

---

## Java Test Results

| Metric | Value |
|--------|-------|
| Tests run (LiveClassRecordingServiceTest) | 50 |
| Passed | 50 |
| Failed | 0 |
| Errors | 0 |
| Skipped | 0 |

Full Java suite: 92 tests, 0 failures, 2 pre-existing DB context errors (no test PostgreSQL available — same as before Phase 2E). No new failures introduced.

---

## Node Test Results

| Suite | Tests | Passed | Failed | Skipped |
|-------|-------|--------|--------|---------|
| internal recording routes | 12 | 12 | 0 | 0 |
| callback delivery | 6 | 6 | 0 | 0 |
| EgressService | 11 | 11 | 0 | 0 |
| requireLiveKitEnv | 6 | 6 | 0 | 0 |
| **Total** | **35** | **35** | **0** | **0** |

New Node test coverage:
- Start: valid request with recordingId, missing recordingId, empty recordingId, whitespace-only recordingId, missing classId, missing roomName
- All existing tests continue to pass

---

## TypeScript and Lint Results

- **TypeScript:** `tsc --noEmit -p tsconfig.json` — PASS (no errors)
- **Lint:** No lint command configured in `package.json` (N/A)
- **SDK version:** `livekit-server-sdk@2.19.2` — confirmed, no upgrade

---

## Cross-Service Contract Verification Table

| Contract item | Java sends | Node receives | Node callback sends | Java validates |
|---------------|-----------|---------------|--------------------|----------------|
| recordingId | Actual persisted ID (`recording.getId()`) | Same ID in `recordingId` field | Same ID in `recordingId` field | `recordingRepository.findById(recordingId)` |
| classId | Actual class ID | Same ID in `classId` field | Same ID in `classId` field | `recording.getLiveClassId()` matches |
| roomName | Existing room name from LiveClass entity | Same name in `roomName` field | As required by DTO | Existing validation |
| egressId | Not applicable before start | Returned by LiveKit SDK | Actual `EgressInfo.egressId` | `recording.getEgressId()` matches |

---

## Security Regression Results

| Check | Result |
|-------|--------|
| No `.env` files changed | PASS |
| No credentials added to source code | PASS |
| No development token fallback reintroduced | PASS (still uses `getRequiredEnv('INTERNAL_SERVICE_TOKEN')`) |
| Node internal authentication unchanged | PASS (`requireInternalToken` middleware, `x-internal-token` header) |
| Java callback authentication unchanged | PASS (`x-internal-token` header, `MessageDigest.isEqual` comparison) |
| No new public recording endpoints | PASS (same `/internal/recordings/start`, `/internal/recordings/stop`) |
| No Java RBAC permissions weakened | PASS |
| No database migrations changed | PASS |
| No Docker configuration changed | PASS |
| No LiveKit configuration changed | PASS |
| No SeaweedFS configuration changed | PASS |
| No React code changed | PASS |
| No camera/microphone/chat/question/screen-share code changed | PASS |
| No service restarted | PASS |
| No `classId`-as-`recordingId` fallback remaining | PASS (searched all source files) |

---

## Remaining Limitations

1. **No real Egress worker tested:** RoomComposite Egress requires a running Egress worker. Implementation validated with mocked SDK only. No claim that real recording works.
2. **In-memory job tracking:** Egress jobs tracked in-memory only; state lost on Node restart. Not durable (documented per constraints — no Redis or new database).
3. **Polling-based status checks:** Egress status polled every 10s via `listEgress`. No webhook endpoint configured in Phase 2.

---

## Confirmation of Unchanged Items

The following were NOT modified in Phase 2E:
- SeaweedFS configuration or buckets
- Docker Compose files
- LiveKit server configuration
- Actual `.env` files
- Any credentials or secrets
- Running services (no restarts)
- Java database schema or migrations
- React/frontend files
- Classroom camera, microphone, chat, question, screen-share, or WebSocket behavior

---

## Next Steps

Await explicit approval before proceeding to Phase 3 (SeaweedFS recording storage integration).
