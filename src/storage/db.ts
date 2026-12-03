import { LEGACY_STARTER_IDS, STARTER_SETS } from '../data/starterSets';
import { createInitialMastery, ensureMasteryMap } from '../engine/mastery';
import type {
  QuestionSet,
  SetMasteryMap,
  StudySettings,
  UserProfile,
} from '../types/study';

const DB_NAME = 'open-blook-db';
const DB_VERSION = 1;
const LS_KEY = 'open_blook_storage_v1';

export const DEFAULT_SETTINGS: StudySettings = {
  sfxEnabled: true,
  sfxVolume: 0.7,
  musicEnabled: true,
  musicVolume: 0.35,
  randomizeAnswers: true,
  autoReadAloud: false,
  speechRate: 1,
  showCorrectOnMiss: true,
  textScale: 'md',
  highContrast: false,
};

export const DEFAULT_PROFILE: UserProfile = {
  equippedBlookId: 'chick',
  tokens: 50,
  xp: 0,
  totalCorrect: 0,
  totalAnswered: 0,
  sessionsCompleted: 0,
};

interface MirrorState {
  sets: Record<string, QuestionSet>;
  mastery: Record<string, SetMasteryMap>;
  meta: Record<string, unknown>;
}

function readMirror(): MirrorState {
  if (typeof window === 'undefined') return { sets: {}, mastery: {}, meta: {} };
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return { sets: {}, mastery: {}, meta: {} };
    const parsed = JSON.parse(raw) as Partial<MirrorState>;
    return {
      sets: parsed.sets ?? {},
      mastery: parsed.mastery ?? {},
      meta: parsed.meta ?? {},
    };
  } catch {
    return { sets: {}, mastery: {}, meta: {} };
  }
}

function writeMirror(next: MirrorState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('sets')) {
          db.createObjectStore('sets', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('mastery')) {
          db.createObjectStore('mastery');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGet<T>(storeName: 'sets' | 'mastery' | 'meta', key: string): Promise<T | undefined> {
  const mirror = readMirror();
  const mirrorVal = mirror[storeName][key] as T | undefined;
  const db = await openDatabase();
  if (!db) return mirrorVal;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? mirrorVal);
      req.onerror = () => resolve(mirrorVal);
    } catch {
      resolve(mirrorVal);
    }
  });
}

async function idbPut<T>(storeName: 'sets' | 'mastery' | 'meta', value: T, key?: string): Promise<void> {
  const mirror = readMirror();
  const mirrorKey = storeName === 'sets' ? (value as unknown as QuestionSet).id : key;
  if (mirrorKey) {
    mirror[storeName][mirrorKey] = value as never;
    writeMirror(mirror);
  }

  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      if (key !== undefined) {
        store.put(value, key);
      } else {
        store.put(value);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(storeName: 'sets' | 'mastery' | 'meta', key: string): Promise<void> {
  const mirror = readMirror();
  delete mirror[storeName][key];
  writeMirror(mirror);

  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGetAllSets(): Promise<QuestionSet[]> {
  const mirrorSets = Object.values(readMirror().sets);
  const db = await openDatabase();
  if (!db) return mirrorSets;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction('sets', 'readonly');
      const req = tx.objectStore('sets').getAll();
      req.onsuccess = () => {
        const rows = (req.result as QuestionSet[]) ?? [];
        if (rows.length > 0) {
          resolve(rows);
        } else {
          resolve(mirrorSets);
        }
      };
      req.onerror = () => resolve(mirrorSets);
    } catch {
      resolve(mirrorSets);
    }
  });
}

let seedPromise: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const seededV2 = await idbGet<boolean>('meta', 'seeded_v2');
    if (!seededV2) {
      for (const oldId of LEGACY_STARTER_IDS) {
        await idbDelete('sets', oldId);
        await idbDelete('mastery', oldId);
      }
      for (const set of STARTER_SETS) {
        const existing = await idbGet<QuestionSet>('sets', set.id);
        if (!existing) {
          await idbPut('sets', set);
          await idbPut('mastery', createInitialMastery(set.questions), set.id);
        }
      }
      await idbPut('meta', true, 'seeded_v2');
    }
    const profile = await idbGet<UserProfile>('meta', 'profile');
    if (!profile) {
      await idbPut('meta', DEFAULT_PROFILE, 'profile');
    }
    const settings = await idbGet<StudySettings>('meta', 'settings');
    if (!settings) {
      await idbPut('meta', DEFAULT_SETTINGS, 'settings');
    }
  })();
  return seedPromise;
}

export async function loadAllSets(): Promise<QuestionSet[]> {
  await ensureSeeded();
  const sets = await idbGetAllSets();
  return sets.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveSet(set: QuestionSet): Promise<void> {
  await idbPut('sets', set);
  const existingMastery = await idbGet<SetMasteryMap>('mastery', set.id);
  const synced = ensureMasteryMap(set.questions, existingMastery);
  await idbPut('mastery', synced, set.id);
}

export async function deleteSetById(setId: string): Promise<void> {
  await idbDelete('sets', setId);
  await idbDelete('mastery', setId);
}

export async function loadAllMastery(sets: QuestionSet[]): Promise<Record<string, SetMasteryMap>> {
  const result: Record<string, SetMasteryMap> = {};
  for (const s of sets) {
    const saved = await idbGet<SetMasteryMap>('mastery', s.id);
    result[s.id] = ensureMasteryMap(s.questions, saved);
  }
  return result;
}

export async function saveSetMastery(setId: string, map: SetMasteryMap): Promise<void> {
  await idbPut('mastery', map, setId);
}

export async function loadProfile(): Promise<UserProfile> {
  await ensureSeeded();
  const saved = await idbGet<UserProfile>('meta', 'profile');
  return { ...DEFAULT_PROFILE, ...saved };
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  await idbPut('meta', profile, 'profile');
}

export async function loadSettings(): Promise<StudySettings> {
  await ensureSeeded();
  const saved = await idbGet<StudySettings>('meta', 'settings');
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings: StudySettings): Promise<void> {
  await idbPut('meta', settings, 'settings');
}
