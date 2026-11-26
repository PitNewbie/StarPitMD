import Jimp from 'jimp';

const { drawBoard } = await (fol[2] + 'ular_tangga.js').r();

const resize = async (image, width, height) => {
  try {
    const read = await Jimp.read(image);
    return await read.resize(width, height).getBufferAsync(Jimp.MIME_JPEG);
  } catch {
    return Buffer.alloc(0);
  }
};

const getRandom = (array) => array[Math.floor(Math.random() * array.length)];

const data = [
  {
    map: 'https://telegra.ph/file/46a0c38104f79cdbfe83f.jpg',
    ladders: {
      2: 38, 7: 14, 8: 31, 15: 26, 21: 42, 28: 84, 36: 44, 51: 67, 78: 98, 71: 91, 87: 94,
      16: 6, 46: 25, 49: 11, 62: 19, 64: 60, 74: 53, 89: 68, 92: 88, 95: 75, 99: 80,
    },
    name: 'Classic',
    stabil_x: 20,
    stabil_y: 20,
  },
];

const thumb = 'https://c.termai.cc/i34/LszP.jpg';

export default async function on({ Exp, ev }) {
  ev.on(
    {
      cmd: ['ulartangga', 'ut'],
      listmenu: ['ulartangga'],
      tag: 'game',
    },
    async ({ cht }) => {
      const { sender } = cht;
      const chat = cht.id;
      const args = (cht.q || '').trim().split(/\s+/);

      try {
        if (!Data.ulartangga) Data.ulartangga = {};
        const ut = Data.ulartangga;
        const value = args[0]?.toLowerCase();

        if (value === 'create') {
          if (chat in ut) return cht.reply('Group masih dalam sesi permainan.');
          const anu = getRandom(data);
          ut[chat] = {
            room: chat,
            owner: sender,
            status: false,
            date: Date.now(),
            turn: 0,
            player: [
              { id: sender, number: 1, sesi: chat, status: false, langkah: 1, color: 'Merah' },
            ],
            map: anu.map,
            map_name: anu.name,
            ular_tangga: anu.ladders,
            stabil_x: anu.stabil_x,
            stabil_y: anu.stabil_y,
          };
          await cht.reply('Room Ular Tangga dibuat! Ketik *.ut join* untuk bergabung.');
        } else if (value === 'join') {
          if (!ut[chat]) return cht.reply('Belum ada sesi permainan. Ketik *.ut create* dulu.');
          if (ut[chat].status) return cht.reply('Sesi permainan sudah dimulai.');
          if (ut[chat].player.length >= 4) return cht.reply('Jumlah player sudah penuh (maks 4).');
          if (ut[chat].player.some((p) => p.id === sender)) return cht.reply('Kamu sudah join dalam room ini.');

          const colors = ['Merah', 'Kuning', 'Hijau', 'Biru'];
          ut[chat].player.push({
            id: sender,
            number: ut[chat].player.length + 1,
            sesi: chat,
            status: false,
            langkah: 1,
            color: colors[ut[chat].player.length],
          });

          const player = ut[chat].player.map((p) => p.id);
          const text = [
            '*⌂ U L A R - T A N G G A*',
            '',
            ...ut[chat].player.map((p) => `${p.color}: @${p.id.split('@')[0]}`),
            '',
            'Jumlah player minimal 2 dan maksimal 4. Host ketik *.ut start* untuk mulai.',
          ].join('\n');

          await cht.reply(text, { mentions: player });
        } else if (value === 'start') {
          if (!ut[chat]) return cht.reply('Belum ada sesi permainan.');
          if (ut[chat].player.length < 2) return cht.reply('Minimal butuh 2 pemain untuk memulai.');
          if (ut[chat].status) return cht.reply('Sesi permainan sudah dimulai.');
          if (ut[chat].owner !== sender) return cht.reply('Hanya pembuat room yang dapat memulai permainan.');

          ut[chat].status = true;
          ut[chat].turn = 0;

          const player = ut[chat].player.map((p) => p.id);
          const text = [
            '*⌂ U L A R - T A N G G A*',
            '',
            ...ut[chat].player.map((p) => `${p.color}: @${p.id.split('@')[0]}`),
            '',
            `Menunggu @${ut[chat].player[0].id.split('@')[0]} mengetik *.kocok*`,
          ].join('\n');

          const boardBuf = await drawBoard(ut[chat].map, 1, null, null, null, ut[chat].stabil_x, ut[chat].stabil_y);
          await Exp.sendMessage(chat, { image: boardBuf, caption: text, mentions: player });
        } else if (value === 'kocok') {
          if (!ut[chat] || !ut[chat].status) return cht.reply('Sesi permainan belum dimulai.');
          if (!ut[chat].player.some((p) => p.id === sender)) return cht.reply('Kamu bukan player.');
          const currentPlayer = ut[chat].player[ut[chat].turn];
          if (currentPlayer.id !== sender) return cht.reply('Bukan giliran kamu.');
          await kocokDadu(cht, Exp, chat, ut);
        } else if (value === 'exit') {
          if (!ut[chat]) return cht.reply('Tidak ada sesi permainan.');
          if (!ut[chat].player.some((p) => p.id === sender)) return cht.reply('Kamu tidak dalam sesi permainan.');
          if (ut[chat].status) return cht.reply('Permainan sudah dimulai, tidak bisa keluar.');

          ut[chat].player = ut[chat].player.filter((p) => p.id !== sender);
          await cht.reply(`@${sender.split('@')[0]} keluar dari permainan.`, { mentions: [sender] });
          if (ut[chat].player.length === 0) {
            delete ut[chat];
            return cht.reply('Room kosong, sesi permainan dihapus.');
          }
          if (ut[chat].owner === sender) {
            ut[chat].owner = ut[chat].player[0].id;
          }
        } else if (value === 'delete') {
          if (!ut[chat]) return cht.reply('Tidak ada sesi permainan.');
          if (ut[chat].owner !== sender) return cht.reply('Hanya host yang dapat menghapus sesi ini.');
          delete ut[chat];
          await cht.reply('Sesi permainan berhasil dihapus.');
        } else if (value === 'player') {
          if (!ut[chat]) return cht.reply('Tidak ada sesi permainan.');
          const player = ut[chat].player.map((p) => p.id);
          const list = ut[chat].player.map((p) => `${p.color}: @${p.id.split('@')[0]} - Kotak ${p.langkah}`).join('\n');
          await cht.reply(`*LIST PLAYER ULAR TANGGA*\n\n${list}`, { mentions: player });
        } else {
          const text = [
            '*⌂ U L A R - T A N G G A*',
            '',
            'Permainan klasik bersama teman (2–4 pemain).',
            '',
            '• *.ut create* — Buat room',
            '• *.ut join* — Gabung room',
            '• *.ut start* — Mulai permainan',
            '• *.ut kocok* / *.kocok* — Lempar dadu',
            '• *.ut player* — Cek posisi pemain',
            '• *.ut exit* — Keluar room',
            '• *.ut delete* — Hapus room',
          ].join('\n');
          const thumbBuf = await resize(thumb, 300, 175);
          await cht.reply(
            text,
            thumbBuf.length
              ? {
                  contextInfo: {
                    externalAdReply: {
                      title: 'Ular Tangga · starpit.my.id',
                      mediaType: 1,
                      renderLargerThumbnail: true,
                      thumbnail: thumbBuf,
                    },
                  },
                }
              : {}
          );
        }
      } catch (err) {
        cht.reply(`Terjadi kesalahan: ${err.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['kocok'],
    },
    async ({ cht }) => {
      try {
        const ut = Data.ulartangga || {};
        if (!ut[cht.id]?.status) return;
        if (!ut[cht.id].player.some((p) => p.id === cht.sender)) return;
        const currentPlayer = ut[cht.id].player[ut[cht.id].turn];
        if (currentPlayer.id !== cht.sender) return cht.reply('Bukan giliran kamu.');
        await kocokDadu(cht, Exp, cht.id, ut);
      } catch (err) {
        cht.reply(`Terjadi kesalahan: ${err.message}`);
      }
    }
  );
}

async function kocokDadu(cht, Exp, chat, ut) {
  const sender = cht.sender;
  const currentPlayer = ut[chat].player[ut[chat].turn];
  if (!currentPlayer || currentPlayer.id !== sender) return;

  const dadu = Math.floor(Math.random() * 6 + 1);
  const langkahAwal = currentPlayer.langkah;
  currentPlayer.langkah += dadu;
  if (currentPlayer.langkah > 100) {
    currentPlayer.langkah = 100 - (currentPlayer.langkah - 100);
  }

  const mapRules = ut[chat].ular_tangga;
  let teks = '';
  if (Object.prototype.hasOwnProperty.call(mapRules, String(currentPlayer.langkah))) {
    const target = mapRules[currentPlayer.langkah];
    teks = currentPlayer.langkah > target ? '\n🐍 Kamu turun terkena ular!' : '\n🪜 Kamu naik tangga!';
    currentPlayer.langkah = target;
  }

  const u = ut[chat].player;
  const imageBuffer = await drawBoard(
    ut[chat].map,
    u[0]?.langkah || null,
    u[1]?.langkah || null,
    u[2]?.langkah || null,
    u[3]?.langkah || null,
    ut[chat].stabil_x,
    ut[chat].stabil_y
  );

  if (currentPlayer.langkah === 100) {
    if (!Data.users) Data.users = {};
    if (!Data.users[sender]) Data.users[sender] = {};
    Data.users[sender].energy = (Data.users[sender].energy || 0) + 100;
    await Exp.sendMessage(
      chat,
      {
        image: imageBuffer,
        caption: `🎉 @${sender.split('@')[0]} MENANG! (+100 Energy)\nSelamat mencapai kotak 100!`,
        mentions: [sender],
      },
      { quoted: cht }
    );
    delete ut[chat];
    return;
  }

  ut[chat].turn = (ut[chat].turn + 1) % ut[chat].player.length;
  const nextPlayer = ut[chat].player[ut[chat].turn];

  await Exp.sendMessage(
    chat,
    {
      image: imageBuffer,
      caption: `🎲 Dadu: *${dadu}*\n${currentPlayer.color}: *${langkahAwal}* → *${currentPlayer.langkah}*${teks}\n\nMenunggu @${nextPlayer.id.split('@')[0]} mengetik *.kocok*`,
      mentions: [nextPlayer.id],
    },
    { quoted: cht }
  );
}
