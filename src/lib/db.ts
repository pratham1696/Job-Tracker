import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Job, ColumnSortPrefs } from './types';
import { DB_NAME, DB_VERSION } from './constants';

interface JobTrackerDB extends DBSchema {
  jobs: {
    key: string;
    value: Job;
    indexes: {
      status: Job['status'];
      dateApplied: string;
      company: string;
    };
  };
  settings: {
    key: string;
    value: { key: string; value: unknown };
  };
}

let dbPromise: Promise<IDBPDatabase<JobTrackerDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<JobTrackerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<JobTrackerDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('jobs')) {
          const jobStore = db.createObjectStore('jobs', { keyPath: 'id' });
          jobStore.createIndex('status', 'status');
          jobStore.createIndex('dateApplied', 'dateApplied');
          jobStore.createIndex('company', 'company');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllJobs(): Promise<Job[]> {
  const db = await getDB();
  return db.getAll('jobs');
}

export async function putJob(job: Job): Promise<void> {
  const db = await getDB();
  await db.put('jobs', job);
}

export async function deleteJobFromDB(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('jobs', id);
}

export async function putAllJobs(jobs: Job[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('jobs', 'readwrite');
  await Promise.all([
    ...jobs.map((job) => tx.store.put(job)),
    tx.done,
  ]);
}

export async function clearAllJobs(): Promise<void> {
  const db = await getDB();
  await db.clear('jobs');
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const db = await getDB();
  const record = await db.get('settings', key);
  return (record?.value as T) ?? fallback;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  const db = await getDB();
  await db.put('settings', { key, value });
}

export async function getColumnSortPrefs(): Promise<ColumnSortPrefs> {
  return getSetting<ColumnSortPrefs>('columnSortPrefs', {});
}

export async function setColumnSortPrefs(prefs: ColumnSortPrefs): Promise<void> {
  await setSetting('columnSortPrefs', prefs);
}
