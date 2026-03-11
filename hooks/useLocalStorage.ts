'use client';

import { useState, useEffect, useRef } from 'react';

interface StoredEnvelope<T> {
  updatedAt: number;
  data: T;
}

const DB_NAME = 'tier-list-storage';
const STORE_NAME = 'kv';

function openStorageDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbGet<T>(key: string): Promise<StoredEnvelope<T> | null> {
  const db = await openStorageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(key);

    request.onsuccess = () => {
      const result = request.result as StoredEnvelope<T> | undefined;
      resolve(result ?? null);
    };
    request.onerror = () => reject(request.error);
  });
}

async function idbSet<T>(key: string, value: StoredEnvelope<T>): Promise<void> {
  const db = await openStorageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(value, key);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function unwrapStoredValue<T>(raw: unknown): StoredEnvelope<T> | null {
  if (!raw || typeof raw !== 'object') return null;

  const maybeEnvelope = raw as Partial<StoredEnvelope<T>>;
  if (
    typeof maybeEnvelope.updatedAt === 'number' &&
    Object.prototype.hasOwnProperty.call(maybeEnvelope, 'data')
  ) {
    return {
      updatedAt: maybeEnvelope.updatedAt,
      data: maybeEnvelope.data as T,
    };
  }

  // Backward compatibility with old raw state format in localStorage.
  return {
    updatedAt: 0,
    data: raw as T,
  };
}

function isQuotaExceededError(error: unknown): boolean {
  if (!(error instanceof DOMException)) return false;
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  );
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(initialValue);
  const initialized = useRef(false);
  const quotaWarned = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const localRaw = window.localStorage.getItem(key);
        const localParsed = localRaw ? unwrapStoredValue<T>(JSON.parse(localRaw)) : null;

        let idbParsed: StoredEnvelope<T> | null = null;
        try {
          idbParsed = await idbGet<T>(key);
        } catch {
          // Ignore IndexedDB read failures and rely on localStorage.
        }

        const selected =
          !localParsed && !idbParsed
            ? null
            : !localParsed
              ? idbParsed
              : !idbParsed
                ? localParsed
                : localParsed.updatedAt >= idbParsed.updatedAt
                  ? localParsed
                  : idbParsed;

        if (!cancelled && selected) {
          setValue(selected.data);
        }
      } catch (e) {
        console.warn('Failed to load from storage:', e);
      }

      if (!cancelled) {
        initialized.current = true;
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [key]);

  useEffect(() => {
    if (!initialized.current) return;

    const timeout = setTimeout(() => {
      const payload: StoredEnvelope<T> = {
        updatedAt: Date.now(),
        data: value,
      };

      try {
        window.localStorage.setItem(key, JSON.stringify(payload));
      } catch (e) {
        if (isQuotaExceededError(e)) {
          if (!quotaWarned.current) {
            quotaWarned.current = true;
            console.warn(
              'localStorage quota exceeded. Autosave continues in IndexedDB fallback.'
            );
          }
        } else {
          console.warn('Failed to save to localStorage:', e);
        }
      }

      // Always persist to IndexedDB to keep autosave working for large datasets.
      idbSet<T>(key, payload).catch((e) => {
        console.warn('Failed to save to IndexedDB:', e);
      });
    }, 300);

    return () => clearTimeout(timeout);
  }, [key, value]);

  return [value, setValue];
}
