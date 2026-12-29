import "server-only";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  PROJECT_CATEGORIES,
  WEB_PROJECTS,
  type ProjectCategory,
  type WebProject,
} from "@/data/portfolio";
import { getMongoDb, isMongoConfigured } from "@/lib/mongo";
import {
  DEFAULT_CV_DATA,
  DEFAULT_SITE_SETTINGS,
  type AdminMessage,
  type SiteSettings,
  type StoredAdminAccount,
} from "@/lib/types";

const DB_DIR = path.resolve(process.cwd(), "data", "db");
const PROJECTS_FILE = path.join(DB_DIR, "projects.json");
const CONTENT_FILE = path.join(DB_DIR, "content.json");
const MESSAGES_FILE = path.join(DB_DIR, "messages.json");
const ADMIN_FILE = path.join(DB_DIR, "admin.json");

export const UPLOADS_DIR = path.resolve(process.cwd(), "public", "uploads");
export const CV_DIR = path.resolve(process.cwd(), "public", "cv");

export interface ContentStore {
  categories: ProjectCategory[];
  settings: SiteSettings;
}

export interface PortfolioStore {
  projects: WebProject[];
  categories: ProjectCategory[];
  settings: SiteSettings;
}

interface MongoProjectDoc extends WebProject {
  _id: string;
}

interface MongoContentDoc extends ContentStore {
  _id: "site";
}

interface MongoMessageDoc extends AdminMessage {
  _id: string;
}

interface MongoAdminDoc extends StoredAdminAccount {
  _id: "primary";
}

let writeQueue: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic(filePath: string, data: unknown) {
  await ensureDir(path.dirname(filePath));
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmpPath, filePath);
}

export function safeHttpUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export function safeLocalAssetUrl(raw: unknown, allowedPrefix: string): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith(allowedPrefix) && !trimmed.includes("..")) {
    return trimmed;
  }
  return "";
}

export function resolveConfinedPath(baseDir: string, relativeName: string): string | null {
  const cleaned = path.basename(relativeName);
  if (!cleaned || cleaned === "." || cleaned === "..") return null;
  const resolved = path.resolve(baseDir, cleaned);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  return resolved;
}

export async function removePublicAsset(urlPath: string, baseDir: string, prefix: string) {
  if (!urlPath || !urlPath.startsWith(prefix)) return;
  const fileName = urlPath.slice(prefix.length);
  const fullPath = resolveConfinedPath(baseDir, fileName);
  if (!fullPath) return;
  try {
    await fs.unlink(fullPath);
  } catch {
    // Missing files are ignored during cleanup.
  }
}

function normalizeProject(input: Partial<WebProject>): WebProject {
  return {
    id:
      typeof input.id === "string" && input.id.trim()
        ? input.id.trim()
        : crypto.randomBytes(12).toString("hex"),
    name: typeof input.name === "string" ? input.name.trim().slice(0, 200) : "Project",
    title:
      typeof input.title === "string"
        ? input.title.trim().slice(0, 200)
        : "Untitled Project",
    description:
      typeof input.description === "string"
        ? input.description.trim().slice(0, 10000)
        : "",
    link: safeHttpUrl(input.link),
    tags: Array.isArray(input.tags)
      ? Array.from(new Set(input.tags.map((t) => String(t).trim()).filter(Boolean))).slice(
          0,
          20
        )
      : [],
    categoryId:
      typeof input.categoryId === "string" ? input.categoryId.trim().slice(0, 100) : "",
    image:
      safeLocalAssetUrl(input.image, "/api/media/") ||
      safeLocalAssetUrl(input.image, "/uploads/") ||
      safeLocalAssetUrl(input.image, "/images/") ||
      safeHttpUrl(input.image),
    video:
      safeLocalAssetUrl(input.video, "/api/media/") ||
      safeLocalAssetUrl(input.video, "/uploads/") ||
      safeHttpUrl(input.video),
    createdAt:
      typeof input.createdAt === "string" && input.createdAt.trim()
        ? input.createdAt.trim()
        : new Date().toISOString(),
  };
}

