import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  downloadContentFromMessage,
} from '@whiskeysockets/baileys';

import { initGlobals, createExpHelpers } from './lib/bootstrap.js';
import { createEventBus } from './lib/eventBus.js';
import { BOT_ROOT, getConfig, getOrCreateUser, getUsers, saveUsers } from './lib/store.js';
import { ResponseCache, RateLimiter } from './lib/helpers.js';
import { matchAutoReply } from './plugins/core-autoreply.js';

initGlobals();

const START_TIME = Date.now();
const cache = new ResponseCache(500);
const rateLimiter = new RateLimiter();
const usePairing = process.argv.includes('--pairing') || Boolean(process.env.PAIRING_NUMBER);

async function loadPlugins(ev, sampleCtx) {
  const pluginsDir = path.join(BOT_ROOT, 'plugins');
  const files = fs.readdirSync(pluginsDir).filter((f) => f.endsWith('.js')).sort();
  const cfg = getConfig();
  const disabled = new Set(cfg.disabledPlugins || []);

  const loaded = [];
  for (const file of files) {
    if (disabled.has(file)) continue;
    try {
      const mod = await import(pathToFileURL(path.join(pluginsDir, file)).href);
      if (typeof mod.default === 'function') {
        await mod.default({
          ...sampleCtx,
          ev: {
            on: (meta, fn) => ev.on({ ...meta, _pluginFile: file }, fn),
          },
        });
        loaded.push(file);
      }
    } catch (err) {
      console.error(`[Plugin Load Error] ${file}:`, err.message);
    }
  }
  return loaded;
}

function extractText(msg) {
  const m = msg.message;
  if (!m) return '';
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.buttonsResponseMessage?.selectedButtonId ||
    m.listResponseMessage?.singleSelectReply?.selectedRowId ||
    ''
  );
}

