import {
  EgressClient,
  EgressInfo,
  EgressStatus,
  EncodedFileOutput,
  EncodedFileType,
  EncodedOutputs,
  S3Upload,
  StorageConfig,
} from 'livekit-server-sdk';
import {
  config,
  RecordingS3Config,
  validateRecordingS3Config,
} from './config/env.js';

export type JavaRecordingStatus = 'STARTING' | 'ACTIVE' | 'STOPPING' | 'COMPLETED' | 'FAILED';

export interface EgressJob {
  egressId: string;
  classId: string;
  recordingId: string;
  roomName: string;
  objectKey: string;
  status: JavaRecordingStatus;
  startedAt: Date;
  endedAt?: Date;
  failureReason?: string;
  fileName?: string;
  contentType?: string;
  fileSizeBytes?: number;
  durationSeconds?: number;
}

export interface StartEgressResult {
  egressId: string;
  status: JavaRecordingStatus;
  roomName: string;
  objectKey: string;
}

export interface StopEgressResult {
  egressId: string;
  status: JavaRecordingStatus;
}

export interface S3OutputConfig {
  endpoint: string;
  bucket: string;
  accessKey: string;
  secretKey: string;
  region: string;
  forcePathStyle: boolean;
}

export function mapEgressStatusToJava(status: EgressStatus): JavaRecordingStatus {
  switch (status) {
    case EgressStatus.EGRESS_STARTING:
      return 'STARTING';
    case EgressStatus.EGRESS_ACTIVE:
      return 'ACTIVE';
    case EgressStatus.EGRESS_ENDING:
      return 'STOPPING';
    case EgressStatus.EGRESS_COMPLETE:
      return 'COMPLETED';
    case EgressStatus.EGRESS_FAILED:
    case EgressStatus.EGRESS_ABORTED:
    case EgressStatus.EGRESS_LIMIT_REACHED:
      return 'FAILED';
    default:
      return 'FAILED';
  }
}

function isSafeIdentifier(value: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(value);
}

export function buildObjectKey(classId: string, recordingId: string): string {
  if (!isSafeIdentifier(classId)) {
    throw new Error(`Invalid classId for object key: ${classId}`);
  }
  if (!isSafeIdentifier(recordingId)) {
    throw new Error(`Invalid recordingId for object key: ${recordingId}`);
  }

  return `recordings/${classId}/${recordingId}/recording.mp4`;
}

function logRecordingS3Diagnostic(s3Config: RecordingS3Config | null): void {
  if (s3Config === null) {
    console.log(
      '[Egress] Recording S3 output configuration is missing; S3 output is disabled. Recording start will return 503 until RECORDING_S3_ENDPOINT, RECORDING_S3_BUCKET, RECORDING_S3_ACCESS_KEY, RECORDING_S3_SECRET_KEY and RECORDING_S3_REGION are configured.'
    );
    return;
  }

  let hostname: string;
  let port: string | undefined;
  try {
    const url = new URL(s3Config.endpoint);
    hostname = url.hostname;
    port = url.port;
  } catch {
    hostname = s3Config.endpoint;
    port = undefined;
  }

  console.log('[Egress] Recording S3 output configured:', {
    endpoint: s3Config.endpoint,
    hostname,
    port,
    bucket: s3Config.bucket,
    region: s3Config.region,
    forcePathStyle: s3Config.forcePathStyle,
    outputType: 's3',
  });
}

function validateRecordingS3ConfigForEgress(): RecordingS3Config | null {
  const result = validateRecordingS3Config();

  if (!result.valid) {
    return null;
  }

  return result.config;
}

function buildS3Upload(
  s3Config: RecordingS3Config
): S3Upload {
  return new S3Upload({
    accessKey: s3Config.accessKey,
    secret: s3Config.secretKey,
    region: s3Config.region,
    endpoint: s3Config.endpoint,
    bucket: s3Config.bucket,
    forcePathStyle: s3Config.forcePathStyle,
  });
}


function buildEncodedFileOutput(
  classId: string,
  recordingId: string,
  s3Config: RecordingS3Config | null
): EncodedFileOutput | null {
  if (s3Config === null) {
    return null;
  }

  const objectKey = buildObjectKey(classId, recordingId);

  const s3Upload = buildS3Upload(s3Config);

  return new EncodedFileOutput({
    fileType: EncodedFileType.MP4,
    filepath: objectKey,
    disableManifest: false,
    output: {
      case: 's3',
      value: s3Upload,
    },
  });
}

export class EgressService {
  private readonly egressClient: EgressClient;
  private readonly jobsByEgressId: Map<string, EgressJob>;
  private readonly jobsByClassId: Map<string, EgressJob>;
  private readonly s3Config: RecordingS3Config | null;