function mergeSettings(
  raw: Partial<SiteSettings> | undefined,
  projects: WebProject[]
): SiteSettings {
  const availableIds = new Set(projects.map((p) => p.id));
  const rawFeatured = Array.isArray(raw?.featuredIds)
    ? raw.featuredIds.filter((id): id is string => typeof id === "string" && availableIds.has(id))
    : DEFAULT_SITE_SETTINGS.featuredIds.filter((id) => availableIds.has(id));

  const cv = raw?.cvData;
  return {
    homeTitle:
      typeof raw?.homeTitle === "string" && raw.homeTitle.trim()
        ? raw.homeTitle.trim().slice(0, 200)
        : DEFAULT_SITE_SETTINGS.homeTitle,
    homeDescription:
      typeof raw?.homeDescription === "string" && raw.homeDescription.trim()
        ? raw.homeDescription.trim().slice(0, 500)
        : DEFAULT_SITE_SETTINGS.homeDescription,
    portfolioIntro:
      typeof raw?.portfolioIntro === "string" && raw.portfolioIntro.trim()
        ? raw.portfolioIntro.trim().slice(0, 500)
        : DEFAULT_SITE_SETTINGS.portfolioIntro,
    featuredIds: Array.from(new Set(rawFeatured)),
    cvPdfUrl:
      safeLocalAssetUrl(raw?.cvPdfUrl, "/api/media/") ||
      safeLocalAssetUrl(raw?.cvPdfUrl, "/cv/") ||
      DEFAULT_SITE_SETTINGS.cvPdfUrl,
    cvDownloadName:
      typeof raw?.cvDownloadName === "string" && raw.cvDownloadName.trim()
        ? raw.cvDownloadName.trim().replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 140)
        : DEFAULT_SITE_SETTINGS.cvDownloadName,
    cvData: {
      name:
        typeof cv?.name === "string" && cv.name.trim()
          ? cv.name.trim().slice(0, 120)
          : DEFAULT_CV_DATA.name,
      role:
        typeof cv?.role === "string" && cv.role.trim()
          ? cv.role.trim().slice(0, 160)
          : DEFAULT_CV_DATA.role,
      contact:
        Array.isArray(cv?.contact) && cv.contact.length
          ? cv.contact.map((v) => String(v).trim()).filter(Boolean).slice(0, 10)
          : DEFAULT_CV_DATA.contact,
      educationTitle:
        typeof cv?.educationTitle === "string" && cv.educationTitle.trim()
          ? cv.educationTitle.trim().slice(0, 160)
          : DEFAULT_CV_DATA.educationTitle,
      educationOrg:
        typeof cv?.educationOrg === "string" && cv.educationOrg.trim()
          ? cv.educationOrg.trim().slice(0, 160)
          : DEFAULT_CV_DATA.educationOrg,
      educationMeta:
        typeof cv?.educationMeta === "string" && cv.educationMeta.trim()
          ? cv.educationMeta.trim().slice(0, 160)
          : DEFAULT_CV_DATA.educationMeta,
      technicalSkills:
        Array.isArray(cv?.technicalSkills) && cv.technicalSkills.length
          ? cv.technicalSkills.map((v) => String(v).trim()).filter(Boolean).slice(0, 24)
          : DEFAULT_CV_DATA.technicalSkills,
      softSkills:
        Array.isArray(cv?.softSkills) && cv.softSkills.length
          ? cv.softSkills.map((v) => String(v).trim()).filter(Boolean).slice(0, 16)
          : DEFAULT_CV_DATA.softSkills,
      languages:
        Array.isArray(cv?.languages) && cv.languages.length
          ? cv.languages.map((v) => String(v).trim()).filter(Boolean).slice(0, 10)
          : DEFAULT_CV_DATA.languages,
      summary:
        typeof cv?.summary === "string" && cv.summary.trim()
          ? cv.summary.trim().slice(0, 2000)
          : DEFAULT_CV_DATA.summary,
      projects:
        Array.isArray(cv?.projects) && cv.projects.length
          ? cv.projects
              .map((p) => ({
                title: String(p?.title ?? "").trim().slice(0, 160),
                badge: String(p?.badge ?? "").trim().slice(0, 60),
                stack: String(p?.stack ?? "").trim().slice(0, 200),
                bullets: Array.isArray(p?.bullets)
                  ? p.bullets.map((b) => String(b).trim()).filter(Boolean).slice(0, 8)
                  : [],
              }))
              .filter((p) => p.title.length > 0)
              .slice(0, 12)
          : DEFAULT_CV_DATA.projects,
      trainingTitle:
        typeof cv?.trainingTitle === "string" && cv.trainingTitle.trim()
          ? cv.trainingTitle.trim().slice(0, 160)
          : DEFAULT_CV_DATA.trainingTitle,
      trainingOrg:
        typeof cv?.trainingOrg === "string" && cv.trainingOrg.trim()
          ? cv.trainingOrg.trim().slice(0, 200)
          : DEFAULT_CV_DATA.trainingOrg,
      trainingBullets:
        Array.isArray(cv?.trainingBullets) && cv.trainingBullets.length
          ? cv.trainingBullets.map((b) => String(b).trim()).filter(Boolean).slice(0, 8)
          : DEFAULT_CV_DATA.trainingBullets,
    },
  };
}

