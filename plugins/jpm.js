import { normalizeArgs, safeReadBuffer, sleep } from '../lib/helpers.js';

const JPM_CONFIG = {
  maxGroupsPerSession: 1000,
  minDelay: 12000,
  maxDelay: 20000,
  maxRetries: 3,
  retryDelay: 4000,
  progressCheckpoint: 10,
  checkpointPause: 10000,
};

const JPMHT_CONFIG = {
  maxGroupsPerSession: 50,
  minDelay: 60000,
  maxDelay: 90000,
  maxRetries: 3,
  retryDelay: 5000,
  progressCheckpoint: 8,
  checkpointPause: 15000,
};

const getRandomDelay = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const getThumbnail = () => safeReadBuffer(fol[3] + 'data.jpg');

export default async function on({ Exp, store, ev }) {
  const { func } = Exp;

  ev.on(
    {
      cmd: ['archiveallgroups', 'arsipsemua'],
      listmenu: ['archiveallgroups'],
      tag: 'owner',
      isOwner: true,
    },
    async ({ cht }) => {
      try {
        await cht.reply('Mengarsipkan semua grup...');
        const allGroups = await Exp.groupFetchAllParticipating();
        const groupList = Object.values(allGroups || {});
        if (groupList.length === 0) return cht.reply('Tidak ada grup ditemukan.');

        let archived = 0;
        let failed = 0;
        const botNumber = Exp.user.id.split(':')[0] + '@s.whatsapp.net';

        for (const group of groupList) {
          try {
            await Exp.chatModify(
              {
                archive: true,
                lastMessages: [
                  {
                    key: { remoteJid: group.id, fromMe: false, id: `ARCHIVE_${Date.now()}`, participant: botNumber },
                    messageTimestamp: Math.floor(Date.now() / 1000),
                  },
                ],
              },
              group.id
            );
            archived++;
            await sleep(1000);
          } catch {
            failed++;
          }
        }

        await cht.reply(
          `✅ *Selesai Arsipkan Grup*\n• Total: ${groupList.length}\n• Berhasil: ${archived}\n• Gagal: ${failed}`
        );
      } catch (err) {
        await cht.reply(`Error: ${err.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['cleargroupchats', 'hapuschatgrup'],
      listmenu: ['cleargroupchats'],
      tag: 'owner',
      isOwner: true,
    },
    async ({ cht }) => {
      try {
        const allGroups = await Exp.groupFetchAllParticipating();
        const groupList = Object.values(allGroups || {});
        if (groupList.length === 0) return cht.reply('Tidak ada grup ditemukan.');

        await cht.reply(`Menghapus chat di ${groupList.length} grup...`);
        let cleared = 0;
        let failed = 0;

        for (const group of groupList) {
          try {
            await Exp.chatModify(
              {
                delete: true,
                lastMessages: [{ key: { remoteJid: group.id, fromMe: true, id: 'DUMMY' }, messageTimestamp: Date.now() }],
              },
              group.id
            );
            if (store.messages?.[group.id]) delete store.messages[group.id];
            cleared++;
            await sleep(1000);
          } catch {
            failed++;
          }
        }

        await cht.reply(`✅ *Selesai Hapus Chat Grup*\n• Berhasil: ${cleared}\n• Gagal: ${failed}`);
      } catch (err) {
        await cht.reply(`Error: ${err.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['cekgrup', 'cekgroup'],
      listmenu: ['cekgrup'],
      tag: 'owner',
      isOwner: true,
    },
    async ({ cht }) => {
      try {
        await cht.reply('Memindai semua grup...');
        const allGroups = await Exp.groupFetchAllParticipating();
        const groupList = Object.values(allGroups || {});
        if (groupList.length === 0) return cht.reply('Tidak dapat mengambil daftar grup.');

        let openCount = 0;
        let closedCount = 0;
        let errorCount = 0;

        for (let i = 0; i < groupList.length; i++) {
          if (i > 0 && i % 10 === 0) await sleep(2000);
          const metadata = await func.getGroupMetadata(groupList[i].id, Exp, false);
          if (!metadata) errorCount++;
          else if (metadata.announce) closedCount++;
          else openCount++;
        }

        await cht.reply(
          `╭───〔 *PEMINDAIAN GRUP* 〕───╮\n` +
            `│ Total Grup : ${groupList.length}\n` +
            `│ Terbuka    : ${openCount}\n` +
            `│ Ditutup    : ${closedCount}\n` +
            `│ Error      : ${errorCount}\n` +
            `╰───────────────────────────╯`
        );
      } catch (err) {
        await cht.reply(`Error: ${err.message}`);
      }
    }
  );

  ev.on(
    {
      cmd: ['listclosed', 'grupditutup'],
      listmenu: ['listclosed'],
      tag: 'owner',
      isOwner: true,
    },
    async ({ cht }) => {
      try {
        await cht.reply('Mencari grup yang ditutup...');
        const allGroups = await Exp.groupFetchAllParticipating();
        const groupList = Object.values(allGroups || {});
        const closedGroups = [];

        for (let i = 0; i < groupList.length; i++) {
          if (i > 0 && i % 10 === 0) await sleep(2000);
          const metadata = await func.getGroupMetadata(groupList[i].id, Exp, false);
          if (metadata?.announce) {
            closedGroups.push({ name: metadata.subject || 'Unnamed', members: metadata.participants?.length || 0 });
          }
        }

        if (closedGroups.length === 0) return cht.reply('Tidak ada grup yang ditutup.');
        const lines = closedGroups.map((g, idx) => `${idx + 1}. ${g.name} (${g.members} member)`).join('\n');
        await cht.reply(`*DAFTAR GRUP DITUTUP (${closedGroups.length})*\n\n${lines}`);
      } catch (err) {
        await cht.reply(`Error: ${err.message}`);
      }
    }
  );

  const runBroadcast = async ({ cht, args, hidetag = false }) => {
    const text = normalizeArgs(args);
    if (!text && !cht.quoted?.text) {
      return cht.reply('Masukkan teks atau balas pesan yang berisi teks.');
    }
    const teks = cht.quoted?.text || text;
    const cfg = hidetag ? JPMHT_CONFIG : JPM_CONFIG;

    try {
      const allGroups = await Exp.groupFetchAllParticipating();
      let targetGroups = Object.values(allGroups || {}).map((g) => g.id).filter((id) => id && id !== cht.id);
      if (targetGroups.length === 0) return cht.reply('Tidak ada grup target ditemukan.');
      targetGroups = targetGroups.slice(0, cfg.maxGroupsPerSession);

      await cht.reply(
        `${hidetag ? 'JPMHT' : 'JPM'} Mode Aman aktif.\nTarget: ${targetGroups.length} grup. Proses dimulai...`
      );

      let total = 0;
      let failed = 0;
      let skipped = 0;
      const thumb = getThumbnail();

      for (let i = 0; i < targetGroups.length; i++) {
        const jid = targetGroups[i];
        try {
          await sleep(getRandomDelay(1500, 3000));
          const metadata = await Exp.groupMetadata(jid).catch(() => null);
          if (metadata?.announce) {
            skipped++;
            continue;
          }

          const mentions = hidetag ? (metadata?.participants || []).map((x) => x.id) : undefined;
          let success = false;
          for (let attempt = 0; attempt <= cfg.maxRetries && !success; attempt++) {
            try {
              await Exp.sendMessage(jid, {
                text: teks,
                ...(mentions ? { mentions } : {}),
                ...(thumb.length
                  ? {
                      contextInfo: {
                        externalAdReply: {
                          title: 'StarpitBot Broadcast',
                          body: 'Powered by starpit.my.id',
                          thumbnail: thumb,
                          mediaType: 2,
                        },
                      },
                    }
                  : {}),
              });
              success = true;
              total++;
            } catch {
              await sleep(cfg.retryDelay);
            }
          }
          if (!success) failed++;
        } catch {
          failed++;
        }

        if (i < targetGroups.length - 1) {
          await sleep(getRandomDelay(cfg.minDelay, cfg.maxDelay));
        }
        if ((i + 1) % cfg.progressCheckpoint === 0 && i < targetGroups.length - 1) {
          await sleep(cfg.checkpointPause);
        }
      }

      await cht.reply(
        `✅ *${hidetag ? 'JPMHT' : 'JPM'} Selesai!*\n• Berhasil: ${total}\n• Gagal: ${failed}\n• Dilewati (ditutup): ${skipped}`
      );
    } catch (err) {
      await cht.reply(`Error broadcast: ${err.message}`);
    }
  };

  ev.on({ cmd: ['jpmht'], listmenu: ['jpmht'], tag: 'owner', isOwner: true }, (ctx) =>
    runBroadcast({ ...ctx, hidetag: true })
  );
  ev.on({ cmd: ['jpm'], listmenu: ['jpm'], tag: 'owner', isOwner: true }, (ctx) =>
    runBroadcast({ ...ctx, hidetag: false })
  );
}
