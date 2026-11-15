import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env.js';
import { createEgressService, EgressService } from './egress.js';
import { deliverCallback, buildCallbackPayload } from './callback.js';

const INTERNAL_TOKEN = config.internalToken;

function requireInternalToken(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const token = req.header('x-internal-token');
  if (!token || token !== INTERNAL_TOKEN) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }
  next();
}

export const egressService: EgressService = createEgressService();

export function createApp(service: EgressService = egressService) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.allowedOrigins, credentials: true }));
  app.use(express.json());
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'olympiad-live-classroom-node', port: config.port }));

  app.post('/internal/classrooms/:classId/session', requireInternalToken, (req, res) => {
    const classId = req.params.classId;
    return res.json({
      classId,
      sessionId: `session-${classId}`,
      websocketUrl: `ws://localhost:${config.port}`,
      createdAt: new Date().toISOString(),
    });
  });

  // ============================================================
  // INTERNAL RECORDING ORCHESTRATION
  // ============================================================
  // LiveKit RoomComposite Egress integration. Start/stop endpoints
  // invoke the LiveKit EgressClient and report lifecycle updates to
  // Java via authenticated callback. The list endpoint lets Java
  // reconcile stuck recording lifecycle state against the Egress jobs
  // tracked by this Node service.

  app.get('/internal/recordings', requireInternalToken, (_req, res) => {
    const jobs = service.getAllJobs();
    return res.json(
      jobs.map((job) => ({
        egressId: job.egressId,
        classId: job.classId,
        recordingId: job.recordingId,
        status: job.status,
        objectKey: job.objectKey,
        startedAt: job.startedAt.toISOString(),
        endedAt: job.endedAt?.toISOString() ?? null,
      }))
    );
  });

  app.post('/internal/recordings/start', requireInternalToken, async (req, res) => {
    const { recordingId, classId, roomName } = req.body as { recordingId?: string; classId?: string; roomName?: string };

    if (!recordingId || typeof recordingId !== 'string' || recordingId.trim() === '') {
      return res.status(400).json({ error: 'invalid_request', message: 'recordingId is required' });
    }
    if (!classId || typeof classId !== 'string') {
      return res.status(400).json({ error: 'invalid_request', message: 'classId is required' });
    }
    if (!roomName || typeof roomName !== 'string') {
      return res.status(400).json({ error: 'invalid_request', message: 'roomName is required' });
    }

    let result;
    try {
      result = await service.startRoomCompositeEgress(recordingId, classId, roomName);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('Recording S3 output configuration is required')) {
        return res.status(503).json({ error: 'configuration_missing', message });
      }
      if (message.includes('already has an active Egress job')) {
        return res.status(409).json({ error: 'conflict', message });
      }
      return res.status(502).json({ error: 'egress_error', message });
    }

    try {
      const job = service.getJobByEgressId(result.egressId);
      const callbackClassId = job?.classId ?? classId;
      const payload = buildCallbackPayload(callbackClassId, recordingId, result.egressId, result.status);
      await deliverCallback(payload);
    } catch {
      // Callback failures are non-fatal for the start response; Java preserves STARTING for reconciliation.
    }

    return res.json({
      egressId: result.egressId,
      status: result.status,
      roomName: result.roomName,
    });
  });

  app.post('/internal/recordings/stop', requireInternalToken, async (req, res) => {
    const { recordingId, egressId } = req.body as { recordingId?: string; egressId?: string };

    if (!recordingId || typeof recordingId !== 'string') {
      return res.status(400).json({ error: 'invalid_request', message: 'recordingId is required' });
    }
    if (!egressId || typeof egressId !== 'string') {
      return res.status(400).json({ error: 'invalid_request', message: 'egressId is required' });
    }

    let result;
    try {
      result = await service.stopEgress(recordingId, egressId);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('No Egress job found')) {
        return res.status(404).json({ error: 'not_found', message });
      }
      if (message.includes('Egress ID mismatch')) {
        return res.status(409).json({ error: 'conflict', message });
      }
      return res.status(502).json({ error: 'egress_error', message });
    }

    try {
      const job = service.getJobByEgressId(result.egressId);
      const callbackClassId = job?.classId ?? recordingId;
      const payload = buildCallbackPayload(callbackClassId, recordingId, result.egressId, result.status);
      await deliverCallback(payload);
    } catch {
      // Callback failures are non-fatal; Java preserves STOPPING for reconciliation.
    }

    return res.json({
      egressId: result.egressId,
      status: result.status,
    });
  });

  return app;
}
