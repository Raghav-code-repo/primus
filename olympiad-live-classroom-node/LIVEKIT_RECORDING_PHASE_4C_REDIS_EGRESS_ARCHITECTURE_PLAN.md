# Phase 4C — Redis Deployment & Egress Host Architecture Plan

**Project:** olympiad-live-classroom-node + live-class-service
**Mode:** STRICT READ-ONLY — architecture and deployment planning only
**Date:** 2026-11-10

---

## 1. Executive Summary

LiveKit Egress recording requires three missing infrastructure components: Redis messaging, an Egress worker, and S3 credentials configured in the Node environment. The existing Windows/Docker host has limited CPU (4 CPUs, ~7.65 GB usable memory), which is insufficient for a full Egress worker alongside existing workloads. A separate Linux/Docker host for the Egress worker is recommended. Redis must be installed and shared between LiveKit Server and Egress worker. No installation or configuration changes are made in this phase.

**Primary recommendation:** Option B — separate Linux/Docker host for Egress worker, with Redis on a shared network accessible to both LiveKit Server and Egress.

**Major blockers:** Redis absent, Egress worker absent, CPU insufficient on existing host, S3 credentials missing from Node environment.

---

## 2. Existing Infrastructure (Verified Facts)

| Component | Container | Image | Status | Network | Internal IP | Published Ports |
|---|---|---|---|---|---|---|
| LiveKit Server | olympiad-livekit | livekit/livekit-server:latest | running | livekit-server_default | 172.20.0.2 | 0.0.0.0:7880-7881 TCP, 0.0.0.0:50000-50100 UDP |
| SeaweedFS | olympiad-seaweedfs | chrislusf/seaweedfs:latest | running | seaweedfs_default | 172.19.0.2 | 127.0.0.1:8333 TCP (S3), 127.0.0.1:8888, 127.0.0.1:9333, 127.0.0.1:23646 |
| PostgreSQL | olympiad-postgres | postgres:17-alpine | running (healthy) | olympiad-network | 172.18.0.2 | 0.0.0.0:5432 TCP |
| pgAdmin | pgadmin4 | dpage/pgadmin4:latest | running | bridge | — | 0.0.0.0:5050 TCP |
| otel-grafana | otel-grafana-lgtm-1 | grafana/otel-lgtm:latest | Exited (255) | otel_default | — | 0.0.0.0:3000 TCP |
| ollama | ollama | ollama/ollama | Exited (0) | — | — | — |
| Redis | — | — | NOT INSTALLED | — | — | — |
| Egress worker | — | — | NOT INSTALLED | — | — | — |
| Node Classroom | — | NOT CONTAINERIZED | — | — | — | Runs on Windows host |

**Docker host resources (verified):** 4 CPUs, 8,209,199,104 bytes (~7.65 GB usable memory), linux/x86_64.

**Docker networks (verified):** `livekit-server_default`, `seaweedfs_default`, `olympiad-network`, `otel_default`, plus built-in `bridge`, `host`, `none`. All bridge networks are isolated from each other.

**LiveKit configuration (`D:\livekit-server\livekit.yaml`, verified):**
- port: 7880
- rtc.tcp_port: 7881
- rtc.port_range_start: 50000
- rtc.port_range_end: 50100
- keys: one entry `olympiad_dev_key` (secret redacted)
- No `redis` section
- No `egress` section

**SeaweedFS configuration (verified):**
- Command: `mini -dir=/data` (single-server mode)
- S3 bucket: `olympiad-content` (exists on disk with data files)
- S3 credentials present in `D:\olympiad-storage\seaweedfs\.env` (redacted in this report)
- S3 API listens on `0.0.0.0:8333` inside container
- Host port published as `127.0.0.1:8333:8333` (loopback only)
- Container internal S3 reachable at `olympiad-seaweedfs:8333` or `172.19.0.2:8333` from `seaweedfs_default` network
- Host connectivity to `http://127.0.0.1:8333/` confirmed (S3 AccessDenied response received — service is up)

**Node `.env.example` (verified):** Contains only `LIVEKIT_URL=`, `LIVEKIT_API_KEY=`, `LIVEKIT_API_SECRET=` — all empty. No S3 variables documented.

