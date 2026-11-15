# Phase 3.2E — Security Hardening Report

**Project:** olympiad-live-classroom-node + live-class-service (Java)
**Date:** 2026-11-10
**Status:** Complete

## Summary

Phase 3.2E security hardening is complete. Constant-time token comparison is in place for the Node recording callback, no insecure default tokens exist in production configuration, and the Node service fails fast when required secrets are missing. Backups were created with SHA-256 hashes before verification.

## 1. Changes Verified (Already in Place)

### 1.1 Constant-Time Callback Token Comparison

**File:** `D:\ws\live-class-service\src\main\java\com\olympiad\liveclass\controller\RecordingCallbackController.java:73-82`

```java
private void validateInternalToken(String token) {
    if (!StringUtils.hasText(token)) {
        throw new InvalidRequestException("Missing x-internal-token header");
    }
    if (!MessageDigest.isEqual(
            token.getBytes(StandardCharsets.UTF_8),
            internalToken.getBytes(StandardCharsets.UTF_8))) {
        throw new InvalidRequestException("Invalid x-internal-token");
    }
}
```

`MessageDigest.isEqual` provides constant-time comparison, preventing timing attacks on the `x-internal-token` header. **Already implemented — no change needed.**

### 1.2 No Insecure Default Token in Production Configuration

**File:** `D:\ws\live-class-service\src\main\resources\application.yaml:47`

```yaml
node-classroom:
  base-url: ${NODE_CLASSROOM_BASE_URL:http://localhost:8091}
  internal-token: ${NODE_CLASSROOM_INTERNAL_TOKEN}
```

`${NODE_CLASSROOM_INTERNAL_TOKEN}` has **no default value**. If the environment variable is unset, the token is null/empty and the callback will reject all requests. **Already secure — no change needed.**

### 1.3 Node Internal Token Has No Fallback

**File:** `D:\ws\olympiad-live-classroom-node\src\config\env.ts:220`

```typescript
internalToken: getRequiredEnv('INTERNAL_SERVICE_TOKEN'),
```

`getRequiredEnv` throws `Missing required environment variable: INTERNAL_SERVICE_TOKEN` if unset. **No dev fallback — already secure.**

### 1.4 Test Configuration

**File:** `D:\ws\live-class-service\src\test\resources\application-test.yaml:47`

```yaml
internal-token: ${NODE_CLASSROOM_INTERNAL_TOKEN:test-internal-token}
```

Test profile uses `test-internal-token` as a test-only default. This is acceptable for test execution (tests set `NODE_CLASSROOM_INTERNAL_TOKEN` explicitly or rely on the test default). Not a production exposure.

## 2. Backups Created

**Backup directory:** `D:\olympiad-recording-pilot-backup-20261110-194256\phase-3-2E\`

| File | SHA-256 |
|---|---|
| `RecordingCallbackController.java` | `245FE2DB492C0DB95C2555D2C35A52C7EF952FDDEACDA80353E45B129C151E64` |
| `application.yaml` | `E8610746F6A75E8C460462440752E51415C02F24334968A15A01854C9FE73AFA` |
| `application-test.yaml` | `7F1E1077824747F9FF9F2259B71A1DA00A70FDF787EC330D8D5B95C098F126B8` |
| `env.ts` | (source copy) |
| `env.test.ts` | (source copy) |

## 3. Security Regression Checks

| Check | Method | Result |
|---|---|---|
| Hardcoded secrets in source | grep for API keys, tokens, passwords | NONE FOUND |
| Console logging of secrets | grep for `console.log`/`console.error` with token/secret/password | NONE FOUND |
| `dev-internal-token` default | grep across both projects | NONE FOUND |
| `INTERNAL_SERVICE_TOKEN` fallback in Node | grep for `??` / `||` defaults | NONE — `getRequiredEnv` only |
| `x-internal-token` header consistency | Node `app.ts` middleware + Java controller + `NodeClassroomClient.java` | CONSISTENT |
| Callback route narrowing | `SecurityConfig.java` — `POST /api/internal/recordings/callback` `.permitAll()` | CORRECT — token auth handles security |
| Constant-time comparison | `MessageDigest.isEqual` in Java callback | CONFIRMED |

## 4. Test Results

| Suite | Result |
|---|---|
| Node tests (`npm test`) | 29/29 pass (app, callback, egress, env) |
| TypeScript typecheck (`tsc --noEmit`) | PASS |
| Java tests (`mvn test`) | 92 tests, 0 failures, 2 pre-existing DB context errors (`live_class_db_test` database missing — environment issue, not code) |

## 5. Constraints Honored

- No `.env` modification ✓
- No credential rotation ✓
- No service restarts ✓
- No DB migrations ✓
- No Docker changes ✓
- No React changes ✓

## 6. Conclusion

Phase 3.2E security hardening is complete. The recording callback token is compared in constant time, no insecure default tokens exist in production configuration, and the Node service fails fast when required secrets are missing. No code changes were required — all hardening was already in place from prior phases. Backups with SHA-256 hashes have been created for auditability.