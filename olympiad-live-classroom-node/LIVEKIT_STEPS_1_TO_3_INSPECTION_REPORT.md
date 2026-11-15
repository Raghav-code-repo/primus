# LiveKit Recording Pilot — Steps 1–3 Read-Only Technical Inspection Report

**Project:** Olympiad Live Classroom
**Report Date:** 2026-11-10
**Mode:** Strictly read-only. No source files, dependencies, configurations, or running services were modified.

---

## 1. Executive Summary

The inspection confirms that `livekit-server-sdk@2.19.2` is installed in the Node Classroom project and exports a fully functional `EgressClient` class with methods for starting and stopping room composite egress. The Java Live Class Service uses `io.livekit.server` SDK (via `RoomServiceClient` and `AccessToken`) to manage rooms and generate participant tokens. Both services share the same LiveKit credential environment variables (`LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL`/`LIVEKIT_WS_URL`) but with different fallback defaults. Neither service has an Egress client instantiated or any recording implementation. The Node SDK is ready for Egress implementation; the Java service credential consumers are fully identified; credential rotation can proceed with coordinated updates; Egress implementation can begin once the Node Egress client is wired and the shared credential pair is confirmed.

---

## 2. STEP 1 — SDK Inspection

### 2.1 Installed SDK Version

**CONFIRMED**

| Property | Value | Evidence |
|---|---|---|
| Package name | `livekit-server-sdk` | `package.json:18`, `package-lock.json:16` |
| Installed version | `2.19.2` | `npm ls livekit-server-sdk --depth=0` output |
| Semver range | `^2.19.2` | `package.json:18` |
| Resolved tarball | `livekit-server-sdk-2.19.2.tgz` | `package-lock.json:1298` |

### 2.2 Available Egress Exports

**CONFIRMED**

The SDK exports the following Egress-related symbols (sorted alphabetically):

| Symbol | Type | Evidence |
|---|---|---|
| `AutoParticipantEgress` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `AutoTrackEgress` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `EgressClient` | Class | `node -e require('livekit-server-sdk')` output |
| `EgressInfo` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `EgressStatus` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `ParticipantEgressRequest` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `RoomCompositeEgressRequest` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `RoomEgress` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `StartEgressRequest` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `TrackCompositeEgressRequest` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `TrackEgressRequest` | Class/interface | `node -e require('livekit-server-sdk')` output |
| `WebEgressRequest` | Class/interface | `node -e require('livekit-server-sdk')` output |

`EgressClient` is exported as both a default and named export (confirmed in `EgressClient.d.ts:186` and `EgressClient.js:391-393`).

### 2.3 EgressClient TypeScript Declarations

**CONFIRMED**

Source: `node_modules\livekit-server-sdk\dist\EgressClient.d.ts`

#### Constructor

```
constructor(host: string, apiKey?: string, secret?: string, options?: ClientOptions);
```

- `host`: hostname including protocol, e.g. `'https://<project>.livekit.cloud'` (line 102)
- `apiKey`: API Key, can be set in env var `LIVEKIT_API_KEY` (line 103)
- `secret`: API Secret, can be set in env var `LIVEKIT_API_SECRET` (line 104)
- `options`: client options (line 105)

#### Public Methods

| Method | Signature | Returns | Deprecated? | Evidence |
|---|---|---|---|---|
| `startRoomCompositeEgress` | `(roomName: string, output: EncodedOutputs \| EncodedFileOutput \| StreamOutput \| SegmentedFileOutput, opts?: RoomCompositeOptions): Promise<EgressInfo>` | `Promise<EgressInfo>` | No | Line 113 |
| `startRoomCompositeEgress` (legacy overload) | `(roomName, output, layout?: string, options?, audioOnly?, videoOnly?, customBaseUrl?, audioMixing?): Promise<EgressInfo>` | `Promise<EgressInfo>` | Yes — "use RoomCompositeOptions instead" | Line 117 |
| `startWebEgress` | `(url: string, output: ..., opts?: WebOptions): Promise<EgressInfo>` | `Promise<EgressInfo>` | No | Line 123 |
| `startParticipantEgress` | `(roomName: string, identity: string, output: EncodedOutputs, opts?: ParticipantEgressOptions): Promise<EgressInfo>` | `Promise<EgressInfo>` | No | Line 131 |
| `startTrackCompositeEgress` | `(roomName: string, output: ..., opts?: TrackCompositeOptions): Promise<EgressInfo>` | `Promise<EgressInfo>` | No | Line 137 |
| `startTrackCompositeEgress` (legacy overload) | `(roomName, output, audioTrackId?, videoTrackId?, options?): Promise<EgressInfo>` | `Promise<EgressInfo>` | Yes | Line 141 |
| `startTrackEgress` | `(roomName: string, output: DirectFileOutput \| string, trackId: string, webhooks?: WebhookConfig[]): Promise<EgressInfo>` | `Promise<EgressInfo>` | No | Line 152 |
| `startEgress` | `(request: StartEgressRequest): Promise<EgressInfo>` | `Promise<EgressInfo>` | No — "unified v2 request" | Line 158 |
| `updateLayout` | `(egressId: string, layout: string): Promise<EgressInfo>` | `Promise<EgressInfo>` | No | Line 163 |
| `updateStream` | `(egressId: string, addOutputUrls?: string[], removeOutputUrls?: string[]): Promise<EgressInfo>` | `Promise<EgressInfo>` | No | Line 169 |
| `listEgress` | `(options?: ListEgressOptions): Promise<Array<EgressInfo>>` | `Promise<Array<EgressInfo>>` | No | Line 174 |
| `listEgress` (legacy overload) | `(roomName?: string): Promise<Array<EgressInfo>>` | `Promise<Array<EgressInfo>>` | Yes | Line 179 |
| `stopEgress` | `(egressId: string): Promise<EgressInfo>` | `Promise<EgressInfo>` | No | Line 183 |

