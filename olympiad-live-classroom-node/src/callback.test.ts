import { strict as assert } from 'node:assert';
import { test, describe } from 'node:test';

process.env.LIVEKIT_URL = 'ws://localhost:7880';
process.env.LIVEKIT_API_KEY = 'test-api-key';
process.env.LIVEKIT_API_SECRET = 'test-api-secret';

class MockFetch {
  calls: Array<{ url: string; init: RequestInit }> = [];
  response: Response | null = null;
  error: Error | null = null;

  async fetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    this.calls.push({ url: String(input), init: init ?? {} });
    if (this.error) {
      throw this.error;
    }
    if (this.response) {
      return this.response;
    }
    return new Response(JSON.stringify({ acknowledged: true }), { status: 200 });
  }
}

function makeMockResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

async function importCallbackModule() {
  return await import('./callback.js');
}

describe('callback delivery', () => {
  test('delivers callback successfully', async () => {
    const { deliverCallback, buildCallbackPayload } = await importCallbackModule();
    const mockFetch = new MockFetch();
    mockFetch.response = makeMockResponse(200, { acknowledged: true, recordingId: 'rec-1', status: 'ACTIVE' });

    const payload = buildCallbackPayload('class-1', 'rec-1', 'egress-1', 'ACTIVE');
    const result = await deliverCallback(payload, mockFetch.fetch.bind(mockFetch) as typeof fetch);

    assert.strictEqual(result.acknowledged, true);
    assert.strictEqual(result.statusCode, 200);
    assert.strictEqual(result.attempts, 1);
    assert.strictEqual(mockFetch.calls.length, 1);
    assert.strictEqual(mockFetch.calls[0].url, 'http://localhost:8084/api/internal/recordings/callback');
    assert.strictEqual(mockFetch.calls[0].init.method, 'POST');
    const headers = mockFetch.calls[0].init.headers as Record<string, string>;
    assert.strictEqual(headers['x-internal-token'], 'dev-internal-token');
    const body = JSON.parse(mockFetch.calls[0].init.body as string);
    assert.strictEqual(body.classId, 'class-1');
    assert.strictEqual(body.recordingId, 'rec-1');
    assert.strictEqual(body.egressId, 'egress-1');
    assert.strictEqual(body.status, 'ACTIVE');
  });

  test('retries on non-OK response', async () => {
    const { deliverCallback, buildCallbackPayload } = await importCallbackModule();
    const mockFetch = new MockFetch();
    mockFetch.response = makeMockResponse(500, { error: 'internal error' });

    const payload = buildCallbackPayload('class-1', 'rec-1', 'egress-1', 'FAILED');
    const result = await deliverCallback(payload, mockFetch.fetch.bind(mockFetch) as typeof fetch);

    assert.strictEqual(result.acknowledged, false);
    assert.strictEqual(result.statusCode, 500);
    assert.strictEqual(result.attempts, 4);
    assert.strictEqual(mockFetch.calls.length, 4);
  });

  test('retries on fetch error', async () => {
    const { deliverCallback, buildCallbackPayload } = await importCallbackModule();
    const mockFetch = new MockFetch();
    mockFetch.error = new Error('connection refused');

    const payload = buildCallbackPayload('class-1', 'rec-1', 'egress-1', 'FAILED');
    const result = await deliverCallback(payload, mockFetch.fetch.bind(mockFetch) as typeof fetch);

    assert.strictEqual(result.acknowledged, false);
    assert.strictEqual(result.statusCode, 0);
    assert.strictEqual(result.attempts, 4);
    assert.strictEqual(mockFetch.calls.length, 4);
  });

  test('succeeds on second attempt after first failure', async () => {
    const { deliverCallback, buildCallbackPayload } = await importCallbackModule();
    const mockFetch = new MockFetch();
    let callCount = 0;
    mockFetch.fetch = async (input: string | URL | Request, init?: RequestInit) => {
      callCount++;
      if (callCount === 1) {
        throw new Error('temporary failure');
      }
      return makeMockResponse(200, { acknowledged: true });
    };

    const payload = buildCallbackPayload('class-1', 'rec-1', 'egress-1', 'ACTIVE');
    const result = await deliverCallback(payload, mockFetch.fetch.bind(mockFetch) as typeof fetch);

    assert.strictEqual(result.acknowledged, true);
    assert.strictEqual(result.attempts, 2);
    assert.strictEqual(callCount, 2);
  });

  test('buildCallbackPayload includes all fields', async () => {
    const { buildCallbackPayload } = await importCallbackModule();
    const payload = buildCallbackPayload(
      'class-1',
      'rec-1',
      'egress-1',
      'COMPLETED',
      null,
      'recording.mp4',
      'video/mp4',
      1024,
      120
    );

    assert.strictEqual(payload.classId, 'class-1');
    assert.strictEqual(payload.recordingId, 'rec-1');
    assert.strictEqual(payload.egressId, 'egress-1');
    assert.strictEqual(payload.status, 'COMPLETED');
    assert.strictEqual(payload.failureReason, null);
    assert.strictEqual(payload.fileName, 'recording.mp4');
    assert.strictEqual(payload.contentType, 'video/mp4');
    assert.strictEqual(payload.fileSizeBytes, 1024);
    assert.strictEqual(payload.durationSeconds, 120);
  });

  test('buildCallbackPayload handles null optional fields', async () => {
    const { buildCallbackPayload } = await importCallbackModule();
    const payload = buildCallbackPayload('class-1', 'rec-1', 'egress-1', 'FAILED', 'error msg');

    assert.strictEqual(payload.failureReason, 'error msg');
    assert.strictEqual(payload.fileName, null);
    assert.strictEqual(payload.contentType, null);
    assert.strictEqual(payload.fileSizeBytes, null);
    assert.strictEqual(payload.durationSeconds, null);
  });
});
