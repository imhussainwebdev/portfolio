import "server-only";
import { GridFSBucket, MongoClient, type Db } from "mongodb";

declare global {
  var __portfolioMongoClientPromise: Promise<MongoClient> | undefined;
  var __portfolioMongoClientUri: string | undefined;
}

const DEFAULT_DB_NAME = "portfolio";
const PLACEHOLDER_RE = /<(?:USERNAME|PASSWORD|DB_PASSWORD|CLUSTER)>/i;
const DB_NAME_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export function getMongoUri(): string | null {
  let raw = process.env.MONGODB_URI?.trim() ?? "";
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  if (!raw) return null;
  // Ignore unedited template placeholders
  if (PLACEHOLDER_RE.test(raw)) {
    return null;
  }
  if (!raw.startsWith("mongodb://") && !raw.startsWith("mongodb+srv://")) {
    return null;
  }
  return raw;
}

export function isMongoConfigured(): boolean {
  return getMongoUri() !== null;
}

function extractDbNameFromUri(uri: string): string | null {
  try {
    // URL parser supports mongodb:// and mongodb+srv:// cleanly for pathname extraction
    const parsed = new URL(uri);
    const dbPart = decodeURIComponent(parsed.pathname.replace(/^\/+/, "").split("/")[0] ?? "").trim();
    if (dbPart && DB_NAME_RE.test(dbPart)) {
      return dbPart;
    }
  } catch {
    // Fallback regex for multi-host mongodb:// URIs where URL() may throw
    const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?#]+)/i);
    const dbPart = match?.[1] ? decodeURIComponent(match[1]).trim() : "";
    if (dbPart && DB_NAME_RE.test(dbPart)) {
      return dbPart;
    }
  }
  return null;
}

export function getMongoDbName(): string {
  const explicit = process.env.MONGODB_DB?.trim();
  if (explicit && DB_NAME_RE.test(explicit)) {
    return explicit;
  }
  const uri = getMongoUri();
  if (uri) {
    const fromUri = extractDbNameFromUri(uri);
    if (fromUri) return fromUri;
  }
  return DEFAULT_DB_NAME;
}

export async function getMongoClient(): Promise<MongoClient> {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  // Reconnect if MONGODB_URI changed across hot reloads / env edits
  if (
    !globalThis.__portfolioMongoClientPromise ||
    globalThis.__portfolioMongoClientUri !== uri
  ) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    globalThis.__portfolioMongoClientUri = uri;
    globalThis.__portfolioMongoClientPromise = client.connect().catch((err) => {
      globalThis.__portfolioMongoClientPromise = undefined;
      globalThis.__portfolioMongoClientUri = undefined;
      const safeMsg = err instanceof Error ? err.message : "Unknown connection error";
      console.error("[MongoDB] Connection failed:", safeMsg);
      throw err;
    });
  }

  return globalThis.__portfolioMongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(getMongoDbName());
}

export async function getMediaBucket(): Promise<GridFSBucket> {
  const db = await getMongoDb();
  return new GridFSBucket(db, { bucketName: "media" });
}
