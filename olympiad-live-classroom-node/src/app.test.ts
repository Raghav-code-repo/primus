import { createServer } from 'node:http';
import { strict as assert } from 'node:assert';
import { test, describe } from 'node:test';

process.env.INTERNAL_SERVICE_TOKEN = 'dev-internal-token';
process.env.LIVEKIT_URL = 'ws://localhost:7880';
process.env.LIVEKIT_API_KEY = 'test-api-key';
process.env.LIVEKIT_API_SECRET = 'test-api-secret';

const { createApp } = await import('./app.js');
import { EgressService } from './egress.js';
import { EgressClient } from 'livekit-server-sdk';

class MockEgressClient {
  startRoomCompositeEgress: (roomName: string, output: unknown) => Promise<unknown>;
  stopEgress: (egressId: string) => Promise<unknown>;
  listEgress: (options?: unknown) => Promise<unknown[]>;

  constructor() {
    this.startRoomCompositeEgress = async () => ({});
    this.stopEgress = async () => ({});
    this.listEgress = async () => [];
  }
}

const INTERNAL_TOKEN = 'dev-internal-token';

function makeRequest(app: ReturnType<typeof createApp>, method: string, path: string, headers: Record<string, string>, body?: unknown): Promise<{ statusCode: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const server = createServer(app);
    server.listen(0, () => {
      const port = (server.address() as any).port;
      fetch(`http://localhost:${port}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
      }).then(async (res) => {
        let body: unknown = '';
        const text = await res.text();
        if (text) {
          try { body = JSON.parse(text); } catch { body = text; }
        }
        server.close();
        resolve({ statusCode: res.status ?? 0, body });
      }).catch((err) => {
        server.close();
        reject(err);
      });
    });
    server.on('error', (err) => reject(err));
  });
}

describe('internal recording routes', () => {
  test('POST /internal/recordings/start with valid token returns 503 when S3 config missing', async () => {
    const app = createApp(new EgressService(new MockEgressClient() as unknown as EgressClient, null));
    const res = await makeRequest(app, 'POST', '/internal/recordings/start', { 'x-internal-token': INTERNAL_TOKEN }, { recordingId: 'rec-1', classId: 'class-1', roomName: 'room-1' });
    assert.strictEqual(res.statusCode, 503);
    assert.strictEqual((res.body as any).error, 'configuration_missing');
  });

  test('POST /internal/recordings/start rejects missing recordingId', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/recordings/start', { 'x-internal-token': INTERNAL_TOKEN }, { classId: 'class-1', roomName: 'room-1' });
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual((res.body as any).error, 'invalid_request');
    assert.strictEqual((res.body as any).message, 'recordingId is required');
  });

  test('POST /internal/recordings/start rejects empty recordingId', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/recordings/start', { 'x-internal-token': INTERNAL_TOKEN }, { recordingId: '', classId: 'class-1', roomName: 'room-1' });
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual((res.body as any).error, 'invalid_request');
    assert.strictEqual((res.body as any).message, 'recordingId is required');
  });

  test('POST /internal/recordings/start rejects whitespace-only recordingId', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/recordings/start', { 'x-internal-token': INTERNAL_TOKEN }, { recordingId: '   ', classId: 'class-1', roomName: 'room-1' });
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual((res.body as any).error, 'invalid_request');
    assert.strictEqual((res.body as any).message, 'recordingId is required');
  });

  test('POST /internal/recordings/start rejects missing classId', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/recordings/start', { 'x-internal-token': INTERNAL_TOKEN }, { recordingId: 'rec-1', roomName: 'room-1' });
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual((res.body as any).error, 'invalid_request');
    assert.strictEqual((res.body as any).message, 'classId is required');
  });

  test('POST /internal/recordings/start rejects missing roomName', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/recordings/start', { 'x-internal-token': INTERNAL_TOKEN }, { recordingId: 'rec-1', classId: 'class-1' });
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual((res.body as any).error, 'invalid_request');
    assert.strictEqual((res.body as any).message, 'roomName is required');
  });

  test('POST /internal/recordings/stop with valid token and missing body returns 400', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/recordings/stop', { 'x-internal-token': INTERNAL_TOKEN }, {});
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual((res.body as any).error, 'invalid_request');
  });

  test('POST /internal/recordings/stop with valid token and unknown egress returns 404', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/recordings/stop', { 'x-internal-token': INTERNAL_TOKEN }, { recordingId: 'rec-1', egressId: 'egress-1' });
    assert.strictEqual(res.statusCode, 404);
    assert.strictEqual((res.body as any).error, 'not_found');
  });

  test('POST /internal/recordings/start without internal token returns 401', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/recordings/start', {});
    assert.strictEqual(res.statusCode, 401);
  });

  test('POST /internal/recordings/stop with invalid internal token returns 401', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/recordings/stop', { 'x-internal-token': 'wrong-token' });
    assert.strictEqual(res.statusCode, 401);
  });

  test('POST /internal/classrooms/:classId/session still works with valid token', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/classrooms/class-1/session', { 'x-internal-token': INTERNAL_TOKEN });
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual((res.body as any).sessionId, 'session-class-1');
  });

  test('POST /internal/classrooms/:classId/session rejects missing token', async () => {
    const app = createApp();
    const res = await makeRequest(app, 'POST', '/internal/classrooms/class-1/session', {});
    assert.strictEqual(res.statusCode, 401);
  });
});
