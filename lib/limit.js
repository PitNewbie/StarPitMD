import fs from 'fs';
import path from 'path';
import { DATA_DIR } from './store.js';

const LIMIT_DB = path.join(DATA_DIR, 'limits.json');
const MAX_DAILY_LIMIT = 15;

function loadLimits() {
  try {
    if (!fs.existsSync(LIMIT_DB)) fs.writeFileSync(LIMIT_DB, '{}', 'utf-8');
    return JSON.parse(fs.readFileSync(LIMIT_DB, 'utf-8'));
  } catch {
    return {};
  }
}

function saveLimits(data) {
  fs.writeFileSync(LIMIT_DB, JSON.stringify(data, null, 2), 'utf-8');
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function getLimitInfo(sender) {
  const db = loadLimits();
  const today = todayKey();
  const entry = db[sender];
  if (!entry || entry.date !== today) {
    return { used: 0, remaining: MAX_DAILY_LIMIT, max: MAX_DAILY_LIMIT };
  }
  const used = Number(entry.used || 0);
  return {
    used,
    remaining: Math.max(0, MAX_DAILY_LIMIT - used),
    max: MAX_DAILY_LIMIT,
  };
}

export function checkLimit(sender) {
  const info = getLimitInfo(sender);
  if (info.remaining <= 0) {
    return {
      allowed: false,
      message: `Limit harian kamu habis (${info.used}/${info.max}). Reset otomatis setiap pukul 00:00 UTC.`,
    };
  }
  return { allowed: true, info };
}

export function useLimit(sender) {
  const db = loadLimits();
  const today = todayKey();
  if (!db[sender] || db[sender].date !== today) {
    db[sender] = { date: today, used: 0 };
  }
  db[sender].used += 1;
  saveLimits(db);
  return getLimitInfo(sender);
}
