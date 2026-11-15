import 'dotenv/config';

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function getPort(): number {
  const port = Number(process.env.NODE_PORT ?? 8091);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid NODE_PORT: ${process.env.NODE_PORT}`);
  }

  return port;
}

function getAllowedOrigins(): string[] {
  return (process.env.CORS_ALLOWED_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const jwtSecretEncoding = (
  process.env.JWT_SECRET_ENCODING ?? 'base64'
).trim().toLowerCase();

if (!['base64', 'utf8'].includes(jwtSecretEncoding)) {
  throw new Error(
    'JWT_SECRET_ENCODING must be either "base64" or "utf8"'
  );
}

export interface RecordingS3Config {
  endpoint: string;
  bucket: string;
  accessKey: string;
  secretKey: string;
  region: string;
  forcePathStyle: boolean;
}

export interface RecordingS3ValidationError {
  valid: false;
  error: string;
}

export interface RecordingS3ValidationResult {
  valid: true;
  config: RecordingS3Config;
}

type RecordingS3ValidationOutcome =
  | RecordingS3ValidationError
  | RecordingS3ValidationResult;

function isNonEmptyString(value: string | undefined): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function validateEndpointUrl(endpoint: string): void {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error(`Invalid RECORDING_S3_ENDPOINT: ${endpoint}`);
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(
      `RECORDING_S3_ENDPOINT must use http or https protocol: ${endpoint}`
    );
  }

  if (!url.hostname || url.hostname === '') {
    throw new Error(
      `Invalid RECORDING_S3_ENDPOINT: missing hostname: ${endpoint}`
    );
  }

  if (!endpoint.includes('://')) {
    throw new Error(
      `Invalid RECORDING_S3_ENDPOINT: missing scheme: ${endpoint}`
    );
  }
}

function validateBucketName(bucket: string): void {
  if (bucket.length < 3 || bucket.length > 63) {
    throw new Error(
      `RECORDING_S3_BUCKET must be between 3 and 63 characters: ${bucket}`
    );
  }

  if (!/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(bucket)) {
    throw new Error(
      `RECORDING_S3_BUCKET must contain only lowercase letters, numbers, dots, and hyphens: ${bucket}`
    );
  }

  if (bucket.includes('..')) {
    throw new Error(
      `RECORDING_S3_BUCKET must not contain consecutive dots: ${bucket}`
    );
  }

  if (bucket.startsWith('-') || bucket.endsWith('-')) {
    throw new Error(
      `RECORDING_S3_BUCKET must not start or end with a hyphen: ${bucket}`
    );
  }
}

function validateForcePathStyle(value: string | undefined): boolean {
  if (!isNonEmptyString(value)) {
    return true;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized !== 'true' && normalized !== 'false') {
    throw new Error(
      `RECORDING_S3_FORCE_PATH_STYLE must be "true" or "false": ${value}`
    );
  }

  return normalized === 'true';
}

export function validateRecordingS3Config(): RecordingS3ValidationOutcome {
  const endpoint = process.env.RECORDING_S3_ENDPOINT?.trim();
  const bucket = process.env.RECORDING_S3_BUCKET?.trim();
  const accessKey = process.env.RECORDING_S3_ACCESS_KEY?.trim();
  const secretKey = process.env.RECORDING_S3_SECRET_KEY?.trim();
  const region = process.env.RECORDING_S3_REGION?.trim();

  const missing: string[] = [];

  if (!isNonEmptyString(endpoint)) {
    missing.push('RECORDING_S3_ENDPOINT');
  }
  if (!isNonEmptyString(bucket)) {
    missing.push('RECORDING_S3_BUCKET');
  }
  if (!isNonEmptyString(accessKey)) {
    missing.push('RECORDING_S3_ACCESS_KEY');
  }
  if (!isNonEmptyString(secretKey)) {
    missing.push('RECORDING_S3_SECRET_KEY');
  }
  if (!isNonEmptyString(region)) {
    missing.push('RECORDING_S3_REGION');
  }

  if (missing.length > 0) {
    return {
      valid: false,
      error: `Missing required recording S3 configuration: ${missing.join(', ')}`,
    };
  }

  try {
    validateEndpointUrl(endpoint!);
    validateBucketName(bucket!);
    validateForcePathStyle(process.env.RECORDING_S3_FORCE_PATH_STYLE);
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  return {
    valid: true,
    config: {
      endpoint: endpoint!,
      bucket: bucket!,
      accessKey: accessKey!,
      secretKey: secretKey!,
      region: region!,
      forcePathStyle: validateForcePathStyle(
        process.env.RECORDING_S3_FORCE_PATH_STYLE
      ),
    },
  };
}

interface AppConfig {
  port: number;
  jwtSecret: string;
  jwtSecretEncoding: 'base64' | 'utf8';
  allowedOrigins: string[];
  internalToken: string;
  livekitUrl: string;
  livekitApiKey: string;
  livekitApiSecret: string;
  javaCallbackBaseUrl: string;
  recordingS3Endpoint: string | undefined;
  recordingS3Bucket: string | undefined;
  recordingS3AccessKey: string | undefined;
  recordingS3SecretKey: string | undefined;
  recordingS3Region: string | undefined;
  recordingS3ForcePathStyle: boolean;
}

export const config: AppConfig = {
  port: getPort(),

  jwtSecret: getRequiredEnv('JWT_SECRET'),

  jwtSecretEncoding: jwtSecretEncoding as 'base64' | 'utf8',

  allowedOrigins: getAllowedOrigins(),

  internalToken: getRequiredEnv('INTERNAL_SERVICE_TOKEN'),

  livekitUrl: getRequiredEnv('LIVEKIT_URL'),

  livekitApiKey: getRequiredEnv('LIVEKIT_API_KEY'),

  livekitApiSecret: getRequiredEnv('LIVEKIT_API_SECRET'),

  javaCallbackBaseUrl: (process.env.JAVA_CALLBACK_BASE_URL ?? 'http://localhost:8084').trim(),

  recordingS3Endpoint: process.env.RECORDING_S3_ENDPOINT?.trim() ?? undefined,

  recordingS3Bucket: process.env.RECORDING_S3_BUCKET?.trim() ?? undefined,

  recordingS3AccessKey: process.env.RECORDING_S3_ACCESS_KEY?.trim() ?? undefined,

  recordingS3SecretKey: process.env.RECORDING_S3_SECRET_KEY?.trim() ?? undefined,

  recordingS3Region: process.env.RECORDING_S3_REGION?.trim() ?? undefined,

  recordingS3ForcePathStyle: (() => {
    const v = process.env.RECORDING_S3_FORCE_PATH_STYLE?.trim().toLowerCase();
    return v === 'true';
  })(),
};
