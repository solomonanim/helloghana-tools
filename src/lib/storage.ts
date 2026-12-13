import { openDB, type IDBPDatabase } from "idb";

export interface SavedProject {
  id: string;
  title: string;
  toolId: string;
  category: string;
  updatedAt: number;
  ownerId?: string;
  pinned?: boolean;
  preview?: string;
  data?: unknown;
}

const DB_NAME = "hello-ghana-workspace";
const DB_VERSION = 1;
const STORE_PROJECTS = "projects";
const STORE_KV = "kv";

const GLOBAL_KV_KEYS = new Set([
  "theme",
  "dataSaver",
  "hg_community_posts",
  "hg_community_events",
  "hg_admin_users",
  "hg_pricing_plans",
  "hg_payment_records",
  "hg_signin_events",
]);

let activeStorageUid: string | null = null;

export function setActiveStorageUser(uid: string | null): void {
  activeStorageUid = uid || null;
}

function scopeKVKey(key: string): string {
  if (GLOBAL_KV_KEYS.has(key)) return key;
  return activeStorageUid ? `u:${activeStorageUid}:${key}` : `guest:${key}`;
}

const DEMO_PROJECT_IDS = [
  "seed-knust-cwa",
  "seed-bio-lab",
  "seed-wassce-cards",
  "seed-src-poster",
  "seed-essay-check",
  "seed-nss-cv",
];

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB(): Promise<IDBPDatabase> | null {
  if (typeof window === "undefined") return null;
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      },
    });
  }
  return dbPromise;
}

export async function listProjects(ownerId?: string): Promise<SavedProject[]> {
  try {
    const db = await getDB();
    if (!db) return [];
    const all = (await db.getAll(STORE_PROJECTS)) as SavedProject[];
    const legacyDemos = all.filter((project) =>
      DEMO_PROJECT_IDS.includes(project.id)
    );
    if (legacyDemos.length > 0) {
      const tx = db.transaction(STORE_PROJECTS, "readwrite");
      for (const project of legacyDemos) {
        await tx.store.delete(project.id);
      }
      await tx.done;
    }
    return all
      .filter(
        (project) =>
          !DEMO_PROJECT_IDS.includes(project.id) &&
          (ownerId ? project.ownerId === ownerId : !project.ownerId)
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function saveProject(
  project: SavedProject,
  ownerId?: string
): Promise<void> {
  try {
    const db = await getDB();
    if (!db) return;
    await db.put(STORE_PROJECTS, {
      ...project,
      ...(ownerId ? { ownerId } : {}),
    });
  } catch {
    // Fallback silently in restricted private browsing
  }
}

export async function deleteProject(id: string): Promise<void> {
  try {
    const db = await getDB();
    if (!db) return;
    await db.delete(STORE_PROJECTS, id);
  } catch {
    // ignore
  }
}

export async function getKV<T>(key: string, fallback: T): Promise<T> {
  const scopedKey = scopeKVKey(key);
  try {
    const db = await getDB();
    if (!db) return fallback;
    const val = await db.get(STORE_KV, scopedKey);
    return val !== undefined ? (val as T) : fallback;
  } catch {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(`hg_${scopedKey}`);
        if (raw) return JSON.parse(raw) as T;
      } catch {
        // ignore
      }
    }
    return fallback;
  }
}

export async function setKV<T>(key: string, value: T): Promise<void> {
  const scopedKey = scopeKVKey(key);
  try {
    const db = await getDB();
    if (db) {
      await db.put(STORE_KV, value, scopedKey);
    }
  } catch {
    // ignore
  }
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(`hg_${scopedKey}`, JSON.stringify(value));
    } catch {
      // ignore
    }
  }
}
