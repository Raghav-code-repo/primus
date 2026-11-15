# LIVEKIT_RECORDING_PHASE_3_SEAWEEDFS_STORAGE_REPORT.md

## Phase Objective

Prepare the existing Node LiveKit RoomComposite Egress integration to upload recordings to private SeaweedFS S3-compatible storage. Covers storage configuration, output construction, validation, object-key design, and automated tests. Does NOT cover Egress worker installation or a real recording.

---

## Initial Architecture Findings

### Node Project Current State
- `src/config/env.ts`: Used optional `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION` (no defaults, no validation)
- `src/egress.ts`: Built `S3Upload` + `StorageConfig` + `EncodedFileOutput` with `filepath: recordings/${roomName}.mp4`; returned 503 if S3 config missing
- `src/app.ts`: Start handler checked for `configuration_missing` error; callback used recordingId correctly (after Phase 2E)

### SeaweedFS Configuration (Read-Only Inspection)
- `docker-compose.yml`: S3 API on port 8333 (`127.0.0.1:8333`), container `olympiad-seaweedfs`, volume `D:/olympiad-storage/seaweedfs/data`
- `.env`: Contains `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `S3_BUCKET=olympiad-content`, region `us-east-1` (read-only, not printed)
- `config/` directory exists but empty

### Contract Verification
- Java/Node recordingId contract (from Phase 2E) preserved
- Internal authentication (`x-internal-token`) preserved
- Callback contract preserved

---

## Backup Location and SHA-256 Verification

**Backup directory:** `D:\olympiad-recording-pilot-backup-20261110-163904\phase-3-seaweedfs-storage\`

**SHA-256 hashes (original files):**
```
1971FECDF2B824C1D6E1802B1FEF61760D9FF680469CB9EDFACCB23B1E1FE586  env.ts
16F19B33062318911DABD57778ACFC381095E4DF41A6C3E5A87667835DFDEFD8  egress.ts
FFD5B6FA5D2E6061A64C81399AEB17034E2E578786AD4B9832D98A72CD39CC9D  app.ts
834444854C184298A12E76637FD5A95B8B873FFDE3F0973EFD3CCCC15D63309B  egress.test.ts
88B4365F2033D1B53845755E8EFDC862D87D21983241C66AE63D85583F629B64  app.test.ts
C7EC595ABD5DC166CB6ECA13D1B9C933082C32347E9B35700CBCA85951EC6871  callback.test.ts
AD3F677928561CC08E2EDF836A8F8AF182A6A50147013EEAC54EB63AB59979A4  env.test.ts
```

Backup copies match originals (verified via `SHA256SUMS.txt` in backup directory).

---

## Files Modified

| File | Change |
|------|--------|
| `src/config/env.ts` | Renamed `S3_*` to `RECORDING_S3_*`; added `RecordingS3Config` interface; added `validateRecordingS3Config()` with full validation (missing vars, empty values, URL syntax, protocol, bucket name format, forcePathStyle boolean); module-level `config.recordingS3ForcePathStyle` uses lenient parser |
| `src/egress.ts` | Renamed `S3OutputConfig` to reference `RecordingS3Config`; added `objectKey` field to `EgressJob` and `StartEgressResult`; added `buildObjectKey(classId, recordingId)` with path traversal protection; uses `validateRecordingS3Config()` instead of `buildS3OutputConfig()`; object key format: `recordings/{classId}/{recordingId}/recording.mp4` |
| `src/app.ts` | Updated error message check from "S3 output configuration is required" to "Recording S3 output configuration is required" |

## Files Created
(None — only existing files modified)

---

## Environment Variables Required (names only)

| Variable | Required | Notes |
|----------|----------|-------|
| `RECORDING_S3_ENDPOINT` | Yes (for recording) | S3-compatible endpoint URL (http/https) |
| `RECORDING_S3_BUCKET` | Yes (for recording) | Recording bucket name (DNS-compatible) |
| `RECORDING_S3_ACCESS_KEY` | Yes (for recording) | S3 access key |
| `RECORDING_S3_SECRET_KEY` | Yes (for recording) | S3 secret key |
| `RECORDING_S3_REGION` | Yes (for recording) | S3 region |
| `RECORDING_S3_FORCE_PATH_STYLE` | No | Defaults to `true`; must be `"true"` or `"false"` |

**Configuration tiers:**
- Required to start Node service: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `INTERNAL_SERVICE_TOKEN`, `JWT_SECRET`
- Required to start an actual recording: `RECORDING_S3_ENDPOINT`, `RECORDING_S3_BUCKET`, `RECORDING_S3_ACCESS_KEY`, `RECORDING_S3_SECRET_KEY`, `RECORDING_S3_REGION`
- Without recording S3 config: start endpoint returns 503 `configuration_missing`

---

## Configuration Validation Behavior

`validateRecordingS3Config()` returns `{ valid: true, config: RecordingS3Config }` or `{ valid: false, error: string }`:

1. Missing any required variable → returns invalid with variable name
2. Empty or whitespace-only values → treated as missing
3. Invalid endpoint URL → returns invalid
4. Endpoint not using http/https → returns invalid
5. Endpoint missing hostname → returns invalid
6. Endpoint missing scheme (`://`) → returns invalid
7. Bucket name not 3-63 chars → returns invalid
8. Bucket name with invalid chars (not lowercase alphanumeric, dots, hyphens) → returns invalid
9. Bucket name with consecutive dots → returns invalid
10. Bucket name starting/ending with hyphen → returns invalid
11. Access key without secret key → returns invalid
12. Secret key without access key → returns invalid
13. `RECORDING_S3_FORCE_PATH_STYLE` not "true"/"false" → returns invalid
14. Never logs secret values
15. No default public AWS endpoint fallback

