import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ensureDir } from './helpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const BOT_ROOT = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(BOT_ROOT, 'data');

ensureDir(DATA_DIR);

const DEFAULT_CONFIG = {
  botName: 'StarpitBot MD',
  version: '2.4.0',
  prefix: '.',
  mode: 'public',
  ownerName: 'Starpit Dev',
  ownerNumber: '6285727658632',
  developer: 'starpit.my.id',
  developerUrl: 'https://starpit.my.id',
  supportEmail: 'pitxmlpreset@gmail.com',
  packname: 'StarpitBot MD · starpit.my.id',
  defaultEnergy: 100,
  dailyEnergy: 50,
  dailySaldo: 100000,
  autoRead: true,
  antiCall: true,
  autoReplyEnabled: true,
  performance: {
    cacheEnabled: true,
    cacheTtlSeconds: 300,
    rateLimitCooldownMs: 1500,
    maxConcurrentJobs: 6,
    mediaCompressionQuality: 80,
    pruneIntervalMinutes: 30,
    groupCacheTtlSeconds: 600,
  },
  disabledPlugins: [],
};

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), 'utf-8');
      return structuredClone(fallback);
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

function writeJson(filePath, data) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export function getConfig() {
  const cfg = readJson(path.join(DATA_DIR, 'config.json'), DEFAULT_CONFIG);
  return {
    ...DEFAULT_CONFIG,
    ...cfg,
    performance: {
      ...DEFAULT_CONFIG.performance,
      ...(cfg.performance || {}),
    },
    disabledPlugins: Array.isArray(cfg.disabledPlugins) ? cfg.disabledPlugins : [],
  };
}

export function saveConfig(nextConfig) {
  const current = getConfig();
  const merged = {
    ...current,
    ...nextConfig,
    performance: {
      ...current.performance,
      ...(nextConfig.performance || {}),
    },
  };
  writeJson(path.join(DATA_DIR, 'config.json'), merged);
  return merged;
}

export function getAutoReplies() {
  const list = readJson(path.join(DATA_DIR, 'autoreply.json'), []);
  return Array.isArray(list) ? list : [];
}

export function saveAutoReplies(rules) {
  writeJson(path.join(DATA_DIR, 'autoreply.json'), rules);
  return rules;
}

export function getUsers() {
  return readJson(path.join(DATA_DIR, 'users.json'), {});
}

export function saveUsers(users) {
  writeJson(path.join(DATA_DIR, 'users.json'), users);
  return users;
}

export function getOrCreateUser(sender, name = 'Pengguna') {
  const users = getUsers();
  const cfg = getConfig();
  if (!users[sender]) {
    const cleanNum = sender.split('@')[0];
    const isOwner = cleanNum === String(cfg.ownerNumber || '').replace(/\D/g, '');
    users[sender] = {
      id: sender,
      name: name || cleanNum,
      energy: isOwner ? 999 : cfg.defaultEnergy || 100,
      limit: 25,
      maxLimit: 25,
      premium: isOwner,
      role: isOwner ? 'Owner' : 'Member',
      commandsUsed: 0,
      registeredAt: new Date().toISOString(),
      lastDaily: 0,
    };
    saveUsers(users);
  } else if (name && name !== 'Pengguna' && users[sender].name !== name) {
    users[sender].name = name;
    saveUsers(users);
  }
  return users[sender];
}

export function getPanenSaldo(sender) {
  const db = readJson(path.join(DATA_DIR, 'panen.json'), {});
  const entry = db[sender];
  return entry ? BigInt(entry.uang || 0) : 0n;
}

export function addPanenSaldo(sender, amount) {
  const db = readJson(path.join(DATA_DIR, 'panen.json'), {});
  const prev = db[sender] ? BigInt(db[sender].uang || 0) : 0n;
  const next = prev + BigInt(amount);
  db[sender] = { uang: next.toString() };
  writeJson(path.join(DATA_DIR, 'panen.json'), db);
  return next;
}
