# Phase 4A — Egress Readiness Report

**Project:** olympiad-live-classroom-node
**Date:** 2026-11-10
**Status:** Implementation complete, infrastructure prerequisites missing

## Summary

The Node LiveKit Classroom service has full Egress recording orchestration implemented and validated via unit tests. However, no Egress worker is installed or running, SeaweedFS S3 is bound to `127.0.0.1` only (not reachable from other Docker networks), and required environment variables are unset in `.env`. The code is ready; the deployment environment is not.

## 1. Implementation Status

| Component | File | Status |
|---|---|---|
| EgressClient import/instantiation | `src/egress.ts` | Implemented (uses `livekit-server-sdk@2.19.2`) |
| `startRoomCompositeEgress` | `src/egress.ts` | Implemented |
| `stopEgress` | `src/egress.ts` | Implemented |
| S3 output config (`EncodedOutputs`) | `src/egress.ts` | Implemented |
| Object key generation with path traversal prevention | `src/egress.ts` (`buildObjectKey`) | Implemented |
| In-memory Egress job tracking | `src/egress.ts` | Implemented (not durable — no Redis/DB) |
| Egress status poller (10s interval) | `src/server.ts` | Implemented |
| Callback delivery to Java (3 retries, 10s timeout) | `src/callback.ts` | Implemented |
| `requireInternalToken` middleware | `src/app.ts` | Implemented |
| S3 config validation (`validateRecordingS3Config`) | `src/config/env.ts` | Implemented |
| Unit tests | `src/egress.test.ts`, `app.test.ts`, `callback.test.ts`, `env.test.ts` | 29/29 pass |
| TypeScript typecheck | `tsc --noEmit` | PASS |

## 2. SDK Verification

- `livekit-server-sdk@2.19.2` is installed and exports `EgressClient` with `startRoomCompositeEgress`, `stopEgress`, `listEgress`, `startEgress`, and related methods.
- No additional npm package is required.
- `RoomServiceClient` already instantiated in `server.ts` for participant management.

## 3. Infrastructure Prerequisites (NOT MET)

### 3.1 Egress Worker

| Item | Status |
|---|---|
| Egress worker binary installed | NOT INSTALLED |
| Egress worker process running | NOT RUNNING |
| Egress worker connected to LiveKit | N/A |
| Egress worker S3 write credentials | NOT CONFIGURED |

A RoomComposite Egress job cannot start without a LiveKit Egress worker registered and running. The SDK calls the LiveKit server's Twirp RPC, which forwards to an available Egress worker. No worker exists.

### 3.2 SeaweedFS S3 Storage

| Item | Value | Status |
|---|---|---|
| S3 API endpoint | `http://127.0.0.1:8333` | Bound to loopback only |
| Container | `olympiad-seaweedfs` | Running |
| Docker network | `seaweedfs_default` (172.19.0.x) | ISOLATED from LiveKit network |
| S3 port published | `127.0.0.1:8333` | NOT reachable from other containers |
| Bucket `olympiad-content` | Exists on disk | Contains existing objects |
| S3 access/secret keys | In SeaweedFS `.env` | NOT injected into Node `.env` |

SeaweedFS is on `seaweedfs_default` network. LiveKit is on `livekit-server_default` network. Node is not in a Docker container (runs on host). SeaweedFS S3 port `8333` is published to `127.0.0.1` only, so it is not reachable from the LiveKit container or from Node if Node were containerized. Cross-network communication between LiveKit and SeaweedFS would require network adjustment (outside current constraints — no Docker changes).

### 3.3 LiveKit Server

| Item | Value | Status |
|---|---|---|
| Container | `olympiad-livekit` | Running |
| Image | `livekit/livekit-server:latest` | Running |
| API port | `0.0.0.0:7880` | Published |
| RTC port | `0.0.0.0:7881` | Published |
| UDP ports | `0.0.0.0:50000-50100` | Published |
| Network | `livekit-server_default` (172.20.0.x) | ISOLATED from SeaweedFS network |
| Egress config in `livekit.yaml` | NOT FOUND | No Egress section configured |

LiveKit has no Egress configuration in `livekit.yaml`. The `node_record` or `egress` section is absent. The SDK `EgressClient` will call LiveKit's Twirp RPC, but without Egress worker registration, calls will fail.

### 3.4 Environment Variables (Node `.env`)

`D:\ws\olympiad-live-classroom-node\.env` contains:

```
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
```

All three are **empty**. Missing:
- `INTERNAL_SERVICE_TOKEN` — required by `getRequiredEnv('INTERNAL_SERVICE_TOKEN')` in `env.ts:220`
- `JWT_SECRET` — required by `getRequiredEnv('JWT_SECRET')` in `env.ts:214`
- `RECORDING_S3_ENDPOINT`, `RECORDING_S3_BUCKET`, `RECORDING_S3_ACCESS_KEY`, `RECORDING_S3_SECRET_KEY`, `RECORDING_S3_REGION` — required for S3 output

With these unset, the Node service will fail to start (`getRequiredEnv` throws). Even if it starts, S3 output will be missing and `startRoomCompositeEgress` throws "Missing required recording S3 configuration".

## 4. Security Posture

| Check | Result |
|---|---|
| Constant-time token comparison in Java callback | `MessageDigest.isEqual` in `RecordingCallbackController.java:77` |
| No insecure token default in production `application.yaml` | `${NODE_CLASSROOM_INTERNAL_TOKEN}` (no fallback) at line 47 |
| Node `INTERNAL_SERVICE_TOKEN` has no fallback | `getRequiredEnv()` throws if missing |
| No hardcoded secrets in source | CONFIRMED |
| No `console.log` of tokens/secrets | CONFIRMED |

## 5. Known Limitations

1. **No real Egress worker tested.** RoomComposite Egress requires a running Egress worker. Implementation validated with mocked SDK only. No claim that real recording works.
2. **In-memory job tracking only.** Egress jobs tracked in-memory; state lost on Node restart. Not durable (per constraints — no Redis or new database).
3. **SeaweedFS bound to `127.0.0.1`.** Not reachable from LiveKit container (different Docker network).
4. **LiveKit and SeaweedFS on different Docker networks.** Cross-network Egress output upload would require network adjustment.
5. **`.env` has empty LiveKit credentials.** Service will not start without setting `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `INTERNAL_SERVICE_TOKEN`, `JWT_SECRET`.
6. **No Egress section in `livekit.yaml`.** LiveKit server not configured for Egress.

## 6. Required Steps Before Real Recording

1. Set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `INTERNAL_SERVICE_TOKEN`, `JWT_SECRET` in Node `.env` (do not modify `.env` per constraints — this is a deployment action).
2. Install and start a LiveKit Egress worker, configured with the same API key/secret and S3 write credentials.
3. Add Egress configuration to `livekit.yaml` (or ensure LiveKit server has Egress enabled).
4. Make SeaweedFS S3 reachable from the Egress worker (currently bound to `127.0.0.1` only, on a different Docker network).
5. Set `RECORDING_S3_ENDPOINT`, `RECORDING_S3_BUCKET`, `RECORDING_S3_ACCESS_KEY`, `RECORDING_S3_SECRET_KEY`, `RECORDING_S3_REGION` in Node environment.

## 7. Conclusion

**Code readiness: READY.** All Egress orchestration, S3 output, callback delivery, validation, and tests are implemented and passing.

**Infrastructure readiness: NOT READY.** No Egress worker, SeaweedFS not reachable cross-network, LiveKit not configured for Egress, `.env` credentials empty.

Do not attempt real recording tests until prerequisites 1–5 above are satisfied.