function normalizeCategories(raw: unknown): ProjectCategory[] {
  if (!Array.isArray(raw)) return PROJECT_CATEGORIES;
  return raw
    .filter((c) => c && typeof c.id === "string" && typeof c.name === "string")
    .map((c) => ({ id: c.id.trim(), name: c.name.trim().slice(0, 100) }))
    .filter((c) => c.id && c.name);
}

// ==================== PROJECTS ====================
export async function readProjects(): Promise<WebProject[]> {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const col = db.collection<MongoProjectDoc>("projects");
    const docs = await col.find({}).sort({ createdAt: 1 }).toArray();
    if (docs.length === 0) {
      const seedRows = await readJsonFile<WebProject[] | null>(PROJECTS_FILE, null);
      const source = Array.isArray(seedRows) && seedRows.length > 0 ? seedRows : WEB_PROJECTS;
      const normalized = source.map((p) => normalizeProject(p));
      if (normalized.length > 0) {
        await col.insertMany(
          normalized.map((p) => ({ ...p, _id: p.id })),
          { ordered: false }
        ).catch(() => {});
      }
      return normalized;
    }
    return docs.map((d) => normalizeProject(d));
  }

  const rows = await readJsonFile<WebProject[] | null>(PROJECTS_FILE, null);
  if (!Array.isArray(rows)) {
    const seeded = WEB_PROJECTS.map((p) => normalizeProject(p));
    await writeJsonAtomic(PROJECTS_FILE, seeded);
    return seeded;
  }
  return rows.map((p) => normalizeProject(p));
}

export async function writeProjects(projects: WebProject[]) {
  const normalized = projects.map((p) => normalizeProject(p));
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const col = db.collection<MongoProjectDoc>("projects");
    const keepIds = normalized.map((p) => p.id);
    if (keepIds.length === 0) {
      await col.deleteMany({});
      return;
    }
    await col.deleteMany({ _id: { $nin: keepIds } });
    await col.bulkWrite(
      normalized.map((project) => ({
        replaceOne: {
          filter: { _id: project.id },
          replacement: { ...project, _id: project.id },
          upsert: true,
        },
      }))
    );
    return;
  }

  return enqueueWrite(() => writeJsonAtomic(PROJECTS_FILE, normalized));
}

// ==================== CONTENT (CATEGORIES + SETTINGS) ====================
export async function readContent(existingProjects?: WebProject[]): Promise<ContentStore> {
  const projects = existingProjects ?? (await readProjects());

  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const col = db.collection<MongoContentDoc>("content");
    const doc = await col.findOne({ _id: "site" });
    if (!doc) {
      const seedRaw = await readJsonFile<Partial<ContentStore> | null>(CONTENT_FILE, null);
      const seeded: ContentStore = {
        categories: normalizeCategories(seedRaw?.categories),
        settings: mergeSettings(seedRaw?.settings ?? DEFAULT_SITE_SETTINGS, projects),
      };
      await col.replaceOne(
        { _id: "site" },
        { categories: seeded.categories, settings: seeded.settings },
        { upsert: true }
      );
      return seeded;
    }
    return {
      categories: normalizeCategories(doc.categories),
      settings: mergeSettings(doc.settings, projects),
    };
  }

  const raw = await readJsonFile<Partial<ContentStore> | null>(CONTENT_FILE, null);
  if (!raw || typeof raw !== "object") {
    const seeded: ContentStore = {
      categories: PROJECT_CATEGORIES,
      settings: mergeSettings(DEFAULT_SITE_SETTINGS, projects),
    };
    await writeJsonAtomic(CONTENT_FILE, seeded);
    return seeded;
  }

  return {
    categories: normalizeCategories(raw.categories),
    settings: mergeSettings(raw.settings, projects),
  };
}