---

## SDK S3 Output Type and Configuration Mapping

**SDK:** `livekit-server-sdk@2.19.2`

**Types used:**
- `S3Upload` — with `accessKey`, `secret`, `region`, `endpoint`, `bucket`, `forcePathStyle`
- `StorageConfig` — with `provider: { case: 's3', value: s3Upload }`
- `EncodedFileOutput` — with `fileType: EncodedFileType.MP4`, `filepath` (object key), `disableManifest: false`, `output: { case: undefined }`
- `EncodedOutputs` — with `{ file: encodedFileOutput }`

**Mapping:**
| Config field | SDK parameter |
|-------------|--------------|
| `RECORDING_S3_ACCESS_KEY` | `S3Upload.accessKey` |
| `RECORDING_S3_SECRET_KEY` | `S3Upload.secret` |
| `RECORDING_S3_REGION` | `S3Upload.region` |
| `RECORDING_S3_ENDPOINT` | `S3Upload.endpoint` |
| `RECORDING_S3_BUCKET` | `S3Upload.bucket` |
| `RECORDING_S3_FORCE_PATH_STYLE` | `S3Upload.forcePathStyle` |

---

## Private Bucket/Object Access Design

1. Recording bucket must not be public (no public-read ACL)
2. Anonymous access must not be enabled
3. Only Egress writer credentials have upload permissions
4. Only authorized backend services have read permissions
5. Students do not receive S3 access credentials
6. Students do not access recording objects directly through public URLs
7. Java remains responsible for replay authorization (future phase)
8. Object keys contain no secrets or personal information
9. Credentials stored outside source control (env vars only)
10. No unnecessary broad bucket permissions

---

## Object-Key Structure

Format: `recordings/{classId}/{recordingId}/recording.mp4`

- Uses actual persisted `recordingId` from Java
- Uses actual `classId` from Java
- No email addresses or personal information
- No user-provided arbitrary paths
- Path traversal prevented via `isSafeIdentifier()` validation (`^[a-zA-Z0-9][a-zA-Z0-9._-]*$`)
- Unique per recording (different classId or recordingId = different key)
- No access keys or secret values in object key
- Object key not exposed as public URL

---

## Egress Integration Changes

- `EgressService.startRoomCompositeEgress()` now uses `validateRecordingS3Config()` for S3 config
- Object key generated via `buildObjectKey(classId, recordingId)` and stored in `EgressJob.objectKey`
- `StartEgressResult` now includes `objectKey` field
- Error message updated: "Recording S3 output configuration is required..."
- All existing start/stop behavior preserved
- Callback authentication preserved
- Bounded callback retries preserved
- Status poller behavior preserved

---

## Test Results

