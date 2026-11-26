const { sKata } = await (fol[2] + 'sambung-kata.js').r();

async function genKata() {
  let json = await sKata();
  let result = json.kata;
  let attempts = 0;
  while (result.length < 6 && attempts < 10) {
    attempts++;
    json = await sKata();
    result = json.kata;
  }
  return result;
}

function filter(text) {
  const mati = ['q', 'w', 'r', 't', 'y', 'p', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'z', 'x', 'c', 'v', 'b', 'n', 'm'];
  if (text.length < 3) return text;
  if (/([qwrtypsdfghjklzxcvbnm][aiueo]ng)$/.test(text)) return /([qwrtypsdfghjklzxcvbnm][aiueo]ng)$/.exec(text)[0];
  if (/([aiueo][aiueo]([qwrtypsdfghjklzxcvbnm]|ng)?)$/i.test(text)) {
    if (/(ng)$/i.test(text)) return text.substring(text.length - 3);
    if (/([qwrtypsdfghjklzxcvbnm])$/i.test(text)) return text.substring(text.length - 2);
    return text.substring(text.length - 1);
  }
  const res = Array.from(text).filter((v) => mati.includes(v));
  const resu = res[res.length - 1];
  if (!resu) return text.slice(-2);
  const misah = text.split(resu);
  return resu + (misah[misah.length - 1] || '');
}

const getRandomReward = () => Math.floor(Math.random() * 8) + 8;

export default async function on({ Exp, ev }) {
  const { func } = Exp;

  ev.on({ cmd: ['sambungkata', 'skata'], listmenu: ['sambungkata'], tag: 'game' }, async ({ cht }) => {
    const { sender } = cht;
    const chat = cht.id;
    Data.preferences[chat] = Data.preferences[chat] || {};
    const metadata = Data.preferences[chat];
    const args = (cht.q || '').trim().split(/\s+/);
    const value = args[0]?.toLowerCase();

    if (metadata.game && Date.now() >= metadata.game.endTime) delete metadata.game;

    try {
      if (value === 'join') {
        if (!metadata.game) {
          metadata.game = {
            type: 'sambungkata',
            owner: sender,
            status: false,
            startTime: Date.now(),
            endTime: Date.now() + 600000,
            turn: 0,
            player: [{ id: sender, number: 1, score: 0, kesempatan: 3, eliminated: false, hasAnswered: false }],
            kata: '',
            usedWords: [],
            perTurnTime: 30000,
            currentReward: 0,
            filter,
            creator: { name: cht.pushName, id: sender },
          };
          return cht.reply('Berhasil masuk room Sambung Kata! Jumlah pemain: 1');
        }
        if (metadata.game.status) return cht.reply('Permainan sudah dimulai.');
        if (metadata.game.player.length >= 5) return cht.reply('Room penuh (maks 5).');
        if (metadata.game.player.some((p) => p.id === sender)) return cht.reply('Kamu sudah join.');

        metadata.game.player.push({
          id: sender,
          number: metadata.game.player.length + 1,
          score: 0,
          kesempatan: 3,
          eliminated: false,
          hasAnswered: false,
        });
        return cht.reply(`Berhasil masuk! Jumlah pemain: ${metadata.game.player.length}`);
      }

      if (value === 'start') {
        if (!metadata.game) return cht.reply('Belum ada sesi. Ketik *.skata join*');
        if (metadata.game.player.length < 2) return cht.reply('Minimal butuh 2 pemain.');
        if (metadata.game.owner !== sender) return cht.reply('Hanya pembuat room yang bisa start.');
        metadata.game.status = true;
        metadata.game.kata = await genKata();
        metadata.game.usedWords = [metadata.game.kata];
        metadata.game.currentReward = getRandomReward();
        const currentPlayer = metadata.game.player[0];
        const awalan = filter(metadata.game.kata);

        await cht.reply(
          `SAMBUNG KATA DIMULAI!\nGiliran: @${currentPlayer.id.split('@')[0]}\nKata: *${metadata.game.kata.toUpperCase()}*\nCarilah kata berawalan *${awalan.toUpperCase()}*`,
          { mentions: [currentPlayer.id] }
        );
        return;
      }

      if (value === 'delete') {
        if (!metadata.game) return cht.reply('Tidak ada sesi permainan.');
        if (metadata.game.owner !== sender) return cht.reply('Hanya host yang bisa hapus sesi.');
        delete metadata.game;
        return cht.reply('Sesi permainan dihapus.');
      }

      if (value === 'player') {
        if (!metadata.game) return cht.reply('Tidak ada sesi permainan.');
        const list = metadata.game.player.map((p, i) => `${i + 1}. @${p.id.split('@')[0]} (${p.score} Energy)`).join('\n');
        return cht.reply(`*LIST PLAYER*\n${list}`, { mentions: metadata.game.player.map((p) => p.id) });
      }

      return cht.reply(
        '*⬡ SAMBUNG KATA*\n\n• *.skata join* — Buat / gabung room\n• *.skata start* — Mulai permainan\n• *.skata player* — Daftar pemain\n• *.skata delete* — Hapus sesi'
      );
    } catch (err) {
      cht.reply(`Terjadi kesalahan: ${err.message}`);
    }
  });
}
