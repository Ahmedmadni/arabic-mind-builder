import { create } from "zustand";
import { createJSONStorage, type StateStorage } from "zustand/middleware";

export interface AccountScope {
  userId: string | null;
  generation: number;
}

let scope: AccountScope = { userId: null, generation: 0 };
let writesEnabled = true;
export const useStorageHealth = create(() => ({ failed: false }));

export function getAccountScope(): AccountScope {
  return scope;
}

export function isCurrentScope(expected: AccountScope): boolean {
  return expected.userId === scope.userId && expected.generation === scope.generation;
}

export function setAccountScope(userId: string | null) {
  scope = { userId, generation: scope.generation + 1 };
  return scope;
}

export function setAccountWrites(enabled: boolean) {
  writesEnabled = enabled;
}

export function accountStorageKey(name: string, userId: string) {
  return `brainy:account:${encodeURIComponent(userId)}:${name}`;
}

// Never read the old unscoped keys: their owner cannot be established safely.
const storage: StateStorage = {
  getItem(name) {
    if (!scope.userId || typeof window === "undefined") return null;
    try {
      const value = window.localStorage.getItem(accountStorageKey(name, scope.userId));
      if (value !== null) JSON.parse(value); // Corrupt JSON must not block authentication.
      return value;
    } catch {
      useStorageHealth.setState({ failed: true });
      return null;
    }
  },
  setItem(name, value) {
    if (!writesEnabled || !scope.userId || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(accountStorageKey(name, scope.userId), value);
    } catch {
      useStorageHealth.setState({ failed: true });
    }
  },
  removeItem(name) {
    if (!scope.userId || typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(accountStorageKey(name, scope.userId));
    } catch {
      useStorageHealth.setState({ failed: true });
    }
  },
};

export function accountPersistence<T>(name: string) {
  return { name, storage: createJSONStorage<T>(() => storage), skipHydration: true };
}
