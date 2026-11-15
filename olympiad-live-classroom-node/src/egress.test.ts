import { strict as assert } from 'node:assert';
import { test, describe } from 'node:test';
import { EgressClient, EgressStatus, EgressInfo, EncodedFileOutput, EncodedFileType, S3Upload } from 'livekit-server-sdk';

process.env.LIVEKIT_URL = 'ws://localhost:7880';
process.env.LIVEKIT_API_KEY = 'test-api-key';
process.env.LIVEKIT_API_SECRET = 'test-api-secret';

function makeEgressInfo(overrides: Partial<EgressInfo> = {}): EgressInfo {
  return {
    egressId: 'egress-mock-1',
    roomId: 'room-1',
    roomName: 'room-1',
    sourceType: 1,
    status: EgressStatus.EGRESS_STARTING,
    startedAt: 0n,
    endedAt: 0n,
    updatedAt: 0n,
    request: { case: undefined },
    streamResults: [],
    fileResults: [],
    segmentResults: [],
    imageResults: [],
    error: '',
    errorCode: 0,
    ...overrides,
  } as unknown as EgressInfo;
}

const TEST_S3_CONFIG = {
  endpoint: 'http://127.0.0.1:8333',
  bucket: 'olympiad-recordings',
  accessKey: 'test-access-key',
  secretKey: 'test-secret-key',
  region: 'us-east-1',
  forcePathStyle: true,
};

class MockEgressClient {
  startRoomCompositeEgress: (roomName: string, output: unknown) => Promise<EgressInfo>;
  stopEgress: (egressId: string) => Promise<EgressInfo>;
  listEgress: (options?: unknown) => Promise<EgressInfo[]>;

  constructor() {
    this.startRoomCompositeEgress = async () => makeEgressInfo();
    this.stopEgress = async (egressId: string) => makeEgressInfo({ egressId });
    this.listEgress = async () => [];
  }
}

async function importEgressModule() {
  return await import('./egress.js');
}

async function importBuildObjectKey() {
  const { buildObjectKey } = await import('./egress.js');
  return buildObjectKey;
}

