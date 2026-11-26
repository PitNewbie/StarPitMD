import fs from 'fs';
import path from 'path';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function normalizeArgs(args) {
  if (Array.isArray(args)) return args.join(' ').trim();
  if (typeof args === 'string') return args.trim();
  if (args && typeof args === 'object') return Object.values(args).join(' ').trim();
  return '';
}

export function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (days > 0) return `${days}h ${pad(hours)}j ${pad(minutes)}m ${pad(seconds)}d`;
  return `${pad(hours)}j ${pad(minutes)}m ${pad(seconds)}d`;
}

export function formatRupiah(amount) {
  const num = typeof amount === 'bigint' ? Number(amount) : Number(amount || 0);
  if (!Number.isFinite(num)) return 'Rp 0';
  return 'Rp ' + num.toLocaleString('id-ID');
}

export function getKasta(uang) {
  const val = typeof uang === 'bigint' ? uang : BigInt(uang || 0);
  const levels = [
    [100_000_000_000n, 'Kaisar Nusantara', '👑'],
    [75_000_000_000n, 'Maharaja Ekonomi', '💎'],
    [50_000_000_000n, 'Penguasa Kerajaan', '🏰'],
    [25_000_000_000n, 'Elite Ekonomi', '⭐'],
    [10_000_000_000n, 'Bangsawan', '🎩'],
    [5_000_000_000n, 'Laird Niaga', '🎖️'],
    [2_000_000_000n, 'Knight Templar', '⚔️'],
    [1_000_000_000n, 'Baron Feudal', '🛡️'],
    [200_000_000n, 'Lord Guardian', '🏅'],
    [50_000_000n, 'Warga Makmur', '🌿'],
  ];
  for (const [threshold, title, emoji] of levels) {
    if (val >= threshold) return { title, emoji };
  }
  return { title: 'Rakyat Jelata', emoji: '🌾' };
}

export function safeReadBuffer(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      return fs.readFileSync(filePath);
    }
  } catch {
    // ignore missing optional assets
  }
  return Buffer.alloc(0);
}

export function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export class ResponseCache {
  constructor(maxEntries = 500) {
    this.map = new Map();
    this.maxEntries = maxEntries;
    this.hits = 0;
    this.misses = 0;
  }

  get(key) {
    const item = this.map.get(key);
    if (!item) {
      this.misses++;
      return null;
    }
    if (Date.now() > item.expiresAt) {
      this.map.delete(key);
      this.misses++;
      return null;
    }
    this.hits++;
    return item.value;
  }

  set(key, value, ttlSeconds = 300) {
    if (this.map.size >= this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) this.map.delete(oldestKey);
    }
    this.map.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  clear() {
    const count = this.map.size;
    this.map.clear();
    return count;
  }

  pruneExpired() {
    const now = Date.now();
    let pruned = 0;
    for (const [key, item] of this.map.entries()) {
      if (now > item.expiresAt) {
        this.map.delete(key);
        pruned++;
      }
    }
    return pruned;
  }

  stats() {
    const total = this.hits + this.misses;
    return {
      size: this.map.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: total > 0 ? Number(((this.hits / total) * 100).toFixed(1)) : 100,
    };
  }
}

export class RateLimiter {
  constructor() {
    this.timestamps = new Map();
    this.blockedCount = 0;
  }

  check(key, cooldownMs) {
    if (!cooldownMs || cooldownMs <= 0) return { allowed: true, remainingMs: 0 };
    const now = Date.now();
    const last = this.timestamps.get(key) || 0;
    const elapsed = now - last;
    if (elapsed < cooldownMs) {
      this.blockedCount++;
      return { allowed: false, remainingMs: cooldownMs - elapsed };
    }
    this.timestamps.set(key, now);
    return { allowed: true, remainingMs: 0 };
  }

  prune(maxAgeMs = 300000) {
    const now = Date.now();
    let pruned = 0;
    for (const [k, ts] of this.timestamps.entries()) {
      if (now - ts > maxAgeMs) {
        this.timestamps.delete(k);
        pruned++;
      }
    }
    return pruned;
  }
}

export function sanitizeFilePath(baseDir, fileName) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, fileName);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Invalid file path');
  }
  return resolvedTarget;
}
