import {
  getConfig,
  getOrCreateUser,
  getUsers,
  saveUsers,
  getPanenSaldo,
  addPanenSaldo,
} from '../lib/store.js';
import { formatDuration, formatRupiah, getKasta } from '../lib/helpers.js';

export default async function on({ ev }) {
  ev.on(
    {
      cmd: ['me', 'profile', 'profil', 'saldo', 'energy'],
      listmenu: ['me', 'profile', 'saldo'],
      tag: 'core',
      desc: 'Menampilkan profil pengguna, energy, saldo ATM, dan kasta',
    },
    async ({ cht, is }) => {
      const cfg = getConfig();
      const prefix = cfg.prefix || '.';
      const user = getOrCreateUser(cht.sender, cht.pushName);
      const saldo = getPanenSaldo(cht.sender);
      const kasta = getKasta(saldo);
      const phone = cht.sender.split('@')[0];
      const role = is?.owner ? 'Owner' : is?.premium ? 'Premium' : 'Member';
      const regDate = user.registeredAt
        ? new Date(user.registeredAt).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : '-';

      const text = [
        `╭───〔 *PROFIL PENGGUNA* 〕───╮`,
        `│ 👤 Nama     : ${user.name}`,
        `│ 📱 Nomor    : ${phone}`,
        `│ 🎖️ Status   : ${role}`,
        `│ 🏰 Kasta    : ${kasta.emoji} ${kasta.title}`,
        `╰────────────────────────────╯`,
        '',
        `╭───〔 *STATISTIK AKUN* 〕───╮`,
        `│ ⚡ Energy   : ${Number(user.energy || 0).toLocaleString('id-ID')}`,
        `│ 🎟️ Limit    : ${user.limit ?? 25} / ${user.maxLimit ?? 25}`,
        `│ 💰 Saldo ATM: ${formatRupiah(saldo)}`,
        `│ 📊 Command  : ${user.commandsUsed || 0} digunakan`,
        `│ 📅 Terdaftar: ${regDate}`,
        `╰────────────────────────────╯`,
        '',
        `💡 Ketik *${prefix}daily* untuk klaim bonus harian`,
        `💡 Ketik *${prefix}menu* untuk melihat semua fitur`,
        `_Powered by ${cfg.developer}_`,
      ].join('\n');

      return cht.reply(text);
    }
  );

  ev.on(
    {
      cmd: ['daily', 'claim'],
      listmenu: ['daily'],
      tag: 'core',
      desc: 'Klaim bonus energy dan saldo ATM harian',
    },
    async ({ cht }) => {
      const cfg = getConfig();
      const users = getUsers();
      const user = getOrCreateUser(cht.sender, cht.pushName);
      const cooldownMs = 24 * 60 * 60 * 1000;
      const now = Date.now();
      const elapsed = now - Number(user.lastDaily || 0);

      if (elapsed < cooldownMs) {
        const remaining = formatDuration(cooldownMs - elapsed);
        return cht.reply(
          `⏳ Kamu sudah klaim bonus harian.\nSilakan tunggu *${remaining}* lagi untuk klaim berikutnya.`
        );
      }

      const bonusEnergy = Number(cfg.dailyEnergy || 50);
      const bonusSaldo = Number(cfg.dailySaldo || 100000);

      users[cht.sender] = {
        ...user,
        energy: Number(user.energy || 0) + bonusEnergy,
        limit: user.maxLimit || 25,
        lastDaily: now,
      };
      saveUsers(users);
      if (global.Data?.users) global.Data.users = users;

      const newSaldo = addPanenSaldo(cht.sender, bonusSaldo);

      return cht.reply(
        [
          `╭───〔 *KLAIM HARIAN BERHASIL* 〕───╮`,
          `│ ⚡ +${bonusEnergy} Energy (Total: ${users[cht.sender].energy})`,
          `│ 💰 +${formatRupiah(bonusSaldo)} Saldo ATM`,
          `│ 🏦 Saldo Sekarang: ${formatRupiah(newSaldo)}`,
          `│ 🎟️ Limit direset ke ${users[cht.sender].limit}`,
          `╰────────────────────────────────╯`,
          `_Powered by ${cfg.developer}_`,
        ].join('\n')
      );
    }
  );
}