### 2.4 Implementation Cross-Check

**CONFIRMED**

Source: `node_modules\livekit-server-sdk\dist\EgressClient.js`

All declared public methods are implemented (lines 33–389). Key implementation details:

- Constructor (lines 26–32): calls `super({ apiKey, secret, token })` from `ServiceBase`, creates `TwirpRpc` with the host and `livekitPackage`
- `startRoomCompositeEgress` (lines 33–85): builds `RoomCompositeEgressRequest`, calls Twirp RPC `StartRoomCompositeEgress` with auth header `{ roomRecord: true }`
- `startEgress` (lines 322–330): unified v2 API, calls Twirp RPC `StartEgress` with `request.toJson()` and auth header `{ roomRecord: true }`
- `stopEgress` (lines 381–389): calls Twirp RPC `StopEgress` with `StopEgressRequest({ egressId })`
- `listEgress` (lines 363–377): accepts `ListEgressOptions` or legacy `roomName` string, calls Twirp RPC `ListEgress`

All start methods require the `roomRecord` permission grant in the auth header.

### 2.5 SDK Findings Summary

| Question | Answer | Status |
|---|---|---|
| Is `EgressClient` exported? | Yes | CONFIRMED |
| Does SDK support Room Composite Egress? | Yes (`startRoomCompositeEgress`) | CONFIRMED |
| Does SDK support stopping an Egress job by Egress ID? | Yes (`stopEgress(egressId)`) | CONFIRMED |
| Does SDK support unified StartEgress API? | Yes (`startEgress(StartEgressRequest)`) | CONFIRMED |
| Is a separate Egress SDK package necessary? | No | CONFIRMED |
| Can `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` be passed via env? | Yes, documented in constructor JSDoc | CONFIRMED |

---

## 3. STEP 2 — Node Classroom LiveKit Configuration

### 3.1 Server.ts LiveKit Configuration

**CONFIRMED**

Source: `src\server.ts`

- **LiveKit import:** `import { RoomServiceClient } from 'livekit-server-sdk';` (line 4)
- **EgressClient import:** NOT present (NOT FOUND)
- **RoomServiceClient instantiation:** Lines 82–86:

```typescript
const roomService = new RoomServiceClient(
  process.env.LIVEKIT_URL ?? 'http://localhost:7880',
  process.env.LIVEKIT_API_KEY ?? 'devkey',
  process.env.LIVEKIT_API_SECRET ?? 'secretkeysecretkeysecretkey12'
);
```

- **API key source:** `process.env.LIVEKIT_API_KEY` with fallback `'devkey'` (line 84)
- **API secret source:** `process.env.LIVEKIT_API_SECRET` with fallback `'secretkeysecretkeysecretkey12'` (line 85)
- **WebSocket URL source:** `process.env.LIVEKIT_URL` with fallback `'http://localhost:7880'` (line 83) — note: the env var is `LIVEKIT_URL` but the value defaults to `http://localhost:7880` (not `ws://`)
- **Configuration source:** `process.env` only; no config module is used for LiveKit in `server.ts`
- **Egress implementation:** NOT present (NOT FOUND) — no `EgressClient` instantiation, no `startRoomCompositeEgress`, no `stopEgress` calls anywhere in `server.ts`
- **RoomServiceClient usage:** Used in socket handlers for `moderation:mute_participant` (line 1050: `roomService.updateParticipant`) and `moderation:remove_participant` (line 1101: `roomService.removeParticipant`)

### 3.2 Configuration Reference Search

**CONFIRMED**

Search scope: `D:\ws\olympiad-live-classroom-node\src` (excluding `node_modules`, `dist`, `build`, `.git`)