export async function writeContent(content: ContentStore) {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const col = db.collection<MongoContentDoc>("content");
    await col.replaceOne(
      { _id: "site" },
      { categories: content.categories, settings: content.settings },
      { upsert: true }
    );
    return;
  }

  return enqueueWrite(() => writeJsonAtomic(CONTENT_FILE, content));
}

export async function readPortfolioStore(): Promise<PortfolioStore> {
  const projects = await readProjects();
  const content = await readContent(projects);
  return {
    projects,
    categories: content.categories,
    settings: content.settings,
  };
}

// ==================== CONTACT MESSAGES ====================
export async function readMessages(): Promise<AdminMessage[]> {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const col = db.collection<MongoMessageDoc>("messages");
    const docs = await col.find({}).sort({ createdAt: 1 }).toArray();
    return docs.map(({ _id: _omit, ...rest }) => rest);
  }

  const rows = await readJsonFile<AdminMessage[] | null>(MESSAGES_FILE, null);
  if (!Array.isArray(rows)) return [];
  return rows.filter((m) => m && typeof m.id === "string");
}

export async function writeMessages(messages: AdminMessage[]) {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const col = db.collection<MongoMessageDoc>("messages");
    const keepIds = messages.map((m) => m.id);
    if (keepIds.length === 0) {
      await col.deleteMany({});
      return;
    }
    await col.deleteMany({ _id: { $nin: keepIds } });
    await col.bulkWrite(
      messages.map((msg) => ({
        replaceOne: {
          filter: { _id: msg.id },
          replacement: { ...msg, _id: msg.id },
          upsert: true,
        },
      }))
    );
    return;
  }

  return enqueueWrite(() => writeJsonAtomic(MESSAGES_FILE, messages));
}

// ==================== ADMIN ACCOUNT ====================
export async function readAdminAccount(): Promise<StoredAdminAccount | null> {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const col = db.collection<MongoAdminDoc>("admin");
    const doc = await col.findOne({ _id: "primary" });
    if (doc && doc.username && doc.passwordHash && doc.salt) {
      return {
        username: doc.username,
        salt: doc.salt,
        passwordHash: doc.passwordHash,
        createdAt: doc.createdAt,
      };
    }
    // Seed initial hashed admin account from data/db/admin.json if present
    const localSeed = await readJsonFile<StoredAdminAccount | null>(ADMIN_FILE, null);
    if (localSeed && localSeed.username && localSeed.passwordHash && localSeed.salt) {
      const cleanSeed: StoredAdminAccount = {
        username: localSeed.username,
        salt: localSeed.salt,
        passwordHash: localSeed.passwordHash,
        createdAt: localSeed.createdAt,
      };
      await col.replaceOne(
        { _id: "primary" },
        cleanSeed,
        { upsert: true }
      );
      return cleanSeed;
    }
    return null;
  }

  const raw = await readJsonFile<StoredAdminAccount | null>(ADMIN_FILE, null);
  if (!raw || !raw.username || !raw.passwordHash || !raw.salt) return null;
  return raw;
}

export async function writeAdminAccount(account: StoredAdminAccount) {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const col = db.collection<MongoAdminDoc>("admin");
    const cleanAccount: StoredAdminAccount = {
      username: account.username,
      salt: account.salt,
      passwordHash: account.passwordHash,
      createdAt: account.createdAt,
    };
    await col.replaceOne(
      { _id: "primary" },
      cleanAccount,
      { upsert: true }
    );
    return;
  }

  return enqueueWrite(() => writeJsonAtomic(ADMIN_FILE, account));
}

export { normalizeProject, mergeSettings };
