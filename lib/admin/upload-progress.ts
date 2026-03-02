export type UploadProgressStatus = "processing" | "complete" | "error";

export type UploadProgressSnapshot = {
  total: number;
  processed: number;
  status: UploadProgressStatus;
  message?: string;
  updatedAt: number;
};

type UploadProgressState = UploadProgressSnapshot;

const progressMap = new Map<string, UploadProgressState>();
const cleanupTimers = new Map<string, ReturnType<typeof setTimeout>>();
const CLEANUP_DELAY_MS = 3 * 60 * 1000; // 3 minutes

const ensureState = (id: string): UploadProgressState => {
  if (!progressMap.has(id)) {
    progressMap.set(id, {
      total: 0,
      processed: 0,
      status: "processing",
      updatedAt: Date.now(),
    });
  }
  return progressMap.get(id)!;
};

const scheduleCleanup = (id: string) => {
  const existing = cleanupTimers.get(id);
  if (existing) {
    clearTimeout(existing);
  }
  const timer = setTimeout(() => {
    cleanupTimers.delete(id);
    progressMap.delete(id);
  }, CLEANUP_DELAY_MS);
  cleanupTimers.set(id, timer);
};

const updateTimestamp = (state: UploadProgressState) => {
  state.updatedAt = Date.now();
};

export interface UploadProgressTracker {
  addUnits: (amount: number) => void;
  adjustUnits: (delta: number) => void;
  increment: (amount?: number) => void;
  complete: () => void;
  fail: (message?: string) => void;
  snapshot: () => UploadProgressSnapshot | null;
}

export const createUploadProgressTracker = (
  uploadId?: string
): UploadProgressTracker | null => {
  if (!uploadId) {
    return null;
  }

  const baseState = ensureState(uploadId);
  baseState.status = "processing";
  baseState.message = undefined;
  updateTimestamp(baseState);

  return {
    addUnits(amount: number) {
      const state = ensureState(uploadId);
      state.total = Math.max(state.total + amount, 0);
      state.processed = Math.min(state.processed, state.total);
      updateTimestamp(state);
    },
    adjustUnits(delta: number) {
      const state = ensureState(uploadId);
      state.total = Math.max(state.total + delta, 0);
      state.processed = Math.min(state.processed, state.total);
      updateTimestamp(state);
    },
    increment(amount = 1) {
      const state = ensureState(uploadId);
      state.processed = Math.min(state.processed + amount, state.total);
      updateTimestamp(state);
    },
    complete() {
      const state = ensureState(uploadId);
      state.processed = state.total;
      state.status = "complete";
      updateTimestamp(state);
      scheduleCleanup(uploadId);
    },
    fail(message?: string) {
      const state = ensureState(uploadId);
      state.status = "error";
      state.message = message;
      updateTimestamp(state);
      scheduleCleanup(uploadId);
    },
    snapshot() {
      const state = progressMap.get(uploadId);
      return state ? { ...state } : null;
    },
  };
};

export const getUploadProgress = (
  uploadId: string
): UploadProgressSnapshot | null => {
  const entry = progressMap.get(uploadId);
  return entry ? { ...entry } : null;
};

export interface UploadProgressHooks {
  onPrepared?: (meta: { validCount: number }) => void;
  onProgress?: (units: number) => void;
  onAdjusted?: (delta: number) => void;
}
