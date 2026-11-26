import { getConfig, getAutoReplies, getOrCreateUser, getPanenSaldo } from '../lib/store.js';
import { formatDuration, formatRupiah, normalizeArgs } from '../lib/helpers.js';

const CATEGORY_LABELS = {
  core: 'Utama & Profil',
  ai: 'AI & Image Edit',
  art: 'AI Art & Filter',
  anime: 'Anime & Donghua',
  cerpen: 'Cerita Pendek',
  downloader: 'Media Downloader',
  ephoto: 'Text & Logo Maker',
  gacha: 'Kasino & Taruhan',
  game: 'Mini Game',
  group: 'Manajemen Grup',
  image: 'Wallpaper & Gambar',
  maker: 'Avatar & Lobby Maker',
  owner: 'Kontrol Owner',
  random: 'Hiburan & Primbon',
  rpg: 'RPG & Peringkat',
  search: 'Pencarian & Info',
  sticker: 'Stiker WhatsApp',
  tools: 'Utilitas & Tools',
};

export default async function on({ ev, Exp }) {
  ev.on(
    {
      cmd: ['menu', 'help', 'allmenu'],
      listmenu: ['menu', 'allmenu'],
      tag: 'core',
      desc: 'Menampilkan daftar menu bot terstruktur',
    },
    async ({ cht, args, is }) => {
      const cfg = getConfig();
      const prefix = cfg.prefix || '.';
      const query = normalizeArgs(args).toLowerCase();
      const user = getOrCreateUser(cht.sender, cht.pushName);
      const saldo = getPanenSaldo(cht.sender);
      const catalog = Exp.eventBus?.getCatalog() || { categories: {}, totalCommands: 0 };
      const activeAutoReplies = getAutoReplies().filter((r) => r.enabled).length;
      const uptime = formatDuration(Date.now() - (Exp.startTime || Date.now()));
      const roleLabel = is?.owner ? 'Owner' : is?.premium ? 'Premium' : 'Member';

      const cacheKey = `menu:${cht.cmd}:${query}:${roleLabel}`;
      if (cfg.performance?.cacheEnabled && Exp.cache && cht.cmd !== 'menu') {
        const cached = Exp.cache.get(cacheKey);
        if (cached) return cht.reply(cached);
      }

      const categoryKeys = Object.keys(catalog.categories).sort();

      // Category-filtered menu: .menu <kategori>
      if (cht.cmd !== 'allmenu' && query) {
        const matchedCat = categoryKeys.find(
          (k) => k === query || (CATEGORY_LABELS[k] || '').toLowerCase().includes(query)
        );
        if (!matchedCat) {
          return cht.reply(
            `Kategori *${query}* tidak ditemukan.\n\nKategori tersedia:\n${categoryKeys
              .map((k) => `• *${prefix}menu ${k}* (${catalog.categories[k].length})`)
              .join('\n')}`
          );
        }

        const items = catalog.categories[matchedCat] || [];
        const label = CATEGORY_LABELS[matchedCat] || matchedCat.toUpperCase();
        const lines = items.map((item) => {
          const tags = [
            item.energy > 0 ? `⚡${item.energy}` : null,
            item.premium ? 'VIP' : null,
            item.isOwner ? 'Owner' : null,
            item.isGroup ? 'Grup' : null,
          ]
            .filter(Boolean)
            .join(' · ');
          return `│ ▸ *${prefix}${item.name}*${tags ? ` _(${tags})_` : ''}`;
        });

        const text = [
          `╭───〔 *MENU ${label.toUpperCase()}* 〕───╮`,
          `│ Total Fitur : ${items.length} perintah`,
          `│ Prefix      : ${prefix}`,
          `╰──────────────────────────╯`,
          '',
          `╭───〔 *DAFTAR PERINTAH* 〕───╮`,
          ...lines,
          `╰──────────────────────────╯`,
          '',
          `💡 Ketik *${prefix}menu* untuk kembali ke kategori utama`,
          `_Developed by ${cfg.developer}_`,
        ].join('\n');

        return cht.reply(text);
      }

      // Full menu (.allmenu)
      if (cht.cmd === 'allmenu') {
        const sections = categoryKeys.map((cat) => {
          const label = CATEGORY_LABELS[cat] || cat.toUpperCase();
          const items = catalog.categories[cat] || [];
          const rows = items.map((item) => `│ ▸ ${prefix}${item.name}`);
          return [
            `╭───〔 *${label.toUpperCase()}* (${items.length}) 〕`,
            ...rows,
            `╰────────────────────`,
          ].join('\n');
        });

        const fullText = [
          `╭───〔 *${cfg.botName.toUpperCase()}* 〕───╮`,
          `│ Halo, *${user.name}* (${roleLabel})`,
          `│ Energy : ${user.energy}  |  Saldo : ${formatRupiah(saldo)}`,
          `│ Plugin : ${Exp.loadedPlugins?.length || 29} aktif  |  Fitur : ${catalog.totalCommands}`,
          `╰──────────────────────────╯`,
          '',
          ...sections,
          '',
          `_Developed by ${cfg.developer}_`,
        ].join('\n');

        if (cfg.performance?.cacheEnabled && Exp.cache) {
          Exp.cache.set(cacheKey, fullText, cfg.performance.cacheTtlSeconds || 300);
        }
        return cht.reply(fullText);
      }

      // Default compact & organized .menu
      const catLines = categoryKeys.map((cat) => {
        const label = CATEGORY_LABELS[cat] || cat;
        const count = catalog.categories[cat].length;
        return `│ ▸ *${prefix}menu ${cat}* — ${label} (${count})`;
      });

      const menuText = [
        `╭───〔 *${cfg.botName.toUpperCase()}* 〕───╮`,
        `│ 👋 Halo, *${user.name}*`,
        `│ ⚡ Energy : ${user.energy}`,
        `│ 💰 Saldo  : ${formatRupiah(saldo)}`,
        `│ 🏷️ Status : ${roleLabel}`,
        `╰──────────────────────────╯`,
        '',
        `╭───〔 *RINGKASAN BOT* 〕───╮`,
        `│ • Prefix    : ${prefix}`,
        `│ • Mode      : ${cfg.mode === 'self' ? 'Self' : 'Public'}`,
        `│ • Plugin    : ${Exp.loadedPlugins?.length || 29} aktif`,
        `│ • Fitur     : ${catalog.totalCommands} perintah`,
        `│ • AutoReply : ${activeAutoReplies} rule aktif`,
        `│ • Uptime    : ${uptime}`,
        `│ • Developer : ${cfg.developer}`,
        `╰──────────────────────────╯`,
        '',
        `Ketik *${prefix}menu <kategori>* untuk buka kategori,`,
        `atau *${prefix}allmenu* untuk lihat semua perintah.`,
        '',
        `╭───〔 *KATEGORI MENU* 〕───╮`,
        ...catLines,
        `╰──────────────────────────╯`,
        '',
        `📌 *Pintasan Cepat:*`,
        `• *${prefix}me* — Profil & statistik akun kamu`,
        `• *${prefix}info* — Informasi sistem & performa bot`,
        `• *${prefix}owner* — Kontak & website developer`,
        `• *${prefix}daily* — Klaim bonus energy & saldo harian`,
        '',
        `_Developed by ${cfg.developer}_`,
      ].join('\n');

      return cht.reply(menuText);
    }
  );
}