async function downloadMediaFromMsg(m) {
  if (!m) return null;
  const type = Object.keys(m).find((k) => /imageMessage|videoMessage|audioMessage|stickerMessage/.test(k));
  if (!type) return null;
  const stream = await downloadContentFromMessage(m[type], type.replace('Message', ''));
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function startBot() {
  const cfg = getConfig();
  const authDir = path.join(BOT_ROOT, 'session');
  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    auth: state,
    browser: ['StarpitBot MD', 'Chrome', '2.4.0'],
    printQRInTerminal: !usePairing,
  });

  if (usePairing && !sock.authState.creds.registered) {
    const phone = (process.env.PAIRING_NUMBER || cfg.ownerNumber || '').replace(/\D/g, '');
    if (phone) {
      setTimeout(async () => {
        const code = await sock.requestPairingCode(phone);
        console.log(`\n[StarpitBot Pairing Code]: ${code}\n`);
      }, 3000);
    }
  }

  sock.ev.on('creds.update', saveCreds);

  const expHelpers = createExpHelpers(sock);
  const Exp = Object.assign(sock, expHelpers, {
    startTime: START_TIME,
    cache,
    rateLimiter,
    groupMembers: [],
  });

  const ev = createEventBus();
  const dummyCht = { id: '', sender: '', pushName: '', q: '', cmd: '', reply: async () => {}, edit: async () => {}, delete: async () => {} };
  const loadedPlugins = await loadPlugins(ev, { cht: dummyCht, Exp, store: {}, ev, is: {} });
  Exp.eventBus = ev;
  Exp.loadedPlugins = loadedPlugins;

  console.log(`\n[StarpitBot MD] ${loadedPlugins.length} plugins dimuat | Developer: ${cfg.developer}\n`);

  // Periodic performance optimization (prune expired caches & stale game sessions)
  const pruneMs = Math.max(5, cfg.performance?.pruneIntervalMinutes || 30) * 60 * 1000;
  setInterval(() => {
    cache.pruneExpired();
    rateLimiter.prune();
  }, pruneMs);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr && !usePairing) qrcode.generate(qr, { small: true });
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code !== DisconnectReason.loggedOut) {
        setTimeout(() => startBot(), 3000);
      }
    } else if (connection === 'open') {
      console.log(`[StarpitBot MD] Terhubung ke WhatsApp sebagai ${sock.user?.name || cfg.botName}`);
    }
  });

  sock.ev.on('call', async (calls) => {
    const liveCfg = getConfig();
    if (!liveCfg.antiCall) return;
    for (const c of calls) {
      if (c.status === 'offer') {
        await sock.rejectCall(c.id, c.from).catch(() => {});
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    const msg = messages?.[0];
    if (!msg?.message || msg.key.remoteJid === 'status@broadcast') return;

    const liveCfg = getConfig();
    const id = msg.key.remoteJid;
    const isGroup = id.endsWith('@g.us');
    const sender = isGroup ? (msg.key.participant || id) : id;
    const pushName = msg.pushName || 'Pengguna';
    const body = extractText(msg).trim();

    if (liveCfg.autoRead) {
      await sock.readMessages([msg.key]).catch(() => {});
    }

    const ownerClean = String(liveCfg.ownerNumber || '').replace(/\D/g, '');
    const senderClean = sender.split('@')[0];
    const isOwner = msg.key.fromMe || (ownerClean && senderClean === ownerClean);

    if (liveCfg.mode === 'self' && !isOwner) return;

    const user = getOrCreateUser(sender, pushName);
    const prefix = liveCfg.prefix || '.';

    const cht = {
      id,
      chat: id,
      sender,
      pushName,
      key: msg.key,
      msg: body,
      msgTimestamp: msg.messageTimestamp,
      reply: async (text, extra = {}) => {
        return sock.sendMessage(id, { text: String(text), ...extra }, { quoted: msg });
      },
      edit: async (text, key) => {
        if (key) {
          return sock.sendMessage(id, { text: String(text), edit: key }).catch(() => sock.sendMessage(id, { text: String(text) }, { quoted: msg }));
        }
        return sock.sendMessage(id, { text: String(text) }, { quoted: msg });
      },
      delete: async (key) => {
        if (key) return sock.sendMessage(id, { delete: key }).catch(() => {});
      },
    };

    const isCmd = body.startsWith(prefix);
    if (!isCmd) {
      if (liveCfg.autoReplyEnabled && body) {
        const matched = matchAutoReply(body, {
          sender,
          name: pushName,
          isGroup,
          config: liveCfg,
          startTime: START_TIME,
        });
        if (matched) {
          await cht.reply(matched.reply);
        }
      }
      return;
    }

    const cooldown = liveCfg.performance?.rateLimitCooldownMs || 1500;
    const rate = rateLimiter.check(sender, isOwner ? 0 : cooldown);
    if (!rate.allowed) return;

    const withoutPrefix = body.slice(prefix.length).trim();
    const parts = withoutPrefix.split(/\s+/);
    const cmd = (parts.shift() || '').toLowerCase();
    const q = withoutPrefix.slice(cmd.length).trim();
    cht.cmd = cmd;
    cht.q = q;
    cht.args = q;

    const quotedRaw = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const media = await downloadMediaFromMsg(quotedRaw || msg.message);
    if (quotedRaw) {
      cht.quoted = {
        text: quotedRaw.conversation || quotedRaw.extendedTextMessage?.text || '',
        mtype: Object.keys(quotedRaw)[0] || '',
        download: async () => downloadMediaFromMsg(quotedRaw),
      };
    }

    let isAdmin = false;
    if (isGroup) {
      try {
        const meta = await sock.groupMetadata(id);
        Exp.groupMembers = meta.participants || [];
        const p = meta.participants?.find((x) => x.id === sender);
        isAdmin = Boolean(p?.admin);
      } catch {
        Exp.groupMembers = [];
      }
    }

    const sentWait = await sock.sendMessage(id, { react: { text: '⚡', key: msg.key } }).catch(() => null);
    global.keys[sender] = msg.key;

    try {
      const handled = await ev.dispatch(cmd, {
        cht,
        Exp,
        store: {},
        ev,
        args: q,
        urls: q.match(/https?:\/\/[^\s]+/gi) || [],
        media,
        is: {
          owner: isOwner,
          group: isGroup,
          admin: isAdmin,
          premium: Boolean(user.premium || isOwner),
        },
      });
      if (handled) {
        const users = getUsers();
        if (users[sender]) {
          users[sender].commandsUsed = (users[sender].commandsUsed || 0) + 1;
          saveUsers(users);
        }
      }
    } catch (err) {
      console.error(`[Command Error] .${cmd}:`, err);
      await cht.reply(`Terjadi kesalahan saat menjalankan perintah *.${cmd}*: ${err.message}`);
    } finally {
      if (sentWait) {
        sock.sendMessage(id, { react: { text: '', key: msg.key } }).catch(() => {});
      }
    }
  });
}

startBot().catch((err) => {
  console.error('[Fatal Bot Error]:', err);
});
