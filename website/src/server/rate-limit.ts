export function createRateLimit(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetsAt: number }>();
  return (key: string, now = Date.now()): boolean => {
    if (hits.size > 10_000) {
      for (const [old, entry] of hits) if (entry.resetsAt <= now) hits.delete(old);
    }
    const entry = hits.get(key);
    if (!entry || entry.resetsAt <= now) {
      hits.set(key, { count: 1, resetsAt: now + windowMs });
      return true;
    }
    entry.count++;
    return entry.count <= limit;
  };
}
