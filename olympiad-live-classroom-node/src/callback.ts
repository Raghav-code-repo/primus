import { config } from './config/env.js';

export interface CallbackPayload {
  classId: string;
  recordingId: string;
  egressId: string;
  status: string;
  failureReason?: string | null;
  fileName?: string | null;
  contentType?: string | null;
  fileSizeBytes?: number | null;
  durationSeconds?: number | null;
}

export interface CallbackResult {
  acknowledged: boolean;
  statusCode: number;
  attempts: number;
}

const MAX_RETRIES = 3;
const RETRY_BACKOFF_MS = 1000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function deliverCallback(
  payload: CallbackPayload,
  fetchFn: typeof fetch = fetch
): Promise<CallbackResult> {
  const url = `${config.javaCallbackBaseUrl}/api/internal/recordings/callback`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-internal-token': config.internalToken,
  };

  let lastError: Error | null = null;
  let attempts = 0;
  let lastStatusCode = 0;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    attempts = attempt + 1;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetchFn(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          classId: payload.classId,
          recordingId: payload.recordingId,
          egressId: payload.egressId,
          status: payload.status,
          failureReason: payload.failureReason ?? null,
          fileName: payload.fileName ?? null,
          contentType: payload.contentType ?? null,
          fileSizeBytes: payload.fileSizeBytes ?? null,
          durationSeconds: payload.durationSeconds ?? null,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      lastStatusCode = response.status;

      if (response.ok) {
        const body = await response.json();
        return {
          acknowledged: Boolean((body as any)?.acknowledged),
          statusCode: response.status,
          attempts,
        };
      }

      lastError = new Error(`Java callback returned HTTP ${response.status}`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }

    if (attempt < MAX_RETRIES) {
      await sleep(RETRY_BACKOFF_MS * (attempt + 1));
    }
  }

  return {
    acknowledged: false,
    statusCode: lastStatusCode,
    attempts,
    ...(lastError ? { error: lastError.message } : {}),
  };
}

export function buildCallbackPayload(
  classId: string,
  recordingId: string,
  egressId: string,
  status: string,
  failureReason?: string | null,
  fileName?: string | null,
  contentType?: string | null,
  fileSizeBytes?: number | null,
  durationSeconds?: number | null
): CallbackPayload {
  return {
    classId,
    recordingId,
    egressId,
    status,
    failureReason: failureReason ?? null,
    fileName: fileName ?? null,
    contentType: contentType ?? null,
    fileSizeBytes: fileSizeBytes ?? null,
    durationSeconds: durationSeconds ?? null,
  };
}
