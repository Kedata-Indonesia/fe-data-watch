export const CURRENT_TOUR_VERSION = 1;
export const TOUR_STATUSES = ['completed', 'skipped'];

export function tourStorageKey(userId) {
  return `dw-tour-state:${userId}`;
}

export function parseTourState(raw) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const version = Number(parsed?.version);
    if (!Number.isFinite(version) || version < 0) return null;
    if (!TOUR_STATUSES.includes(parsed?.status)) return null;
    return {
      version: Math.floor(version),
      status: parsed.status,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
    };
  } catch {
    return null;
  }
}

export function readLocalTourState(userId, storage) {
  if (!userId) return null;
  try {
    const store = storage ?? globalThis.localStorage;
    if (!store) return null;
    return parseTourState(store.getItem(tourStorageKey(userId)));
  } catch {
    return null;
  }
}

export function writeLocalTourState(userId, state, storage) {
  if (!userId) return false;
  try {
    const store = storage ?? globalThis.localStorage;
    if (!store) return false;
    store.setItem(tourStorageKey(userId), JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function createTourState(status, version = CURRENT_TOUR_VERSION, now = new Date()) {
  return {
    version,
    status,
    updatedAt: now.toISOString(),
  };
}

export function serverTourVersion(profile) {
  const version = Number(profile?.tour_completed_version);
  if (!Number.isFinite(version) || version <= 0) return 0;
  return Math.floor(version);
}

export function effectiveTourVersion(serverVersion, localState) {
  const server = Number(serverVersion);
  const serverValue = Number.isFinite(server) && server > 0 ? Math.floor(server) : 0;
  const local = Number(localState?.version);
  const localValue = Number.isFinite(local) && local > 0 ? Math.floor(local) : 0;
  return Math.max(serverValue, localValue);
}

export function shouldAutoStart({
  serverVersion = 0,
  localState = null,
  currentVersion = CURRENT_TOUR_VERSION,
} = {}) {
  return effectiveTourVersion(serverVersion, localState) < currentVersion;
}

export function shouldSyncLocalState(serverVersion = 0, localState = null) {
  if (!localState) return false;
  const server = Number(serverVersion);
  const serverValue = Number.isFinite(server) && server > 0 ? Math.floor(server) : 0;
  const local = Number(localState.version);
  if (!Number.isFinite(local)) return false;
  return local > serverValue;
}
