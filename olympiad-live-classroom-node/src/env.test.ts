process.env.LIVEKIT_URL = 'ws://localhost:7880';
process.env.LIVEKIT_API_KEY = 'test-api-key';
process.env.LIVEKIT_API_SECRET = 'test-api-secret';

import { strict as assert } from 'node:assert';
import { test, describe } from 'node:test';

const { requireLiveKitEnv } = await import('./server.js');

describe('requireLiveKitEnv', () => {

  test('returns trimmed value for valid input', () => {
    assert.strictEqual(requireLiveKitEnv('LIVEKIT_URL'), 'ws://localhost:7880');
  });

  test('trims surrounding whitespace from value', () => {
    const original = process.env.LIVEKIT_URL;
    process.env.LIVEKIT_URL = '  ws://localhost:7880  ';
    try {
      assert.strictEqual(requireLiveKitEnv('LIVEKIT_URL'), 'ws://localhost:7880');
    } finally {
      process.env.LIVEKIT_URL = original;
    }
  });

  test('throws when variable is missing', () => {
    const original = process.env.LIVEKIT_URL;
    delete process.env.LIVEKIT_URL;
    try {
      assert.throws(
        () => requireLiveKitEnv('LIVEKIT_URL'),
        /Missing required environment variable: LIVEKIT_URL/
      );
    } finally {
      if (original !== undefined) {
        process.env.LIVEKIT_URL = original;
      } else {
        delete process.env.LIVEKIT_URL;
      }
    }
  });

  test('throws when variable is empty string', () => {
    const original = process.env.LIVEKIT_URL;
    process.env.LIVEKIT_URL = '';
    try {
      assert.throws(
        () => requireLiveKitEnv('LIVEKIT_URL'),
        /Missing required environment variable: LIVEKIT_URL/
      );
    } finally {
      if (original !== undefined) {
        process.env.LIVEKIT_URL = original;
      } else {
        delete process.env.LIVEKIT_URL;
      }
    }
  });

  test('throws when variable is whitespace only', () => {
    const original = process.env.LIVEKIT_URL;
    process.env.LIVEKIT_URL = '   \t\n  ';
    try {
      assert.throws(
        () => requireLiveKitEnv('LIVEKIT_URL'),
        /Missing required environment variable: LIVEKIT_URL/
      );
    } finally {
      if (original !== undefined) {
        process.env.LIVEKIT_URL = original;
      } else {
        delete process.env.LIVEKIT_URL;
      }
    }
  });

  test('throws for any missing variable name', () => {
    assert.throws(
      () => requireLiveKitEnv('LIVEKIT_API_SECRET_DOES_NOT_EXIST'),
      /Missing required environment variable: LIVEKIT_API_SECRET_DOES_NOT_EXIST/
    );
  });
});

describe('validateRecordingS3Config', () => {
  const requiredEnv = {
    LIVEKIT_URL: 'ws://localhost:7880',
    LIVEKIT_API_KEY: 'test-api-key',
    LIVEKIT_API_SECRET: 'test-api-secret',
    JWT_SECRET: 'test-jwt-secret',
    INTERNAL_SERVICE_TOKEN: 'test-internal-token',
    RECORDING_S3_ENDPOINT: 'http://127.0.0.1:8333',
    RECORDING_S3_BUCKET: 'olympiad-recordings',
    RECORDING_S3_ACCESS_KEY: 'test-access-key',
    RECORDING_S3_SECRET_KEY: 'test-secret-key',
    RECORDING_S3_REGION: 'us-east-1',
  };

  function setEnv(vars: Record<string, string>): void {
    for (const [key, value] of Object.entries(vars)) {
      process.env[key] = value;
    }
  }

  function clearEnv(vars: Record<string, string>): void {
    for (const key of Object.keys(vars)) {
      delete process.env[key];
    }
  }

  async function importValidateModule() {
    const mod = await import('./config/env.js');
    return mod.validateRecordingS3Config;
  }

  test('returns valid config for complete recording S3 configuration', async () => {
    setEnv(requiredEnv);
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, true);
      if (result.valid) {
        assert.strictEqual(result.config.endpoint, 'http://127.0.0.1:8333');
        assert.strictEqual(result.config.bucket, 'olympiad-recordings');
        assert.strictEqual(result.config.accessKey, 'test-access-key');
        assert.strictEqual(result.config.secretKey, 'test-secret-key');
        assert.strictEqual(result.config.region, 'us-east-1');
        assert.strictEqual(result.config.forcePathStyle, true);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when RECORDING_S3_ENDPOINT is missing', async () => {
    clearEnv(requiredEnv);
    setEnv({ ...requiredEnv, RECORDING_S3_ENDPOINT: '' });
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_ENDPOINT/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when RECORDING_S3_BUCKET is missing', async () => {
    setEnv(requiredEnv);
    delete process.env.RECORDING_S3_BUCKET;
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_BUCKET/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when RECORDING_S3_ACCESS_KEY is missing', async () => {
    setEnv(requiredEnv);
    delete process.env.RECORDING_S3_ACCESS_KEY;
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_ACCESS_KEY/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when RECORDING_S3_SECRET_KEY is missing', async () => {
    setEnv(requiredEnv);
    delete process.env.RECORDING_S3_SECRET_KEY;
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_SECRET_KEY/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when RECORDING_S3_REGION is missing', async () => {
    setEnv(requiredEnv);
    delete process.env.RECORDING_S3_REGION;
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_REGION/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when access key provided without secret key', async () => {
    setEnv({ ...requiredEnv, RECORDING_S3_SECRET_KEY: '' });
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_SECRET_KEY/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when secret key provided without access key', async () => {
    setEnv({ ...requiredEnv, RECORDING_S3_ACCESS_KEY: '' });
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_ACCESS_KEY/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when endpoint is not a valid URL', async () => {
    setEnv({ ...requiredEnv, RECORDING_S3_ENDPOINT: 'not-a-url' });
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_ENDPOINT/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when endpoint uses unsupported protocol', async () => {
    setEnv({ ...requiredEnv, RECORDING_S3_ENDPOINT: 'ftp://127.0.0.1:8333' });
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_ENDPOINT/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when bucket name has uppercase', async () => {
    setEnv({ ...requiredEnv, RECORDING_S3_BUCKET: 'Olympiad-Recordings' });
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_BUCKET/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns invalid when forcePathStyle is not boolean', async () => {
    setEnv({ ...requiredEnv, RECORDING_S3_FORCE_PATH_STYLE: 'yes' });
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, false);
      if (!result.valid) {
        assert.match(result.error, /RECORDING_S3_FORCE_PATH_STYLE/);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('defaults forcePathStyle to true when not set', async () => {
    setEnv(requiredEnv);
    delete process.env.RECORDING_S3_FORCE_PATH_STYLE;
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, true);
      if (result.valid) {
        assert.strictEqual(result.config.forcePathStyle, true);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });

  test('returns valid when forcePathStyle is explicitly false', async () => {
    setEnv({ ...requiredEnv, RECORDING_S3_FORCE_PATH_STYLE: 'false' });
    try {
      const validateRecordingS3Config = await importValidateModule();
      const result = validateRecordingS3Config();
      assert.strictEqual(result.valid, true);
      if (result.valid) {
        assert.strictEqual(result.config.forcePathStyle, false);
      }
    } finally {
      clearEnv(requiredEnv);
    }
  });
});
