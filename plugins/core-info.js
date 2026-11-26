import os from 'os';
import { getConfig, getAutoReplies, getUsers } from '../lib/store.js';
import { formatDuration } from '../lib/helpers.js';

export default async function on({ ev, Exp }) {
  ev.on(
    {
      cmd: ['info', 'infobot', 'status', 'botinfo'],
      listmenu: ['info', 'infobot'],
      tag: 'core',
      desc: 'Informasi lengkap bot, performa server, dan developer',
    },
    async ({ cht }) => {
      const start = Date.now();
      const cfg = getConfig();
      const mem = process.memoryUsage();
      const heapUsed = (mem.heapUsed / 1024 / 1024).toFixed(1);
      const heapTotal = (mem.heapTotal / 1024 / 1024).toFixed(1);
      const rss = (mem.rss / 1024 / 1024).toFixed(1);
      const uptime = formatDuration(Date.now() - (Exp.startTime || Date.now()));
      const catalog = Exp.eventBus?.getCatalog() || { totalCommands: 0 };
      const activeAutoReplies = getAutoReplies().filter((r) => r.enabled).length;
      const totalUsers = Object.keys(getUsers()).length;
      const cacheStats = Exp.cache?.stats() || { hitRate: 100, size: 0 };
      const latency = Math.max(1, Date.now() - start);

      const text = [
        `╭───〔 *INFORMASI BOT* 〕───╮`,
        `│ 🤖 Nama Bot  : ${cfg.botName}`,
        `│ ⚙️ Versi     : ${cfg.version} (Baileys ESM)`,
        `│ 🌐 Mode      : ${cfg.mode === 'self' ? 'Self' : 'Public'}`,
        `│ 🔑 Prefix    : ${cfg.prefix}`,
        `│ ⏱️ Uptime    : ${uptime}`,
        `│ ⚡ Latency   : ${latency} ms`,
        `╰──────────────────────────╯`,
        '',
        `╭───〔 *PERFORMA SISTEM* 〕───╮`,
        `│ 💾 Heap RAM  : ${heapUsed} MB / ${heapTotal} MB`,
        `│ 📦 RSS Mem   : ${rss} MB`,
        `│ 🖥️ Platform  : ${os.platform()} (${os.arch()})`,
        `│ 🧩 Plugin    : ${Exp.loadedPlugins?.length || 29} aktif`,
        `│ 🛠️ Fitur     : ${catalog.totalCommands} perintah`,
        `│ 👥 Pengguna  : ${totalUsers} terdaftar`,
        `│ 🤖 AutoReply : ${activeAutoReplies} rule aktif`,
        `│ 🔁 Cache Hit : ${cacheStats.hitRate}% (${cacheStats.size} entri)`,
        `╰──────────────────────────╯`,
        '',
        `╭───〔 *DEVELOPER RESMI* 〕───╮`,
        `│ 👨‍💻 Developer : ${cfg.developer}`,
        `│ 🌍 Website   : ${cfg.developerUrl}`,
        `│ ✉️ Kontak    : ${cfg.supportEmail}`,
        `╰───────────────────────────╯`,
      ].join('\n');

      return cht.reply(text);
    }
  );

  ev.on(
    {
      cmd: ['owner', 'dev', 'developer', 'creator'],
      listmenu: ['owner', 'developer'],
      tag: 'core',
      desc: 'Informasi pengembang & owner bot',
    },
    async ({ cht }) => {
      const cfg = getConfig();
      const text = [
        `╭───〔 *DEVELOPER & OWNER* 〕───╮`,
        `│ 👨‍💻 Developer : ${cfg.developer}`,
        `│ 🌍 Website   : ${cfg.developerUrl}`,
        `│ 👤 Owner Bot : ${cfg.ownerName}`,
        `│ 📱 WhatsApp  : https://wa.me/${String(cfg.ownerNumber || '').replace(/\D/g, '')}`,
        `│ ✉️ Email     : ${cfg.supportEmail}`,
        `╰──────────────────────────────╯`,
        '',
        `Bot ini dirapikan, dioptimasi, dan dilengkapi dashboard manajemen oleh *${cfg.developer}*.`,
      ].join('\n');

      return cht.reply(text);
    }
  );

  ev.on(
    {
      cmd: ['ping', 'speed', 'runtime'],
      listmenu: ['ping', 'runtime'],
      tag: 'core',
      desc: 'Cek kecepatan respon dan waktu aktif bot',
    },
    async ({ cht }) => {
      const t0 = performance.now();
      const uptime = formatDuration(Date.now() - (Exp.startTime || Date.now()));
      const cfg = getConfig();
      const rtt = Math.max(1, Math.round(performance.now() - t0));

      return cht.reply(
        [
          `╭───〔 *STATUS KECEPATAN* 〕───╮`,
          `│ ⚡ Respon : ${rtt} ms`,
          `│ ⏱️ Uptime : ${uptime}`,
          `│ 🧠 RAM    : ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)} MB`,
          `╰────────────────────────────╯`,
          `_Powered by ${cfg.developer}_`,
        ].join('\n')
      );
    }
  );
}