**Node source code requirements (verified from `src/config/env.ts`):**
- Required at startup: `JWT_SECRET`, `INTERNAL_SERVICE_TOKEN`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` (throw if missing)
- Optional S3: `RECORDING_S3_ENDPOINT`, `RECORDING_S3_REGION`, `RECORDING_S3_BUCKET`, `RECORDING_S3_ACCESS_KEY`, `RECORDING_S3_SECRET_KEY`, `RECORDING_S3_FORCE_PATH_STYLE` (defaults to `true`)
- S3 credentials flow: Node constructs `S3Upload` → passes as `EncodedFileOutput` to `startRoomCompositeEgress` → LiveKit API → Egress worker

---

## 3. Redis Deployment Architecture

### 3.1 Redis Requirement (Verified Fact)

LiveKit Egress requires Redis messaging between the LiveKit Server and the Egress worker. The same Redis instance must be accessible to both. Redis is currently **absent** — no container, no configuration, no network placement.

### 3.2 Proposed Redis Configuration

| Setting | Proposed Value | Basis |
|---|---|---|
| Redis image | `redis:7-alpine` | Stable, widely used, small footprint |
| Redis version | 7.x | Current stable, matches LiveKit Egress expectations |
| Persistent storage | Docker volume or bind mount | Data persistence across restarts |
| Authentication | `requirepass` with strong password | No public access; password not generated in this report |
| TLS | Optional, depending on deployment | Recommended for cross-host communication |
| Network placement | Shared Docker network reachable by both LiveKit and Egress | Must be on a network both containers can access |
| Port exposure | NOT published to host (private Docker network only) | Port 6379 must not be publicly exposed |
| Health checks | `redis-cli ping` or Docker HEALTHCHECK | Verify Redis responsiveness |
| Restart policy | `unless-stopped` | Match existing container pattern |
| Memory limit | ~256–512 MB | Conservative estimate for light messaging load |
| Backup and recovery | RDB snapshots + AOF | Point-in-time recovery capability |

### 3.3 Services Requiring Redis

| Service | Requires Redis? | Reason |
|---|---|---|
| LiveKit Server | YES | Egress messaging via Redis pub/sub |
| Egress worker | YES | Receives Egress job messages from LiveKit |
| Node Classroom | NO | Node does not use Redis; communicates with LiveKit via HTTP API |
| Java Live Class Service | NO | Uses PostgreSQL directly |

### 3.4 Network Placement Options

1. **Redis on `livekit-server_default`:** LiveKit can reach it directly. Egress worker would need dual-network attachment to `livekit-server_default` and `seaweedfs_default`.
2. **Redis on a new shared network:** Both LiveKit and Egress attach to this network in addition to their existing networks.
3. **Redis on `seaweedfs_default`:** Egress can reach it directly. LiveKit would need dual-network attachment.

**Recommendation:** Place Redis on `livekit-server_default` (where LiveKit already runs). The Egress worker attaches to both `livekit-server_default` (for LiveKit + Redis) and `seaweedfs_default` (for SeaweedFS S3).

---

## 4. Egress Hosting Comparison

### Option A — Existing Windows/Docker Machine

| Resource | Available | Egress Worker Requirement | Verdict |
|---|---|---|---|
| CPUs | 4 | ~4 per Egress instance (official LiveKit guidance) | INSUFFICIENT |
| Memory | ~7.65 GB usable | ~4 GB per Egress instance | TIGHT but feasible |
| Existing services | LiveKit, SeaweedFS, PostgreSQL, Node | All must continue running | CPU contention risk |
| Docker | Available | Egress container | Compatible |

**Assessment:** Running one RoomComposite Egress worker alongside LiveKit, SeaweedFS, PostgreSQL, and Node on 4 CPUs exceeds recommended capacity. Egress transcoding is CPU-intensive. Not recommended for production; possible only for a very short, low-resolution pilot.

### Option B — Separate Linux/Docker Host (Recommended)

| Component | Recommendation | Basis |
|---|---|---|
| OS | Linux (Ubuntu LTS or Debian Stable) | Docker-native, matches container environment |
| CPU | 4+ CPUs dedicated to Egress | Official LiveKit guidance: 4 CPUs per Egress instance |
| RAM | 8+ GB | 4 GB for Egress + OS overhead + container runtime |
| Disk | 100+ GB SSD | Recording output, container images, logs |
| Docker | Docker Engine + Docker Compose | Container orchestration |
| Network | Reach LiveKit API, Redis, SeaweedFS S3 | Private network or VPN/tunnel |
| Monitoring | Container logs, resource metrics | Health checks, CPU/memory alerts |
| Backup | Egress config + logs | Stateless worker; recordings stored in SeaweedFS |

**Connectivity:** The Egress host must reach:
- LiveKit Server API/WebSocket (`olympiad-livekit:7880`)
- Redis (shared network)
- SeaweedFS S3 (`olympiad-seaweedfs:8333`)

**Safe connectivity architecture:** WireGuard tunnel or private network between hosts, OR expose only necessary ports with firewall restrictions (LiveKit 7880, Redis 6379, SeaweedFS 8333) restricted to the Egress host IP only. Do not publish these ports publicly.

### Option C — Cloud-Hosted Egress VM

| Consideration | Assessment |
|---|---|
| Network to LiveKit | Requires public IP or VPN/tunnel to on-prem LiveKit |
| Secure Redis access | TLS + authentication required over public network |
| Secure SeaweedFS S3 access | TLS + authentication; SeaweedFS would need public exposure or VPN |
| Bandwidth | Recording output (MP4) must upload from Egress to SeaweedFS; could be significant |
| Latency | Cross-host latency affects Egress worker heartbeat and job processing |
| Firewall | Restrict to Egress host IP only; no public Redis/S3 exposure |
| Cost | VM cost + data transfer costs; not quoted in this read-only phase |

**Assessment:** Viable but adds network complexity, latency, and cost. Not selected as primary recommendation.

### Comparison Table

| Criterion | Option A (Existing Windows) | Option B (Separate Linux Host) | Option C (Cloud VM) |
|---|---|---|---|
| CPU sufficiency | FAIL | PASS | PASS |
| Memory sufficiency | MARGINAL | PASS | PASS |
| Network complexity | LOW | MEDIUM | HIGH |
| Security exposure | LOW | MEDIUM | HIGH (public network) |
| Cost | $0 (existing hardware) | Hardware cost | Ongoing VM cost |
| Latency to LiveKit | LOCAL | LOW (same network/VPN) | HIGH (internet) |
| Production readiness | NO | YES | YES |
| Ease of deployment | EASIER | MODERATE | MODERATE |

**Recommendation:** Option B — separate Linux/Docker host for Egress worker.

### Information Required from User (not assumed available)

- Separate Linux host availability (IP address, SSH access, Docker installed?)
- Network connectivity between Windows host and separate host (same LAN? VPN? tunnel?)
- Firewall rules available for inter-host communication
- Redis host preferences (where should Redis run?)

---

## 5. LiveKit Server and Version Compatibility

### 5.1 Running LiveKit Version

**Container image:** `livekit/livekit-server:latest` (running)
**Container digest:** NOT VERIFIED (read-only inspection did not retrieve image digest)
**Configuration:** `D:\livekit-server\livekit.yaml` shows port 7880, RTC 7881, ports 50000-50100, one API key

### 5.2 Compatible Egress Worker Image

The Egress worker image must match the LiveKit Server release. Using `latest` for both risks version drift — if LiveKit server updates but Egress worker does not (or vice versa), the Twirp RPC protocol may become incompatible.

**Recommendation:** Pin the Egress worker image to the same release as the running LiveKit Server container. Retrieve the running image digest with `docker inspect` and match the Egress worker tag to it.

### 5.3 Required Egress Worker Configuration

| Setting | Value | Source |
|---|---|---|
| `api_key` | `olympiad_dev_key` | Same as LiveKit Server (redacted in this report) |
| `api_secret` | <redacted> | Same as LiveKit Server |
| `ws_url` | `ws://olympiad-livekit:7880` | LiveKit internal Docker DNS on `livekit-server_default` |
| `redis.address` | <Redis host:port> | Shared Redis instance |
| Redis auth | Required if configured | Match Redis `requirepass` |
| S3 output | Configured at worker level or via job spec | SeaweedFS endpoint, bucket, credentials |