| Search Term | File | Line(s) | Context |
|---|---|---|---|
| `LIVEKIT_API_KEY` | `src\server.ts` | 84 | `process.env.LIVEKIT_API_KEY ?? 'devkey'` |
| `LIVEKIT_API_SECRET` | `src\server.ts` | 85 | `process.env.LIVEKIT_API_SECRET ?? 'secretkeysecretkeysecretkey12'` |
| `LIVEKIT_URL` | `src\server.ts` | 83 | `process.env.LIVEKIT_URL ?? 'http://localhost:7880'` |
| `LIVEKIT_WS_URL` | — | — | NOT FOUND in Node source |
| `EgressClient` | — | — | NOT FOUND in Node source |
| `startRoomCompositeEgress` | — | — | NOT FOUND in Node source |
| `stopEgress` | — | — | NOT FOUND in Node source |
| `startEgress` | — | — | NOT FOUND in Node source |
| `listEgress` | — | — | NOT FOUND in Node source |

### 3.3 Node Findings Summary

| Question | Answer | Status |
|---|---|---|
| LiveKit configuration source | `process.env` only, in `server.ts` lines 82–86 | CONFIRMED |
| Environment variable names used | `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | CONFIRMED |
| `LIVEKIT_WS_URL` supported in Node? | No — not referenced | NOT FOUND |
| Credentials mandatory or optional | Optional — hardcoded fallbacks provided | CONFIRMED |
| LiveKit SDK instantiated? | Yes — `RoomServiceClient` at line 82 | CONFIRMED |
| `EgressClient` instantiated? | No | NOT FOUND |
| Recording implementation exists? | No | NOT IMPLEMENTED |
| Can Node use installed SDK without new dependency? | Yes — `livekit-server-sdk@2.19.2` already includes `EgressClient` | CONFIRMED |
| Missing components | `EgressClient` instantiation, egress start/stop orchestration, S3 output config | NEEDS VERIFICATION |

---

## 4. STEP 3 — Java Live Class Service LiveKit Configuration

### 3.1 Application Configuration

**CONFIRMED**

Source: `src\main\resources\application.yaml`

LiveKit section (lines 38–44):

```yaml
livekit:
  url: ${LIVEKIT_URL:ws://localhost:7880}
  ws-url: ${LIVEKIT_WS_URL:ws://localhost:7880}
  api-key: ${LIVEKIT_API_KEY:devkey}
  api-secret: ${LIVEKIT_API_SECRET:secretkeysecretkeysecretkey12}
  token-ttl-millis: 1800000
```

Note: Line 41 shows a commented-out `#api-key:` followed by an active `api-key:` on line 42. Both reference the same env var and default.

Property names: `livekit.url`, `livekit.ws-url`, `livekit.api-key`, `livekit.api-secret`, `livekit.token-ttl-millis`

### 3.2 LiveKitProperties.java

**CONFIRMED**

Source: `src\main\java\com\olympiad\liveclass\integration\config\LiveKitProperties.java`

| Property | Java Field | Default Value | Validation Annotations | Evidence |
|---|---|---|---|---|
| `livekit.url` | `url` | None | None | Line 8 |
| `livekit.api-key` | `apiKey` | None | None | Line 9 |
| `livekit.api-secret` | `apiSecret` | None | None | Line 10 |
| `livekit.ws-url` | `wsUrl` | None | None | Line 11 |
| `livekit.token-ttl-millis` | `tokenTtlMillis` | `1800000` | None | Line 12 |

- Configuration prefix: `livekit` (line 6, `@ConfigurationProperties(prefix = "livekit")`)
- Credentials mandatory: No — no `@NotNull`, `@NotBlank`, or `@Required` annotations; fields default to `null`
- Environment variable overrides: Supported through Spring's property resolution (`${LIVEKIT_API_KEY:devkey}` in `application.yaml`)

### 3.3 LiveKitConfiguration.java

**CONFIRMED**

Source: `src\main\java\com\olympiad\liveclass\integration\config\LiveKitConfiguration.java`

- `@Configuration` class (line 9)
- `@EnableConfigurationProperties(LiveKitProperties.class)` (line 10)
- Bean method `roomServiceClient` (lines 14–22):

```java
@Bean
public RoomServiceClient roomServiceClient(LiveKitProperties properties) {
    return RoomServiceClient.createClient(
            properties.getUrl(),
            properties.getApiKey(),
            properties.getApiSecret()
    );
}
```

- SDK: `io.livekit.server.RoomServiceClient` (import line 3)
- Credential injection: Via `LiveKitProperties` bean, populated from `application.yaml`
- LiveKit client initialization: In `@Configuration` class, as a Spring bean
- Dependency on application properties: Yes — all three values come from `LiveKitProperties`

### 3.4 LiveKit Consumers

**CONFIRMED**

#### LiveKitIntegrationService.java

Source: `src\main\java\com\olympiad\liveclass\integration\service\LiveKitIntegrationService.java`

- Injects `RoomServiceClient` and `LiveKitProperties` (lines 23–32)
- `createRoom(roomName, maxParticipants)` (lines 37–60): calls `roomServiceClient.createRoom(roomName, 300, maxParticipants)` — creates a LiveKit room with 300s idle timeout
- `generateParticipantToken(roomName, participantIdentity, participantName, canPublish)` (lines 68–105): creates `AccessToken(apiKey, apiSecret)`, sets identity/name/TTL, adds grants (`RoomJoin`, `RoomName`, `CanPublish`, `CanSubscribe`, `CanPublishData`), returns JWT via `accessToken.toJwt()`
- `deleteRoom(roomName)` (lines 110–133): calls `roomServiceClient.deleteRoom(roomName)`

Operations performed: room creation, participant token generation (JWT), room deletion.

#### LiveKitService.java

Source: `src\main\java\com\olympiad\liveclass\service\LiveKitService.java`

- Injects credentials via `@Value("${livekit.api-key}")`, `@Value("${livekit.api-secret}")`, `@Value("${livekit.url:ws://localhost:7880}")` (lines 53–57)
- `generateToken(classId, principal, authorization)` (lines 70–257): authorizes user (admin/teacher/student), checks class status and join window, resolves display name from Identity Service, creates `AccessToken(apiKey, apiSecret)`, adds role-based grants, returns `LiveKitTokenResponse` with token, URL, room name, identity, role, expiry, display name
- Uses `RestClient` to call Identity Service `GET /api/auth/me` for display name resolution (lines 271–275)

Operations performed: participant access token generation (JWT), role-based authorization, Identity Service profile lookup.

### 3.5 Test Configuration

**CONFIRMED**

Source: `src\test\resources\application-test.yaml`

LiveKit section (lines 38–43) mirrors `application.yaml`:

```yaml
livekit:
  url: ${LIVEKIT_URL:ws://localhost:7880}
  ws-url: ${LIVEKIT_WS_URL:ws://localhost:7880}
  api-key: ${LIVEKIT_API_KEY:devkey}
  api-secret: ${LIVEKIT_API_SECRET:secretkeysecretkeysecretkey12}
  token-ttl-millis: 1800000
```

Test files:
- `src\test\java\com\olympiad\liveclass\service\LiveKitServiceTokenGenerationTest.java` — 292 lines, tests token generation with hardcoded test credentials `"test-api-key"` / `"test-api-secret-key-for-testing-123456"` / `"ws://localhost:7880"` (line 55–56)
- `src\test\java\com\olympiad\liveclass\service\LiveKitGrantVerificationTest.java` — verifies LiveKit video-grant contents emitted by `LiveKitService`

Tests use test-only credentials (not production values). Test credential defaults in YAML files match the main application defaults (`devkey` / `secretkeysecretkeysecretkey12`).

### 3.6 Java Findings Summary

| Question | Answer | Status |
|---|---|---|
| Configuration prefix | `livekit` | CONFIRMED |
| Property names | `livekit.url`, `livekit.ws-url`, `livekit.api-key`, `livekit.api-secret`, `livekit.token-ttl-millis` | CONFIRMED |
| Credential source | `application.yaml` with `${LIVEKIT_*:default}` env var overrides | CONFIRMED |
| Environment variable overrides possible? | Yes, via Spring property resolution | CONFIRMED |
| LiveKit client initialization location | `LiveKitConfiguration.roomServiceClient()` bean (lines 14–22) | CONFIRMED |
| Java LiveKit operations | Room creation, participant token JWT generation, room deletion | CONFIRMED |
| Java requires same API key/secret as Node Egress? | Yes — both use `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` | CONFIRMED |
| Configuration defaults could expose dev credentials? | Yes — `application.yaml` and `application-test.yaml` both contain default values `devkey` / `secretkeysecretkeysecretkey12` | CONFIRMED |
| Hardcoded credentials in source? | Test files use `"test-api-key"` / `"test-api-secret-key-for-testing-123456"` | CONFIRMED (tests only) |

---

## 5. Credential Consumer Matrix

| Component | Project Path | Credential Source | API Key Usage | API Secret Usage | WebSocket URL Usage | Evidence |
|---|---|---|---|---|---|---|
| Java Live Class Service | `D:\ws\live-class-service` | `application.yaml` + env vars (`LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL`, `LIVEKIT_WS_URL`) | `LiveKitProperties.apiKey`, `LiveKitService.apiKey` (`@Value("${livekit.api-key}")`) | `LiveKitProperties.apiSecret`, `LiveKitService.apiSecret` (`@Value("${livekit.api-secret}")`) | `LiveKitProperties.url`/`wsUrl`, `LiveKitService.livekitUrl` (`@Value("${livekit.url}")`) | `application.yaml:38-44`, `LiveKitProperties.java:8-12`, `LiveKitConfiguration.java:14-22`, `LiveKitIntegrationService.java:78-79`, `LiveKitService.java:53-57,217` |
| Node Classroom Service | `D:\ws\olympiad-live-classroom-node` | `process.env` only (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`) | `roomService` constructor arg 2 (line 84) | `roomService` constructor arg 3 (line 85) | `roomService` constructor arg 1 via `LIVEKIT_URL` (line 83) | `server.ts:82-86` |
| React Identity UI | `D:\ws\olympiad-identity-ui` | None found — consumes token from Java API | Not found | Not found | Not found | `liveClassApi.ts:88-94` calls `/api/live-classes/{id}/token` |
| LiveKit Server | `D:\livekit-server` | `livekit.yaml` | Configured in `keys:` section (redacted) | Configured in `keys:` section (redacted) | `port: 7880`, `rtc.tcp_port: 7881` | `livekit.yaml:2-10` |
| Egress | Not yet installed/configured | Not yet configured | Would need `LIVEKIT_API_KEY` | Would need `LIVEKIT_API_SECRET` | Would need `LIVEKIT_URL`/`LIVEKIT_WS_URL` | NOT CONFIGURED |

---

## 6. Credential Rotation Readiness

### 6.1 Confirmed Applications Consuming LiveKit Credentials

**CONFIRMED**

1. **Java Live Class Service** — `LiveKitConfiguration.roomServiceClient()` bean and `LiveKitService.generateToken()` both consume `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`
2. **Node Classroom Service** — `server.ts` line 82–86 `RoomServiceClient` constructor consumes `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`

### 6.2 Configuration Files That Need Update

| File | Current Default | Needs Update for Rotation? |
|---|---|---|
| `D:\ws\live-class-service\src\main\resources\application.yaml` | `devkey` / `secretkeysecretkeysecretkey12` | Yes |
| `D:\ws\live-class-service\src\test\resources\application-test.yaml` | `devkey` / `secretkeysecretkeysecretkey12` | Yes |
| `D:\ws\olympiad-live-classroom-node\src\server.ts` | `'devkey'` / `'secretkeysecretkeysecretkey12'` | Yes |
| `D:\livekit-server\livekit.yaml` | Redacted (server-side keys) | Yes (server must match) |

### 6.3 Environment Variable Names Already Supported

**CONFIRMED**

| Variable | Used by Java? | Used by Node? | Evidence |
|---|---|---|---|
| `LIVEKIT_API_KEY` | Yes | Yes | `application.yaml:42`, `server.ts:84` |
| `LIVEKIT_API_SECRET` | Yes | Yes | `application.yaml:43`, `server.ts:85` |
| `LIVEKIT_URL` | Yes | Yes | `application.yaml:39`, `server.ts:83` |
| `LIVEKIT_WS_URL` | Yes | No | `application.yaml:40`, NOT in Node source |

### 6.4 Hardcoded Credential Values

**CONFIRMED**

| File | Location | Value | Context |
|---|---|---|---|
| `application.yaml` | Line 42 | `devkey` | Default fallback |
| `application.yaml` | Line 43 | `secretkeysecretkeysecretkey12` | Default fallback |
| `application-test.yaml` | Line 41 | `devkey` | Default fallback |
| `application-test.yaml` | Line 42 | `secretkeysecretkeysecretkey12` | Default fallback |
| `server.ts` | Line 84 | `'devkey'` | Default fallback |
| `server.ts` | Line 85 | `'secretkeysecretkeysecretkey12'` | Default fallback |
| `LiveKitServiceTokenGenerationTest.java` | Line 55 | `"test-api-key"` | Test-only hardcoded |
| `LiveKitServiceTokenGenerationTest.java` | Line 56 | `"test-api-secret-key-for-testing-123456"` | Test-only hardcoded |

### 6.5 Test Configurations That Could Be Affected

**CONFIRMED**

- `src\test\resources\application-test.yaml` contains the same default credentials as `application.yaml`
- `LiveKitServiceTokenGenerationTest.java` uses hardcoded test credentials (not from env)
- `LiveKitGrantVerificationTest.java` constructs `LiveKitService` with test credentials (line 53–59)

### 6.6 What Must Be Verified Before Rotating Credentials

| Item | Status | Reason |
|---|---|---|
| LiveKit Server keys match new credentials | NEEDS VERIFICATION | `livekit.yaml` keys must be updated simultaneously |
| Java service picks up new env vars | NEEDS VERIFICATION | Spring property reload/restart required |
| Node service picks up new env vars | NEEDS VERIFICATION | `process.env` read at module load; restart required |
| Egress client (when implemented) uses same credentials | NEEDS VERIFICATION | Not yet implemented |
| React Identity UI does not hold credentials directly | CONFIRMED | UI consumes token from Java API only |

### 6.7 Safest Order for Updating Consumers

1. Update LiveKit Server `livekit.yaml` keys first (server must accept new credentials)
2. Update `application.yaml` and `application-test.yaml` defaults (Java)
3. Update `server.ts` fallbacks (Node)
4. Set `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` env vars in all runtime environments
5. Restart Java service, then Node service
6. Verify token generation and room operations succeed
7. Update test files if they reference old defaults

---

## 7. Recording Pilot Readiness

### 7.1 Is the Node SDK Egress API Available?

**CONFIRMED** — `livekit-server-sdk@2.19.2` is installed and exports `EgressClient` with `startRoomCompositeEgress`, `startEgress`, `stopEgress`, `listEgress`, and related methods. No additional npm package is required.

### 7.2 Is an Egress Client Already Implemented?

**NOT FOUND** — No `EgressClient` instantiation, no `startRoomCompositeEgress` call, no `stopEgress` call, and no recording orchestration exists in the Node source. `server.ts` only instantiates `RoomServiceClient` for participant muting/removal.

### 7.3 Implementation Still Required

| Component | Status | Description |
|---|---|---|
| Node `EgressClient` instantiation | NOT IMPLEMENTED | Need to create `EgressClient` with host, API key, API secret |
| Node `/internal/recordings/start` endpoint | NOT IMPLEMENTED | Currently returns 503 (from prior phase work) |
| Node `/internal/recordings/stop` endpoint | NOT IMPLEMENTED | Currently returns 503 (from prior phase work) |
| SeaweedFS S3 output configuration | NOT IMPLEMENTED | Egress output destination not configured |
| Java-to-Node Egress orchestration | PARTIALLY EXISTING | Recording service lifecycle exists (STARTING/STOPPING), but Egress start/stop calls to Node are not wired |
| Egress callback handling | NOT IMPLEMENTED | Node callback to Java for ACTIVE/COMPLETED status not implemented |

### 7.4 Configuration Missing

| Configuration | Status | Required For |
|---|---|---|
| `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` in Node runtime | PARTIAL (fallback exists) | `EgressClient` constructor |
| SeaweedFS S3 endpoint (`seaweedfs:8333`) | MISSING | Egress output configuration |
| S3 bucket name (`olympiad-content`) | MISSING | Egress output configuration |
| S3 access/secret keys | MISSING (in SeaweedFS `.env`) | Egress output configuration |
| Egress `ws_url` pointing to LiveKit | MISSING | `EgressClient` constructor host parameter |

### 7.5 Java-to-Node Orchestration Integration

**PARTIALLY EXISTING**

- Java `LiveClassRecordingService.startRecording()` calls `nodeClassroomClient.startRecording(classId, roomName)` — currently returns 503 (Egress not implemented in Node)
- Java `LiveClassRecordingService.stopRecording()` calls `nodeClassroomClient.stopRecording(recordingId, egressId)` — currently returns 503
- Java `RecordingCallbackController.callback()` accepts Node callback — callback validation exists (classId matching, transition allowlisting, idempotency)
- Node `/internal/recordings/start` and `/stop` endpoints are not implemented (return 503)

### 7.6 What Needs Verification Before Connecting Egress to SeaweedFS

| Item | Status |
|---|---|
| SeaweedFS S3 endpoint reachable from Egress container via Docker DNS (`seaweedfs:8333`) | NEEDS VERIFICATION |
| `olympiad-content` bucket exists and is writable | CONFIRMED (bucket exists from Phase 3.1) |
| S3 credentials (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`) available to Egress | NEEDS VERIFICATION |
| Egress image compatibility with LiveKit Server v1.13.11 | UNVERIFIED (see Phase 3.3 report) |
| Redis availability for Egress coordination | NOT FOUND (Redis not installed) |
| Shared Docker network for LiveKit ↔ Egress ↔ SeaweedFS | NOT CREATED (networks are isolated) |

---

## 8. Risks and Recommendations

### 8.1 Risks

| Risk | Severity | Status | Evidence |
|---|---|---|---|
| Hardcoded dev credential defaults in source files | Medium | CONFIRMED | `server.ts:84-85`, `application.yaml:42-43` |
| Node `LIVEKIT_URL` defaults to `http://` not `ws://` | Low | CONFIRMED | `server.ts:83` |
| No `LIVEKIT_WS_URL` support in Node | Low | NOT FOUND | Not referenced in Node source |
| Test files contain hardcoded credentials | Low | CONFIRMED | `LiveKitServiceTokenGenerationTest.java:55-56` |
| No Egress client instantiated in Node | High | NOT FOUND | `server.ts` lacks `EgressClient` |
| No S3 output configuration for Egress | High | MISSING | No Egress config file exists |
| Redis not installed (required for Egress coordination) | High | NOT FOUND | Phase 3.1 confirmed absent |
| Isolated Docker networks prevent cross-service communication | High | CONFIRMED | Phase 3.1: three separate bridge networks |
| Egress/LiveKit version compatibility unproven | High | UNVERIFIED | Phase 3.3 conclusion |

### 8.2 Recommendations

1. **Replace hardcoded defaults** in `server.ts` and `application.yaml` with required env vars (no fallback) before production
2. **Add `LIVEKIT_WS_URL` support** to Node `server.ts` for consistency with Java configuration
3. **Instantiate `EgressClient`** in Node using `livekit-server-sdk@2.19.2` (no new dependency needed)
4. **Implement `/internal/recordings/start` and `/stop`** endpoints in Node to delegate to `EgressClient`
5. **Configure SeaweedFS S3 output** in Egress configuration (endpoint `seaweedfs:8333`, bucket `olympiad-content`)
6. **Install Redis** on a shared Docker network for LiveKit-Egress coordination
7. **Create `olympiad-recording` shared network** to connect LiveKit, Redis, Egress, and SeaweedFS containers
8. **Verify Egress compatibility** with LiveKit Server v1.13.11 in a staging environment before production

---

## 9. Evidence

### 9.1 Exact File Paths

| File | Role |
|---|---|
| `D:\ws\olympiad-live-classroom-node\package.json` | SDK dependency declaration |
| `D:\ws\olympiad-live-classroom-node\package-lock.json` | Locked SDK version |
| `D:\ws\olympiad-live-classroom-node\src\server.ts` | Node server, `RoomServiceClient` instantiation |
| `D:\ws\olympiad-live-classroom-node\node_modules\livekit-server-sdk\dist\EgressClient.d.ts` | EgressClient type declarations |
| `D:\ws\olympiad-live-classroom-node\node_modules\livekit-server-sdk\dist\EgressClient.js` | EgressClient implementation |
| `D:\ws\live-class-service\src\main\resources\application.yaml` | Java LiveKit properties |
| `D:\ws\live-class-service\src\test\resources\application-test.yaml` | Java test LiveKit properties |
| `D:\ws\live-class-service\src\main\java\com\olympiad\liveclass\integration\config\LiveKitProperties.java` | Java `@ConfigurationProperties` |
| `D:\ws\live-class-service\src\main\java\com\olympiad\liveclass\integration\config\LiveKitConfiguration.java` | Java `RoomServiceClient` bean |
| `D:\ws\live-class-service\src\main\java\com\olympiad\liveclass\integration\service\LiveKitIntegrationService.java` | Java room/token service |
| `D:\ws\live-class-service\src\main\java\com\olympiad\liveclass\service\LiveKitService.java` | Java token generation service |
| `D:\ws\live-class-service\src\main\java\com\olympiad\liveclass\integration\dto\LiveKitTokenResponse.java` | Java token response DTO |
| `D:\ws\live-class-service\src\test\java\com\olympiad\liveclass\service\LiveKitServiceTokenGenerationTest.java` | Java token generation tests |
| `D:\ws\live-class-service\src\test\java\com\olympiad\liveclass\service\LiveKitGrantVerificationTest.java` | Java grant verification tests |
| `D:\ws\olympiad-identity-ui\src\api\liveClassApi.ts` | React LiveKit token API consumer |

### 9.2 Exact Method Signatures

**EgressClient constructor:**
```
constructor(host: string, apiKey?: string, secret?: string, options?: ClientOptions)
```

**EgressClient.startRoomCompositeEgress:**
```
startRoomCompositeEgress(roomName: string, output: EncodedOutputs | EncodedFileOutput | StreamOutput | SegmentedFileOutput, opts?: RoomCompositeOptions): Promise<EgressInfo>
```

**EgressClient.startEgress (unified v2):**
```
startEgress(request: StartEgressRequest): Promise<EgressInfo>
```

**EgressClient.stopEgress:**
```
stopEgress(egressId: string): Promise<EgressInfo>
```

**EgressClient.listEgress:**
```
listEgress(options?: ListEgressOptions): Promise<Array<EgressInfo>>
```

**RoomServiceClient.createClient (Java):**
```
RoomServiceClient.createClient(url: String, apiKey: String, apiSecret: String): RoomServiceClient
```

**LiveKitIntegrationService.generateParticipantToken (Java):**
```
generateParticipantToken(roomName: String, participantIdentity: String, participantName: String, canPublish: boolean): LiveKitTokenResponse
```

**LiveKitService.generateToken (Java):**
```
generateToken(classId: UUID, principal: LiveClassPrincipal, authorization: String): LiveKitTokenResponse
```

### 9.3 Exact Line Numbers

| File | Line(s) | Content |
|---|---|---|
| `server.ts` | 4 | `import { RoomServiceClient } from 'livekit-server-sdk';` |
| `server.ts` | 82–86 | `RoomServiceClient` instantiation with env vars and fallbacks |
| `server.ts` | 83 | `process.env.LIVEKIT_URL ?? 'http://localhost:7880'` |
| `server.ts` | 84 | `process.env.LIVEKIT_API_KEY ?? 'devkey'` |
| `server.ts` | 85 | `process.env.LIVEKIT_API_SECRET ?? 'secretkeysecretkeysecretkey12'` |
| `server.ts` | 1050 | `roomService.updateParticipant(...)` |
| `server.ts` | 1101 | `roomService.removeParticipant(...)` |
| `EgressClient.d.ts` | 107 | Constructor declaration |
| `EgressClient.d.ts` | 113 | `startRoomCompositeEgress` declaration |
| `EgressClient.d.ts` | 158 | `startEgress` declaration |
| `EgressClient.d.ts` | 183 | `stopEgress` declaration |
| `EgressClient.js` | 26–32 | Constructor implementation |
| `EgressClient.js` | 33–85 | `startRoomCompositeEgress` implementation |
| `EgressClient.js` | 322–330 | `startEgress` implementation |
| `EgressClient.js` | 381–389 | `stopEgress` implementation |
| `application.yaml` | 38–44 | LiveKit configuration section |
| `application.yaml` | 42 | `api-key: ${LIVEKIT_API_KEY:devkey}` |
| `application.yaml` | 43 | `api-secret: ${LIVEKIT_API_SECRET:secretkeysecretkeysecretkey12}` |
| `application-test.yaml` | 38–43 | Test LiveKit configuration (mirrors main) |
| `LiveKitProperties.java` | 6 | `@ConfigurationProperties(prefix = "livekit")` |
| `LiveKitProperties.java` | 8–12 | Fields: url, apiKey, apiSecret, wsUrl, tokenTtlMillis |
| `LiveKitConfiguration.java` | 14–22 | `roomServiceClient` bean |
| `LiveKitIntegrationService.java` | 78–79 | `new AccessToken(properties.getApiKey(), properties.getApiSecret())` |
| `LiveKitService.java` | 53–57 | `@Value` injection of apiKey, apiSecret, livekitUrl |
| `LiveKitService.java` | 217 | `new AccessToken(apiKey, apiSecret)` |
| `LiveKitServiceTokenGenerationTest.java` | 55–56 | Hardcoded test credentials |
| `liveClassApi.ts` | 88–91 | `getLiveKitToken` API call |

---

## 10. Final Status

| Status Category | Assessment |
|---|---|
| SDK ready for Egress implementation | **CONFIRMED** — `livekit-server-sdk@2.19.2` installed, `EgressClient` exported with all needed methods |
| Java and Node credential consumers identified | **CONFIRMED** — Both services consume `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` / `LIVEKIT_URL` |
| Credential rotation can safely proceed | **NEEDS VERIFICATION** — LiveKit Server keys must be updated simultaneously; all consumers must be restarted together |
| Egress implementation can begin | **NOT IMPLEMENTED** — SDK is available but no `EgressClient` instantiation, no start/stop endpoints, no S3 output config, no Redis, no shared network |
| Questions remaining | 1. Exact Egress/LiveKit protocol compatibility (UNVERIFIED) 2. Egress YAML config schema fields (UNVERIFIED) 3. Redis installation and configuration (NOT STARTED) 4. Shared Docker network creation (NOT STARTED) 5. 720p recording feasibility on 4-CPU host (UNVERIFIED) |

---

### Summary

The inspection confirms that the `livekit-server-sdk@2.19.2` package is installed in the Node Classroom project and provides a complete `EgressClient` API for starting and stopping LiveKit Egress jobs, including room composite egress and the unified `startEgress` v2 API. No additional npm dependency is required.

Both Java and Node credential consumers are fully identified. Java uses Spring `@ConfigurationProperties` with `LiveKitProperties` and `@Value` injection, sourcing from `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL`, and `LIVEKIT_WS_URL`. Node reads `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` directly from `process.env` in `server.ts` lines 82–86. Both services have hardcoded development fallback credentials that should be removed before production.

No Egress client is instantiated in Node, no recording start/stop endpoints are implemented, Redis is not installed, and the Docker networks are isolated. Significant infrastructure and implementation work remains before the recording pilot can connect Egress to SeaweedFS.

**READ-ONLY COMPLETE — NO SOURCE FILES, DEPENDENCIES, CONFIGURATIONS, OR RUNNING SERVICES WERE MODIFIED. The only file created is this inspection report at `D:\ws\olympiad-live-classroom-node/LIVEKIT_STEPS_1_TO_3_INSPECTION_REPORT.md`.**
