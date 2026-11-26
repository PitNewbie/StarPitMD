import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { BOT_ROOT, DATA_DIR, getConfig, getUsers, saveUsers } from './store.js';
import { sleep, formatDuration, ensureDir } from './helpers.js';

const require = createRequire(import.meta.url);

// Provide helper modules expected by the modular ESM plugins
export function initGlobals() {
  ensureDir(path.join(BOT_ROOT, 'assets'));
  ensureDir(path.join(BOT_ROOT, 'toolkit', 'db'));
  ensureDir(path.join(BOT_ROOT, 'toolkit', 'yuuki'));
  ensureDir(path.join(BOT_ROOT, 'lib', 'compat'));

  const botPanen = path.join(DATA_DIR, 'panen.json');
  const toolkitPanen = path.join(BOT_ROOT, 'toolkit', 'db', 'panen.json');
  if (fs.existsSync(botPanen) && !fs.existsSync(toolkitPanen)) {
    fs.copyFileSync(botPanen, toolkitPanen);
  }

  global.sleep = sleep;
  global.keys = global.keys || {};
  global.fol = [
    path.join(BOT_ROOT, 'lib', 'compat') + path.sep,
    path.join(BOT_ROOT, 'plugins') + path.sep,
    path.join(BOT_ROOT, 'lib', 'compat') + path.sep,
    path.join(BOT_ROOT, 'assets') + path.sep,
  ];

  global.api = {
    xterm: {
      url: process.env.XTERM_API_URL || 'https://api.xterm.ai',
      key: process.env.XTERM_API_KEY || '',
    },
  };

  const cfg = getConfig();
  global.Data = global.Data || {
    users: getUsers(),
    preferences: {},
    ulartangga: {},
    spinner: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'],
    infos: {
      botName: cfg.botName,
      developer: cfg.developer,
      messages: {
        wait: '⏳ Sedang memproses permintaan kamu...',
        sending: '📤 Sedang mengirim hasil...',
        error: '❌ Terjadi kesalahan saat memproses permintaan.',
      },
      ai: {
        isPrompt: 'Masukkan prompt gambar!\nContoh: .dalle3 cyberpunk cat',
        isQuery: 'Masukkan pertanyaan atau perintah analisis gambar!',
        filters: 'Masukkan nama filter yang valid.',
        failTryImage: 'Gagal memproses gambar. Coba lagi beberapa saat.',
      },
    },
  };

  if (!String.prototype.import) {
    // eslint-disable-next-line no-extend-native
    String.prototype.import = function () {
      const modName = String(this);
      if (modName === 'baileys') {
        try {
          return require('@whiskeysockets/baileys');
        } catch {
          return {};
        }
      }
      return import(modName);
    };
  }

  if (!String.prototype.r) {
    // eslint-disable-next-line no-extend-native
    String.prototype.r = async function () {
      const target = String(this);
      if (fs.existsSync(target)) {
        return import('file://' + path.resolve(target));
      }
      return {};
    };
  }

  if (!String.prototype.extractMentions) {
    // eslint-disable-next-line no-extend-native
    String.prototype.extractMentions = function () {
      const matches = String(this).match(/@(\d{5,16})/g);
      return matches ? matches.map((m) => m.slice(1) + '@s.whatsapp.net') : [];
    };
  }
}

export function createExpHelpers(sock) {
  return {
    func: {
      minimizeImage: async (buf) => buf,
      getBuffer: async (url) => {
        const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return Buffer.from(await res.arrayBuffer());
      },
      getName: async (jid) => {
        const users = getUsers();
        return users[jid]?.name || jid.split('@')[0];
      },
      getGroupMetadata: async (jid, client) => {
        try {
          return await (client || sock).groupMetadata(jid);
        } catch {
          return null;
        }
      },
      newDate: () => new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
      formatDuration,
      archiveMemories: {
        get: (jid) => {
          const users = getUsers();
          return users[jid] || { energy: 100 };
        },
        addEnergy: (jid, delta) => {
          const users = getUsers();
          if (!users[jid]) users[jid] = { id: jid, name: jid.split('@')[0], energy: 100 };
          users[jid].energy = Math.max(0, Number(users[jid].energy || 0) + Number(delta));
          saveUsers(users);
          global.Data.users = users;
          return users[jid].energy;
        },
      },
    },
    minusEnergy: (jid, amount) => {
      const users = getUsers();
      if (!users[jid]) users[jid] = { id: jid, name: jid.split('@')[0], energy: 100 };
      users[jid].energy = Math.max(0, Number(users[jid].energy || 0) - Number(amount));
      saveUsers(users);
      global.Data.users = users;
    },
  };
}

export async function uploadToTmpFiles(buffer, filename = 'image.jpg') {
  const form = new FormData();
  form.append('file', new Blob([buffer]), filename);
  const res = await fetch('https://tmpfiles.org/api/v1/upload', {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json();
  const url = data?.data?.url;
  if (!url) throw new Error('Gagal mengunggah file ke tmpfiles');
  return url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
}
