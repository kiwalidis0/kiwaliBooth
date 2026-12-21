import type { CapturedPhoto, SavedBoothSession, SavedSessionMeta } from '../types/photobooth';
import {
  isSavedBoothSession,
  isSavedSessionMeta,
  isValidCapturedPhotoArray,
} from './validators';

const DB_NAME = 'kiwalibooth_db';
const DB_VERSION = 1;
const STORE_NAME = 'active_session';
const SESSION_KEY = 'latest_session';
const META_KEY = 'latest_meta';
const PHOTOS_KEY = 'latest_photos';
export const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported in this environment'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

async function idbPut(entries: Array<[string, unknown]>): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const [key, value] of entries) {
      store.put(value, key);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('IndexedDB write failed'));
    };
  });
}

async function idbGetMany(keys: string[]): Promise<Record<string, unknown>> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const results: Record<string, unknown> = {};

    for (const key of keys) {
      const req = store.get(key);
      req.onsuccess = () => {
        results[key] = req.result;
      };
    }

    tx.oncomplete = () => {
      db.close();
      resolve(results);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('IndexedDB read failed'));
    };
  });
}

/**
 * Persist only the photos array to IndexedDB.
 * Kept separate from session metadata so sticker/stamp edits never rewrite megabytes of photo data.
 */
export async function savePhotosToDb(photos: CapturedPhoto[]): Promise<void> {
  if (!isValidCapturedPhotoArray(photos)) {
    console.warn('Attempted to save invalid photos array, skipping persistence.');
    return;
  }

  try {
    await idbPut([[PHOTOS_KEY, photos]]);
  } catch (err) {
    console.warn('Failed to save photos to IndexedDB, attempting sessionStorage fallback:', err);
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
      }
    } catch {
      // Ignore fallback quota errors
    }
  }
}

/**
 * Persist lightweight session metadata (step, template, stickers, stamp, assignments) without photo payloads.
 */
export async function saveSessionMetaToDb(meta: SavedSessionMeta): Promise<void> {
  if (!isSavedSessionMeta(meta)) {
    console.warn('Attempted to save invalid session metadata, skipping persistence.');
    return;
  }

  try {
    await idbPut([[META_KEY, meta]]);
  } catch (err) {
    console.warn('Failed to save session metadata to IndexedDB, attempting sessionStorage fallback:', err);
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(META_KEY, JSON.stringify(meta));
      }
    } catch {
      // Ignore fallback errors
    }
  }
}

/**
 * Persist a complete photo session to IndexedDB (writes split keys for fast future updates).
 */
export async function saveSessionToDb(session: SavedBoothSession): Promise<void> {
  if (!isSavedBoothSession(session)) {
    console.warn('Attempted to save invalid session data, skipping persistence.');
    return;
  }

  const { photos, ...meta } = session;

  try {
    await idbPut([
      [META_KEY, meta],
      [PHOTOS_KEY, photos],
    ]);
  } catch (err) {
    console.warn('Failed to save session to IndexedDB, attempting sessionStorage fallback:', err);
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(META_KEY, JSON.stringify(meta));
        window.sessionStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
      }
    } catch {
      // Ignore fallback errors
    }
  }
}

function assembleAndValidateSession(
  meta: unknown,
  photos: unknown,
  legacy: unknown
): { session: SavedBoothSession | null; shouldPurge: boolean } {
  // Prefer split records when present
  if (meta !== undefined || photos !== undefined) {
    if (!isSavedSessionMeta(meta) || !isValidCapturedPhotoArray(photos)) {
      return { session: null, shouldPurge: true };
    }
    if (Date.now() - meta.timestamp > SESSION_MAX_AGE_MS) {
      return { session: null, shouldPurge: true };
    }
    return { session: { ...meta, photos }, shouldPurge: false };
  }

  // Fallback to legacy single-key record
  if (legacy !== undefined && legacy !== null) {
    if (!isSavedBoothSession(legacy)) {
      return { session: null, shouldPurge: true };
    }
    if (Date.now() - legacy.timestamp > SESSION_MAX_AGE_MS) {
      return { session: null, shouldPurge: true };
    }
    return { session: legacy, shouldPurge: false };
  }

  return { session: null, shouldPurge: false };
}

/**
 * Retrieve the saved session from IndexedDB if valid and unexpired.
 * Supports both split storage (latest_meta + latest_photos) and legacy latest_session.
 * Corrupted or expired sessions are automatically purged.
 */
export async function loadSessionFromDb(): Promise<SavedBoothSession | null> {
  try {
    const records = await idbGetMany([META_KEY, PHOTOS_KEY, SESSION_KEY]);
    const { session, shouldPurge } = assembleAndValidateSession(
      records[META_KEY],
      records[PHOTOS_KEY],
      records[SESSION_KEY]
    );
    if (shouldPurge) {
      await clearSessionFromDb().catch(() => {});
    }
    return session;
  } catch {
    // Fallback to sessionStorage
    try {
      if (typeof window !== 'undefined') {
        const rawMeta = window.sessionStorage.getItem(META_KEY);
        const rawPhotos = window.sessionStorage.getItem(PHOTOS_KEY);
        const rawLegacy = window.sessionStorage.getItem(SESSION_KEY);

        const parsedMeta = rawMeta ? JSON.parse(rawMeta) : undefined;
        const parsedPhotos = rawPhotos ? JSON.parse(rawPhotos) : undefined;
        const parsedLegacy = rawLegacy ? JSON.parse(rawLegacy) : undefined;

        const { session, shouldPurge } = assembleAndValidateSession(
          parsedMeta,
          parsedPhotos,
          parsedLegacy
        );
        if (shouldPurge) {
          window.sessionStorage.removeItem(META_KEY);
          window.sessionStorage.removeItem(PHOTOS_KEY);
          window.sessionStorage.removeItem(SESSION_KEY);
        }
        return session;
      }
    } catch {
      try {
        if (typeof window !== 'undefined') {
          window.sessionStorage.removeItem(META_KEY);
          window.sessionStorage.removeItem(PHOTOS_KEY);
          window.sessionStorage.removeItem(SESSION_KEY);
        }
      } catch {
        // Ignore
      }
    }
    return null;
  }
}

/**
 * Remove saved session from IndexedDB and sessionStorage.
 */
export async function clearSessionFromDb(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(SESSION_KEY);
      store.delete(META_KEY);
      store.delete(PHOTOS_KEY);

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore errors
  }

  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(META_KEY);
      window.sessionStorage.removeItem(PHOTOS_KEY);
    }
  } catch {
    // Ignore
  }
}