### 5.4 Version Pinning

- Do NOT use `latest` in the final deployment configuration.
- Pin LiveKit Server image digest and Egress worker image to matching releases.
- Node SDK `livekit-server-sdk@2.19.2` does NOT determine Egress worker version — they are independent.

---

## 6. Docker Network Topology

### 6.1 Current Network Isolation

| Network | Containers | Can reach SeaweedFS S3? | Can reach LiveKit? |
|---|---|---|---|
| `livekit-server_default` | olympiad-livekit | NO | YES (self) |
| `seaweedfs_default` | olympiad-seaweedfs | YES (self) | NO |
| `olympiad-network` | olympiad-postgres | NO | NO |

### 6.2 Proposed Topology (Separate Egress Host)

```
┌─────────────────────────────────────────────────────────────┐
│                      Windows Host                           │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │ LiveKit      │──────┤ Redis        │                    │
│  │ 172.20.0.2   │      │ (new)        │                    │
│  │ livekit-     │      │ livekit-     │                    │
│  │ server_default│     │ server_default│                   │
│  └──────────────┘      └──────────────┘                    │
│           ▲                          ▲                      │
│           │ (7880)                   │ (6379)               │
│           └──────────────────────────┘                      │
│                       (private network/tunnel)              │
│           ▲                          ▲                      │
│  ┌─────────────────────────────────────────────────┐       │
│  │             Separate Linux Host                 │       │
│  │  ┌──────────────┐      ┌──────────────┐       │       │
│  │  │ Egress       │──────┤ SeaweedFS    │       │       │
│  │  │ Worker       │      │ S3 (via      │       │       │
│  │  │ (new)        │      │ tunnel/VPN)  │       │       │
│  │  └──────────────┘      └──────────────┘       │       │
│  └─────────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

### 6.3 Egress Container Network Attachment

If Egress runs on the same Windows host (Option A): attach to both `livekit-server_default` and `seaweedfs_default`.

If Egress runs on a separate Linux host (Option B, recommended): the Egress container needs network routes to:
- `olympiad-livekit:7880` (LiveKit API)
- Redis (shared network or tunnel)
- `olympiad-seaweedfs:8333` (SeaweedFS S3)

This requires either:
- A VPN/tunnel between hosts with route advertisements, OR
- Published ports on Windows host restricted to the Linux host IP only (firewall rules)

**Key distinction:**
- Docker container DNS: `olympiad-livekit`, `olympiad-seaweedfs` (only valid within same Docker network)
- Docker internal IP: `172.20.0.2`, `172.19.0.2` (only valid within same Docker network)
- Windows host address: host machine IP on LAN
- Remote Linux host address: separate machine IP

`localhost` does NOT work across containers or hosts.

---

## 7. SeaweedFS S3 Integration

### 7.1 Bucket Strategy

| Question | Recommendation |
|---|---|
| Dedicated bucket for recordings? | YES — separate from `olympiad-content` |
| Existing bucket modification? | NO — `olympiad-content` untouched |
| New bucket name | Not specified in this report (user decision) |
| Object key format | `recordings/{classId}/{recordingId}/recording.mp4` (from Node implementation) |

### 7.2 S3 Endpoint for Egress

The Egress worker should reach SeaweedFS S3 at:
- Internal (same host): `olympiad-seaweedfs:8333` or `172.19.0.2:8333`
- Cross-host: via tunnel/VPN to the Windows host, then to SeaweedFS container

### 7.3 Path-Style Addressing

**REQUIRED.** SeaweedFS `mini` mode does not support virtual-hosted-style buckets. `RECORDING_S3_FORCE_PATH_STYLE=true` (default in Node code) is correct.

### 7.4 S3 Credentials Flow

| Component | Needs S3 Credentials? | Source |
|---|---|---|
| Node EgressService | YES | Constructs `S3Upload` with `accessKey`, `secretKey` |
| LiveKit Server | NO | Relays credentials in Egress job spec |
| Egress Worker | YES | Writes MP4 to SeaweedFS S3 |

**Flow:** Node reads `RECORDING_S3_*` env vars → builds `S3Upload` → sends via `startRoomCompositeEgress` to LiveKit API → LiveKit forwards to Egress worker → Egress worker writes to SeaweedFS S3.

**Credentials supply:** Via Node environment variables (`RECORDING_S3_ACCESS_KEY`, `RECORDING_S3_SECRET_KEY`) and/or Egress worker configuration. Both need access.

### 7.5 Security

- No public SeaweedFS S3 access (port 8333 bound to `127.0.0.1` only)
- No public recording bucket
- Credentials not in source code, not in reports
- Verify upload permissions via test recording (not in this phase)

---

## 8. Credential Security Architecture

### 8.1 Credential Flow Diagram (Text)

```
[Node] LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET
   │
   │ HTTP API call (startRoomCompositeEgress)
   ▼