describe('EgressService', () => {
  test('startRoomCompositeEgress calls SDK and returns result', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let receivedRoomName = '';
    let receivedOutput: unknown = null;
    client.startRoomCompositeEgress = async (roomName: string, output: unknown) => {
      receivedRoomName = roomName;
      receivedOutput = output;
      return makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    const result = await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    assert.strictEqual(receivedRoomName, 'room-1');
    assert.strictEqual(result.egressId, 'egress-123');
    assert.strictEqual(result.status, 'STARTING');
    assert.strictEqual(result.roomName, 'room-1');
    assert.ok(receivedOutput !== null);
  });

  test('startRoomCompositeEgress throws when S3 config is missing', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    const service = new EgressService(client as unknown as EgressClient, null);

    await assert.rejects(
      service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1'),
      /S3 output configuration is required/
    );
  });

  test('startRoomCompositeEgress throws on duplicate class', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    client.startRoomCompositeEgress = async () => makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    await assert.rejects(
      service.startRoomCompositeEgress('rec-2', 'class-1', 'room-1'),
      /already has an active Egress job/
    );
  });

  test('startRoomCompositeEgress throws on SDK error', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    client.startRoomCompositeEgress = async () => {
      throw new Error('LiveKit API error');
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await assert.rejects(
      service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1'),
      /LiveKit Egress start failed/
    );
  });

  test('stopEgress calls SDK and returns result', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    client.startRoomCompositeEgress = async () => makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    client.stopEgress = async (egressId: string) => {
      assert.strictEqual(egressId, 'egress-123');
      return makeEgressInfo({ egressId, status: EgressStatus.EGRESS_COMPLETE });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');
    const result = await service.stopEgress('rec-1', 'egress-123');

    assert.strictEqual(result.egressId, 'egress-123');
    assert.strictEqual(result.status, 'COMPLETED');
  });

  test('stopEgress throws when job not found', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await assert.rejects(
      service.stopEgress('rec-1', 'nonexistent-egress'),
      /No Egress job found/
    );
  });

  test('stopEgress returns already-terminal status without calling SDK', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let stopCalled = false;
    client.stopEgress = async () => {
      stopCalled = true;
      throw new Error('should not be called');
    };
    client.startRoomCompositeEgress = async () => makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_COMPLETE });
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');
    const result = await service.stopEgress('rec-1', 'egress-123');

    assert.strictEqual(stopCalled, false);
    assert.strictEqual(result.status, 'COMPLETED');
  });

  test('getJobByEgressId and getJobByClassId return correct jobs', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    client.startRoomCompositeEgress = async () => makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_ACTIVE });
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const byEgressId = service.getJobByEgressId('egress-123');
    assert.ok(byEgressId);
    assert.strictEqual(byEgressId!.classId, 'class-1');
    assert.strictEqual(byEgressId!.recordingId, 'rec-1');

    const byClassId = service.getJobByClassId('class-1');
    assert.ok(byClassId);
    assert.strictEqual(byClassId!.egressId, 'egress-123');

    assert.strictEqual(service.getJobByEgressId('nonexistent'), undefined);
    assert.strictEqual(service.getJobByClassId('nonexistent'), undefined);
  });

  test('getAllJobs returns all registered jobs', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let counter = 0;
    client.startRoomCompositeEgress = async (roomName: string) => {
      counter++;
      return makeEgressInfo({ egressId: `egress-${counter}`, roomName, status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');
    await service.startRoomCompositeEgress('rec-2', 'class-2', 'room-2');

    const jobs = service.getAllJobs();
    assert.strictEqual(jobs.length, 2);
  });

  test('removeJob removes job from both maps', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    client.startRoomCompositeEgress = async () => makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    assert.ok(service.getJobByEgressId('egress-123'));
    assert.ok(service.getJobByClassId('class-1'));

    const removed = service.removeJob('egress-123');
    assert.strictEqual(removed, true);
    assert.strictEqual(service.getJobByEgressId('egress-123'), undefined);
    assert.strictEqual(service.getJobByClassId('class-1'), undefined);

    const notRemoved = service.removeJob('nonexistent');
    assert.strictEqual(notRemoved, false);
  });

  test('mapEgressStatusToJava maps all statuses', async () => {
    const { mapEgressStatusToJava } = await importEgressModule();

    assert.strictEqual(mapEgressStatusToJava(EgressStatus.EGRESS_STARTING), 'STARTING');
    assert.strictEqual(mapEgressStatusToJava(EgressStatus.EGRESS_ACTIVE), 'ACTIVE');
    assert.strictEqual(mapEgressStatusToJava(EgressStatus.EGRESS_ENDING), 'STOPPING');
    assert.strictEqual(mapEgressStatusToJava(EgressStatus.EGRESS_COMPLETE), 'COMPLETED');
    assert.strictEqual(mapEgressStatusToJava(EgressStatus.EGRESS_FAILED), 'FAILED');
    assert.strictEqual(mapEgressStatusToJava(EgressStatus.EGRESS_ABORTED), 'FAILED');
    assert.strictEqual(mapEgressStatusToJava(EgressStatus.EGRESS_LIMIT_REACHED), 'FAILED');
  });

  test('buildObjectKey generates correct structure', async () => {
    const buildObjectKey = await importBuildObjectKey();
    const key = buildObjectKey('class-123', 'rec-456');
    assert.strictEqual(key, 'recordings/class-123/rec-456/recording.mp4');
  });

  test('buildObjectKey uses actual recordingId not classId', async () => {
    const buildObjectKey = await importBuildObjectKey();
    const key = buildObjectKey('class-abc', 'rec-xyz');
    assert.strictEqual(key, 'recordings/class-abc/rec-xyz/recording.mp4');
    assert.notStrictEqual(key, 'recordings/class-abc/class-abc/recording.mp4');
  });

  test('buildObjectKey produces unique keys for different recordings', async () => {
    const buildObjectKey = await importBuildObjectKey();
    const key1 = buildObjectKey('class-1', 'rec-1');
    const key2 = buildObjectKey('class-1', 'rec-2');
    const key3 = buildObjectKey('class-2', 'rec-1');
    assert.notStrictEqual(key1, key2);
    assert.notStrictEqual(key1, key3);
    assert.notStrictEqual(key2, key3);
  });

  test('buildObjectKey rejects invalid classId', async () => {
    const buildObjectKey = await importBuildObjectKey();
    assert.throws(() => buildObjectKey('../../etc/passwd', 'rec-1'), /Invalid classId/);
    assert.throws(() => buildObjectKey('class with spaces', 'rec-1'), /Invalid classId/);
    assert.throws(() => buildObjectKey('', 'rec-1'), /Invalid classId/);
  });

  test('buildObjectKey rejects invalid recordingId', async () => {
    const buildObjectKey = await importBuildObjectKey();
    assert.throws(() => buildObjectKey('class-1', '../../../etc/passwd'), /Invalid recordingId/);
    assert.throws(() => buildObjectKey('class-1', 'rec with spaces'), /Invalid recordingId/);
    assert.throws(() => buildObjectKey('class-1', ''), /Invalid recordingId/);
  });

  test('buildObjectKey prevents path traversal', async () => {
    const buildObjectKey = await importBuildObjectKey();
    assert.throws(() => buildObjectKey('..', 'rec-1'), /Invalid classId/);
    assert.throws(() => buildObjectKey('class-1', '..'), /Invalid recordingId/);
    assert.throws(() => buildObjectKey('.', 'rec-1'), /Invalid classId/);
  });

  test('startRoomCompositeEgress stores objectKey in job', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    client.startRoomCompositeEgress = async () => makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const job = service.getJobByEgressId('egress-123');
    assert.ok(job);
    assert.strictEqual(job!.objectKey, 'recordings/class-1/rec-1/recording.mp4');
    assert.strictEqual(job!.recordingId, 'rec-1');
    assert.strictEqual(job!.classId, 'class-1');
  });

  function extractS3Output(receivedOutput: unknown): {
    filepath: string;
    outputCase: string;
    s3Upload: S3Upload;
  } {
    const output = receivedOutput as { file: { filepath: string; output: { case: string; value: S3Upload } } };
    assert.ok(output?.file, 'encodedOutputs.file must be present');
    assert.ok(output.file.output, 'EncodedFileOutput.output must be present');
    assert.ok(output.file.output.value instanceof S3Upload, 'S3 output value must be an S3Upload');
    assert.ok(output.file instanceof EncodedFileOutput, 'file must be an EncodedFileOutput');
    return {
      filepath: output.file.filepath,
      outputCase: output.file.output.case,
      s3Upload: output.file.output.value,
    };
  }

  test('startRoomCompositeEgress builds S3 output with case s3', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let receivedOutput: unknown = null;
    client.startRoomCompositeEgress = async (_roomName: string, output: unknown) => {
      receivedOutput = output;
      return makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const { outputCase } = extractS3Output(receivedOutput);
    assert.strictEqual(outputCase, 's3');
  });

  test('startRoomCompositeEgress uses configured S3 bucket', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let receivedOutput: unknown = null;
    client.startRoomCompositeEgress = async (_roomName: string, output: unknown) => {
      receivedOutput = output;
      return makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const { s3Upload } = extractS3Output(receivedOutput);
    assert.strictEqual(s3Upload.bucket, TEST_S3_CONFIG.bucket);
    assert.strictEqual(s3Upload.bucket, 'olympiad-recordings');
  });

  test('startRoomCompositeEgress uses configured S3 endpoint', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let receivedOutput: unknown = null;
    client.startRoomCompositeEgress = async (_roomName: string, output: unknown) => {
      receivedOutput = output;
      return makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const { s3Upload } = extractS3Output(receivedOutput);
    assert.strictEqual(s3Upload.endpoint, TEST_S3_CONFIG.endpoint);
  });

  test('startRoomCompositeEgress uses configured S3 region', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let receivedOutput: unknown = null;
    client.startRoomCompositeEgress = async (_roomName: string, output: unknown) => {
      receivedOutput = output;
      return makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const { s3Upload } = extractS3Output(receivedOutput);
    assert.strictEqual(s3Upload.region, TEST_S3_CONFIG.region);
  });

  test('startRoomCompositeEgress enables forcePathStyle', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let receivedOutput: unknown = null;
    client.startRoomCompositeEgress = async (_roomName: string, output: unknown) => {
      receivedOutput = output;
      return makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const { s3Upload } = extractS3Output(receivedOutput);
    assert.strictEqual(s3Upload.forcePathStyle, true);
  });

  test('startRoomCompositeEgress object key uses actual recordingId', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let receivedOutput: unknown = null;
    client.startRoomCompositeEgress = async (_roomName: string, output: unknown) => {
      receivedOutput = output;
      return makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const { filepath } = extractS3Output(receivedOutput);
    assert.strictEqual(filepath, 'recordings/class-1/rec-1/recording.mp4');
    assert.notStrictEqual(filepath, 'recordings/class-1/class-1/recording.mp4');
  });

  test('startRoomCompositeEgress generates no local filesystem fallback', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let receivedOutput: unknown = null;
    client.startRoomCompositeEgress = async (_roomName: string, output: unknown) => {
      receivedOutput = output;
      return makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const { outputCase } = extractS3Output(receivedOutput);
    assert.strictEqual(outputCase, 's3');
    assert.notStrictEqual(outputCase, undefined);
    assert.notStrictEqual(outputCase, 'file');
    assert.notStrictEqual(outputCase, 'direct');
  });

  test('startRoomCompositeEgress receives the configured S3 output', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    let receivedOutput: unknown = null;
    client.startRoomCompositeEgress = async (_roomName: string, output: unknown) => {
      receivedOutput = output;
      return makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_STARTING });
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');

    const { s3Upload } = extractS3Output(receivedOutput);
    assert.strictEqual(s3Upload.accessKey, TEST_S3_CONFIG.accessKey);
    assert.strictEqual(s3Upload.secret, TEST_S3_CONFIG.secretKey);
    assert.strictEqual(s3Upload.endpoint, TEST_S3_CONFIG.endpoint);
    assert.strictEqual(s3Upload.bucket, TEST_S3_CONFIG.bucket);
    assert.strictEqual(s3Upload.region, TEST_S3_CONFIG.region);
    assert.strictEqual(s3Upload.forcePathStyle, true);
  });

  test('startRoomCompositeEgress propagates Egress failures', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    client.startRoomCompositeEgress = async () => {
      throw new Error('LiveKit API error');
    };
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await assert.rejects(
      service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1'),
      /LiveKit Egress start failed/
    );
  });

  test('stopEgress distinguishes completion from stop acknowledgement', async () => {
    const { EgressService } = await importEgressModule();
    const client = new MockEgressClient();
    client.startRoomCompositeEgress = async () => makeEgressInfo({ egressId: 'egress-123', status: EgressStatus.EGRESS_ACTIVE });
    client.stopEgress = async (egressId: string) => makeEgressInfo({ egressId, status: EgressStatus.EGRESS_ENDING });
    const service = new EgressService(client as unknown as EgressClient, TEST_S3_CONFIG);

    await service.startRoomCompositeEgress('rec-1', 'class-1', 'room-1');
    const result = await service.stopEgress('rec-1', 'egress-123');

    // A stop acknowledgement (EGRESS_ENDING) is not yet COMPLETED; the upload
    // finalizes only when EGRESS_COMPLETE is observed via polling/callback.
    assert.strictEqual(result.status, 'STOPPING');
    assert.notStrictEqual(result.status, 'COMPLETED');
  });
});
