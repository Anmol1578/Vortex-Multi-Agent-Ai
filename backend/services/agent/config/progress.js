const progressStore = new Map();

export function setProgress(requestId, updater) {
  if (!requestId) return;
  const current = progressStore.get(requestId) ?? {
    steps: [],
    routedAgent: null,
    done: false,
  };
  progressStore.set(requestId, updater(current));
}

export function upsertStep(requestId, step) {
  if (!requestId || !step?.id) return;
  setProgress(requestId, (prev) => {
    const exists = prev.steps.some((s) => s.id === step.id);
    const steps = exists
      ? prev.steps.map((s) => (s.id === step.id ? { ...s, ...step } : s))
      : [...prev.steps, step];
    return { ...prev, steps };
  });
}

export function getProgressData(requestId) {
  return progressStore.get(requestId) ?? {
    steps: [],
    routedAgent: null,
    done: false,
  };
}

export function scheduleCleanup(requestId) {
  if (!requestId) return;
  setTimeout(() => progressStore.delete(requestId), 120_000);
}