[LiveKit Server] api_key, api_secret, Redis (pub/sub)
   │
   │ Twirp RPC with S3 credentials in job spec
   ▼
[Egress Worker] api_key, api_secret, Redis, S3 accessKey/secretKey
   │
   │ S3 PUT object
   ▼
[SeaweedFS S3] accessKey, secretKey, bucket: olympiad-content
```

### 8.2 Security Requirements

| Requirement | Status | Notes |
|---|---|---|
| No credentials in source code | PASS | Verified — no hardcoded secrets in Node or Java |
| No secrets in reports/logs | PASS | This report redacts all credential values |
| No public Redis access | NOT VERIFIED | Redis not yet installed; must not publish 6379 publicly |
| No public SeaweedFS S3 access | PASS | Port 8333 bound to `127.0.0.1` only |
| No public recording bucket | NOT VERIFIED | Bucket policy not inspected (read-only constraint) |
| No dev credentials as production | NOT VERIFIED | Production credentials must be generated separately |
| No credential rotation in this phase | PASS | No credentials rotated |

### 8.3 Credentials Requiring Protection

1. LiveKit API key and secret (`olympiad_dev_key` + secret)
2. Redis authentication password
3. SeaweedFS S3 access key and secret key
4. Java-to-Node internal service token (`INTERNAL_SERVICE_TOKEN`)
5. Node-to-LiveKit authentication (API key/secret)
6. JWT secret for Node

---

## 9. Resource Requirements

### 9.1 Conservative Resource Recommendations

| Component | CPU | Memory | Disk | Basis |
|---|---|---|---|---|
| Redis | 0.25 | 256–512 MB | 10 GB (volume) | Estimate for light messaging |
| LiveKit Server | 0.5–1 | 512 MB | 10 GB | Existing, verified running |
| Egress worker | 4 | 4 GB | 50 GB | Official LiveKit guidance |
| SeaweedFS | 0.2 | 256 MB | 100+ GB | Existing, verified running |
| PostgreSQL | 0.3 | 512 MB | 20 GB | Existing, verified healthy |
| Node Classroom | 0.2 | 256 MB | 5 GB | Existing, running on host |

**Total for full system:** ~5.25 CPUs, ~6 GB memory

### 9.2 Existing Host Capacity

| Resource | Available | Required (full system) | Verdict |
|---|---|---|---|
| CPUs | 4 | ~5.25 | INSUFFICIENT |
| Memory | ~7.65 GB | ~6 GB | SUFFICIENT (tight) |

**Conclusion:** The existing Windows host cannot reasonably support the entire system including an Egress worker. A separate host for Egress is required.

### 9.3 Pilot Recommendation

- Single Egress worker only
- Short-duration recordings (under 5 minutes)
- Low resolution (720p or lower)
- One concurrent recording at a time
- Not for production load

---

## 10. Installation Sequence

| Step | Action | Prerequisites | Expected Result | Verification | Failure Handling | Rollback |
|---|---|---|---|---|---|---|
| 1 | Confirm Egress hosting decision | User approval | Decision documented | N/A | N/A | N/A |
| 2 | Prepare Redis | Redis image, volume, network | Redis container running | `redis-cli ping` | Container fails to start | Remove container |
| 3 | Configure shared Redis connectivity | Redis running, LiveKit config | LiveKit connects to Redis | LiveKit logs show Redis connected | Connection refused | Revert livekit.yaml |
| 4 | Verify LiveKit Server connectivity | LiveKit running | LiveKit healthy | `curl` health endpoint | LiveKit down | Restart LiveKit |
| 5 | Prepare Egress host | Linux host, Docker installed | Host ready | `docker info` | Host unreachable | N/A |
| 6 | Deploy version-compatible Egress worker | LiveKit image digest, Egress image | Egress container running | Container status | Image pull fails | Use different tag |
| 7 | Connect Egress to LiveKit and Redis | Egress running, Redis running | Egress registered with LiveKit | Egress logs show registration | Registration fails | Check ws_url, redis.address |
| 8 | Configure private SeaweedFS S3 access | SeaweedFS running, credentials | Egress can write to bucket | Test upload succeeds | Access denied | Check credentials, bucket policy |
| 9 | Configure Node environment | Deployment mechanism | Node has all required env vars | Node starts successfully | Startup fails | Check env vars |
| 10 | Verify Egress worker health | All services running | Egress responds to health checks | Egress health endpoint | Unhealthy | Check logs |
| 11 | Run controlled recording pilot | All above | Recording starts and completes | MP4 object in SeaweedFS | Recording fails | Check Egress logs |
| 12 | Verify MP4 object creation | Pilot complete | Object exists in bucket | S3 LIST/GET | Object missing | Check S3 config |
| 13 | Verify Java callback and metadata | Callback configured | Java records recording status | Database query | Callback missing | Check webhook URL |
| 14 | Verify authorized replay | Object exists | Replay URL works | Playback test | Replay fails | Check permissions |

**Restart constraints:** Steps involving container restarts require operations coordination. No restarts performed in this phase.

---

## 11. Rollback Strategy

| Failure Point | Rollback Action | Data Impact |
|---|---|---|
| Redis installation fails | Remove Redis container and volume | None (no data yet) |
| LiveKit config change breaks server | Revert `livekit.yaml`, restart LiveKit | Brief downtime |
| Egress worker incompatible | Remove Egress container, use correct image tag | None |
| S3 credentials wrong | Update credentials, restart Egress | Failed uploads only |
| Node env misconfigured | Correct env vars, restart Node | Service unavailable during fix |
| Recording pilot fails | Stop recording, delete partial MP4 | Partial object cleaned up |

**No data loss expected** during rollback since recordings are stored in SeaweedFS and can be deleted/recreated.

---

## 12. Open Decisions Requiring User Approval

1. **Egress hosting option:** Select Option A (existing Windows), Option B (separate Linux host — recommended), or Option C (cloud VM).
2. **Separate host availability:** Is a Linux/Docker host available? Provide IP, SSH access, Docker status.
3. **Redis placement:** Should Redis run on the Windows host (`livekit-server_default` network) or the separate Egress host?
4. **Network connectivity:** How will the separate Egress host reach LiveKit, Redis, and SeaweedFS? (VPN, tunnel, firewall-restricted published ports?)
5. **Recording bucket name:** What should the dedicated recordings bucket be named? (Must not modify `olympiad-content`.)
6. **Egress worker image tag:** Should the Egress worker image be pinned to match the LiveKit Server container digest?
7. **Production credentials:** Who will generate and securely distribute Redis password, S3 credentials, and LiveKit API secret for production?

---

## 13. Final Readiness Checklist

| Item | Status |
|---|---|
| Redis installed and configured | FAIL — not installed |
| LiveKit Redis configuration added | FAIL — not in `livekit.yaml` |
| Egress hosting decision made | NOT VERIFIED — awaiting user approval |
| Egress host prepared | NOT VERIFIED — no separate host confirmed |
| Version-compatible Egress image selected | NOT VERIFIED — LiveKit image digest not retrieved |
| SeaweedFS S3 reachable from Egress | NOT VERIFIED — cross-host network not configured |
| Node S3 credentials configured | FAIL — `RECORDING_S3_*` not set |
| Node LiveKit credentials configured | FAIL — `.env` has empty values |
| Node JWT secret configured | FAIL — `JWT_SECRET` not set |
| Node internal token configured | FAIL — `INTERNAL_SERVICE_TOKEN` not set |
| CPU resources sufficient for Egress | FAIL — 4 CPUs insufficient |
| Network connectivity between hosts | NOT VERIFIED — no separate host confirmed |
| Security credentials generated | NOT VERIFIED — awaiting user input |
| Rollback plan documented | PASS — included in this report |

**Overall readiness:** NOT READY for installation. Redis is absent, Egress worker is absent, CPU is insufficient on the existing host, and Node environment credentials are missing. Awaiting user approval on hosting decision and credential provisioning before any installation.

---

## Report Summary

**Report path:** `D:\ws\olympiad-live-classroom-node\LIVEKIT_RECORDING_PHASE_4C_REDIS_EGRESS_ARCHITECTURE_PLAN.md`

**Recommended architecture:** Option B — separate Linux/Docker host for Egress worker, Redis on shared network accessible to both LiveKit Server and Egress, SeaweedFS S3 accessed via private network/tunnel.

**Major blockers:**
1. Redis not installed (required for LiveKit Egress messaging)
2. CPU insufficient on existing Windows host (4 CPUs vs ~4 needed for Egress alone)
3. Egress worker not installed
4. Node S3 and LiveKit credentials not configured in environment

**Decisions requiring user approval:** Egress hosting option, separate host availability, Redis placement, network connectivity between hosts, recording bucket name, Egress image version pinning, production credential provisioning.

**Next step:** Await explicit user approval before any installation or configuration change.