  constructor(egressClient: EgressClient, s3Config?: RecordingS3Config | null) {
    this.egressClient = egressClient;
    this.jobsByEgressId = new Map();
    this.jobsByClassId = new Map();
    this.s3Config = s3Config === undefined ? validateRecordingS3ConfigForEgress() : s3Config;
  }

  async startRoomCompositeEgress(
    recordingId: string,
    classId: string,
    roomName: string
  ): Promise<StartEgressResult> {
    const existingByClass = this.jobsByClassId.get(classId);
    if (existingByClass) {
      throw new Error(`Class ${classId} already has an active Egress job: ${existingByClass.egressId}`);
    }

    const encodedFileOutput = buildEncodedFileOutput(
      classId,
      recordingId,
      this.s3Config
    );

    if (encodedFileOutput === null) {
      throw new Error(
        'Recording S3 output configuration is required to start recording. Set RECORDING_S3_ENDPOINT, RECORDING_S3_BUCKET, RECORDING_S3_ACCESS_KEY, RECORDING_S3_SECRET_KEY, RECORDING_S3_REGION.'
      );
    }

    const objectKey = buildObjectKey(classId, recordingId);

    const encodedOutputs: EncodedOutputs = { file: encodedFileOutput };

    let egressInfo: EgressInfo;
    try {
      egressInfo = await this.egressClient.startRoomCompositeEgress(
        roomName,
        encodedOutputs
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`LiveKit Egress start failed: ${message}`);
    }

    const job: EgressJob = {
      egressId: egressInfo.egressId,
      classId,
      recordingId,
      roomName,
      objectKey,
      status: mapEgressStatusToJava(egressInfo.status),
      startedAt: new Date(),
    };

    this.jobsByEgressId.set(egressInfo.egressId, job);
    this.jobsByClassId.set(classId, job);

    return {
      egressId: egressInfo.egressId,
      status: job.status,
      roomName,
      objectKey,
    };
  }

  async stopEgress(recordingId: string, egressId: string): Promise<StopEgressResult> {
    const job = this.jobsByEgressId.get(egressId);
    if (!job) {
      throw new Error(`No Egress job found for Egress ID ${egressId}`);
    }

    if (job.status === 'COMPLETED' || job.status === 'FAILED') {
      return {
        egressId: job.egressId,
        status: job.status,
      };
    }

    let egressInfo: EgressInfo;
    try {
      egressInfo = await this.egressClient.stopEgress(egressId);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`LiveKit Egress stop failed: ${message}`);
    }

    job.status = mapEgressStatusToJava(egressInfo.status);
    job.endedAt = new Date();

    return {
      egressId: egressInfo.egressId,
      status: job.status,
    };
  }

  async listEgress(): Promise<EgressInfo[]> {
    return this.egressClient.listEgress();
  }

  getJobByEgressId(egressId: string): EgressJob | undefined {
    return this.jobsByEgressId.get(egressId);
  }

  getJobByClassId(classId: string): EgressJob | undefined {
    return this.jobsByClassId.get(classId);
  }

  registerJob(
    egressId: string,
    classId: string,
    recordingId: string,
    roomName: string
  ): void {
    const objectKey = buildObjectKey(classId, recordingId);
    this.jobsByEgressId.set(egressId, {
      egressId,
      classId,
      recordingId,
      roomName,
      objectKey,
      status: 'STARTING',
      startedAt: new Date(),
    });
    this.jobsByClassId.set(classId, this.jobsByEgressId.get(egressId)!);
  }

  updateJob(
    egressId: string,
    updates: Partial<Pick<EgressJob, 'status' | 'endedAt' | 'failureReason' | 'fileName' | 'contentType' | 'fileSizeBytes' | 'durationSeconds'>>
  ): EgressJob | undefined {
    const job = this.jobsByEgressId.get(egressId);
    if (!job) {
      return undefined;
    }

    Object.assign(job, updates);
    return job;
  }

  removeJob(egressId: string): boolean {
    const job = this.jobsByEgressId.get(egressId);
    if (!job) {
      return false;
    }

    this.jobsByClassId.delete(job.classId);
    return this.jobsByEgressId.delete(egressId);
  }

  getAllJobs(): EgressJob[] {
    return Array.from(this.jobsByEgressId.values());
  }
}

export function createEgressService(): EgressService {
  const egressClient = new EgressClient(
    config.livekitUrl,
    config.livekitApiKey,
    config.livekitApiSecret,
    { requestTimeout: 30 }
  );
  const s3Config = validateRecordingS3ConfigForEgress();
  logRecordingS3Diagnostic(s3Config);
  return new EgressService(egressClient, s3Config);
}