| Suite | Tests | Passed | Failed | Skipped |
|-------|-------|--------|--------|---------|
| internal recording routes | 12 | 12 | 0 | 0 |
| callback delivery | 6 | 6 | 0 | 0 |
| EgressService | 19 | 19 | 0 | 0 |
| requireLiveKitEnv | 6 | 6 | 0 | 0 |
| validateRecordingS3Config | 14 | 14 | 0 | 0 |
| **Total** | **57** | **57** | **0** | **0** |

New Phase 3 test coverage:
- Config validation: valid config, missing each var, empty values, invalid URL, invalid protocol, invalid bucket name, invalid forcePathStyle, access key without secret key, secret key without access key, default forcePathStyle, explicit forcePathStyle=false
- Object key: correct structure, uses recordingId not classId, unique per recording, rejects invalid identifiers, prevents path traversal
- Egress integration: stores objectKey in job

All existing Node tests continue to pass. No existing test was removed or weakened.

---

## TypeScript and Lint Results

- **TypeScript:** `tsc --noEmit -p tsconfig.json` — PASS (no errors)
- **Lint:** No lint command configured in `package.json` (N/A)
- **SDK version:** `livekit-server-sdk@2.19.2` — confirmed, no upgrade

---

## Security Audit Results

| Check | Result |
|-------|--------|
| No `.env` files modified | PASS |
| No hardcoded S3 credentials | PASS |
| No hardcoded LiveKit credentials | PASS |
| No hardcoded internal service tokens | PASS |
| No public-read ACL settings | PASS |
| No public bucket configuration | PASS |
| No anonymous access configuration | PASS |
| No credentials in logs | PASS |
| No secrets in error responses | PASS |
| No hardcoded object paths | PASS |
| Unvalidated object-key identifiers rejected | PASS |
| No old `S3_*` env var names remain | PASS (all migrated to `RECORDING_S3_*`) |
| No Java files modified | PASS |
| No database migrations changed | PASS |
| No Docker files changed | PASS |
| No LiveKit configuration changed | PASS |
| No SeaweedFS configuration changed | PASS |
| No React code changed | PASS |
| No classroom functionality changed | PASS |
| No service restarted | PASS |

---

## Known Limitations

1. **No real Egress worker tested:** RoomComposite Egress requires a running Egress worker. Implementation validated with mocked SDK only. No claim that real recording works.
2. **No real SeaweedFS connectivity tested:** Configuration is validated syntactically but network connectivity to SeaweedFS is not confirmed.
3. **In-memory job tracking:** Egress jobs tracked in-memory only; state lost on Node restart. Not durable (per constraints — no Redis or new database).
4. **No bucket created:** The recording bucket (`RECORDING_S3_BUCKET`) is not created in this phase. Must be created separately before recordings can be stored.
5. **Recording bucket separate from `olympiad-content`:** The reporting S3 bucket is configurable and not automatically set to `olympiad-content`. A dedicated recording bucket is recommended.

---

## Required Infrastructure Prerequisites for Future Egress Worker

1. SeaweedFS S3 gateway running (port 8333 per docker-compose.yml)
2. Recording bucket created in SeaweedFS (name from `RECORDING_S3_BUCKET`)
3. S3 access credentials configured (`RECORDING_S3_ACCESS_KEY`, `RECORDING_S3_SECRET_KEY`)
4. Bucket access policy restricting upload to Egress worker credentials only
5. Network connectivity from Node service to SeaweedFS S3 endpoint
6. `RECORDING_S3_ENDPOINT`, `RECORDING_S3_BUCKET`, `RECORDING_S3_ACCESS_KEY`, `RECORDING_S3_SECRET_KEY`, `RECORDING_S3_REGION` set in deployment environment

---

## Confirmations

- **No actual Egress worker was installed or started.** Confirmed.
- **No real recording or MP4 upload was performed.** Confirmed.
- **Actual `.env` files were not modified.** Confirmed (SeaweedFS `.env` hash verified unchanged).
- **No credentials were exposed.** Confirmed.
- **No Docker files were changed.** Confirmed.
- **No LiveKit configuration was changed.** Confirmed.
- **No SeaweedFS configuration was changed.** Confirmed.
- **No running services were restarted.** Confirmed.
- **No Java files were modified.** Confirmed.
- **No React/frontend files were modified.** Confirmed.

---

## Next Steps

Await explicit approval before proceeding to Egress worker installation or real recording tests.
