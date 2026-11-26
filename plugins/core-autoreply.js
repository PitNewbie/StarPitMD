import { getAutoReplies, saveAutoReplies, getConfig } from '../lib/store.js';
import { formatDuration, normalizeArgs } from '../lib/helpers.js';

const cooldownMap = new Map();

function renderTemplate(template, ctx) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = now.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const cfg = ctx.config || getConfig();
  const uptime = formatDuration(Date.now() - (ctx.startTime || Date.now()));

  return String(template || '')
    .replace(/\{name\}/gi, ctx.name || 'Kak')
    .replace(/\{sender\}/gi, (ctx.sender || '').split('@')[0])
    .replace(/\{time\}/gi, timeStr)
    .replace(/\{date\}/gi, dateStr)
    .replace(/\{botname\}/gi, cfg.botName)
    .replace(/\{developer\}/gi, cfg.developer)
    .replace(/\{prefix\}/gi, cfg.prefix || '.')
    .replace(/\{uptime\}/gi, uptime);
}

export function matchAutoReply(messageText, ctx, { dryRun = false } = {}) {
  const text = String(messageText || '').trim();
  if (!text) return null;

  const rules = getAutoReplies();
  const lower = text.toLowerCase();

  for (const rule of rules) {
    if (!rule.enabled) continue;
    if (rule.scope === 'private' && ctx.isGroup) continue;
    if (rule.scope === 'group' && !ctx.isGroup) continue;

    const kw = String(rule.keyword || '').trim();
    if (!kw) continue;

    let isMatch = false;
    if (rule.matchType === 'exact') {
      isMatch = lower === kw.toLowerCase();
    } else if (rule.matchType === 'startsWith') {
      isMatch = lower.startsWith(kw.toLowerCase());
    } else if (rule.matchType === 'regex') {
      try {
        const re = new RegExp(kw, 'i');
        isMatch = re.test(text);
      } catch {
        isMatch = false;
      }
    } else {
      isMatch = lower.includes(kw.toLowerCase());
    }

    if (!isMatch) continue;

    if (!dryRun && rule.cooldownSec > 0) {
      const cdKey = `${rule.id}:${ctx.sender || 'anon'}`;
      const last = cooldownMap.get(cdKey) || 0;
      if (Date.now() - last < rule.cooldownSec * 1000) {
        continue;
      }
      cooldownMap.set(cdKey, Date.now());
    }

    if (!dryRun) {
      rule.hitCount = Number(rule.hitCount || 0) + 1;
      rule.lastTriggeredAt = new Date().toISOString();
      saveAutoReplies(rules);
    }

    return {
      rule,
      reply: renderTemplate(rule.reply, ctx),
    };
  }

  return null;
}

export default async function on({ ev }) {
  ev.on(
    {
      cmd: ['autoreply', 'ar'],
      listmenu: ['autoreply'],
      tag: 'owner',
      isOwner: true,
      desc: 'Kelola aturan auto-reply WhatsApp langsung dari chat atau dashboard',
    },
    async ({ cht, args }) => {
      const cfg = getConfig();
      const prefix = cfg.prefix || '.';
      const raw = normalizeArgs(args);
      const [subCmd, ...rest] = raw.split(/\s+/);
      const action = (subCmd || 'list').toLowerCase();
      const rules = getAutoReplies();

      if (action === 'list') {
        if (rules.length === 0) {
          return cht.reply(`Belum ada aturan auto-reply.\nTambah via dashboard atau ketik:\n*${prefix}ar add keyword|balasan*`);
        }
        const rows = rules.map(
          (r, i) =>
            `│ ${i + 1}. *${r.keyword}* [${r.matchType}] ${r.enabled ? '✅' : '⏸️'}\n│    ↳ Scope: ${r.scope} · Hits: ${r.hitCount || 0}`
        );
        return cht.reply(
          [
            `╭───〔 *DAFTAR AUTO-REPLY* 〕───╮`,
            ...rows,
            `╰────────────────────────────╯`,
            `Gunakan *${prefix}ar add keyword|balasan* atau kelola di Dashboard.`,
          ].join('\n')
        );
      }

      if (action === 'add') {
        const payload = rest.join(' ');
        const [kw, ...replyParts] = payload.split('|');
        const replyText = replyParts.join('|').trim();
        if (!kw?.trim() || !replyText) {
          return cht.reply(`Format salah!\nContoh: *${prefix}ar add harga|Daftar harga tersedia di starpit.my.id*`);
        }
        const newRule = {
          id: `ar-${Date.now()}`,
          keyword: kw.trim(),
          matchType: 'contains',
          reply: replyText,
          scope: 'all',
          cooldownSec: 15,
          enabled: true,
          hitCount: 0,
          lastTriggeredAt: null,
        };
        rules.unshift(newRule);
        saveAutoReplies(rules);
        return cht.reply(`✅ Auto-reply untuk *"${newRule.keyword}"* berhasil ditambahkan.`);
      }

      if (action === 'del' || action === 'delete') {
        const idx = parseInt(rest[0], 10) - 1;
        if (isNaN(idx) || !rules[idx]) {
          return cht.reply(`Nomor rule tidak valid. Cek dengan *${prefix}ar list*`);
        }
        const [removed] = rules.splice(idx, 1);
        saveAutoReplies(rules);
        return cht.reply(`🗑️ Auto-reply *"${removed.keyword}"* dihapus.`);
      }

      return cht.reply(
        `Panduan Auto-Reply:\n• *${prefix}ar list* — Lihat semua rule\n• *${prefix}ar add kata|balasan* — Tambah rule\n• *${prefix}ar del <nomor>* — Hapus rule`
      );
    }
  );
}
