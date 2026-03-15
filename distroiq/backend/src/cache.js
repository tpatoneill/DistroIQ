const cache = new Map();
const TTL = 5 * 60 * 1000; // 5 minutes

function get(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) { cache.delete(key); return null; }
  return entry.value;
}

function set(key, value, customTtl) {
  const ttl = customTtl || TTL;
  cache.set(key, { value, expires: Date.now() + ttl });
}

function invalidate(prefix) {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}

module.exports = { get, set, invalidate };
