const { generateWAMessageContent, prepareMessageContent } = await 'baileys'.import();

async function buildMessageContent(Exp, content, opts = {}) {
  if (typeof generateWAMessageContent === 'function') return generateWAMessageContent(content, opts);
  if (typeof Exp.generateWAMessageContent === 'function') return Exp.generateWAMessageContent(content, opts);
  if (typeof prepareMessageContent === 'function') return prepareMessageContent(content, opts);
  if (typeof Exp.prepareMessageContent === 'function') return Exp.prepareMessageContent(content, opts);
  throw new Error('Tidak dapat membuat konten status grup');
}

export default async function on({ Exp, ev }) {
  const { func } = Exp;

  ev.on(
    {
      cmd: ['swgc', 'statusgc', 'uploadstatus'],
      listmenu: ['swgc'],
      tag: 'group',
      isGroup: true,
      isAdmin: true,
      args: 'Cara penggunaan:\n.swgc <text> atau reply foto/video/audio dengan .swgc',
    },
    async ({ cht }) => {
      try {
        if (!cht.q && !cht.quoted) {
          return cht.reply('Masukkan teks atau balas foto/video/audio dengan *.swgc*');
        }

        await cht.reply('⏳ Mengunggah status grup...');
        let content = {};

        if (cht.quoted && /image|video|audio/.test(cht.quoted.mtype || '')) {
          const media = await cht.quoted.download();
          if (!media) return cht.reply('Gagal mengunduh media.');
          const isVideo = /video/.test(cht.quoted.mtype);
          const isAudio = /audio/.test(cht.quoted.mtype);
          if (isAudio) {
            content = { audio: media, mimetype: 'audio/mp4', ptt: false };
          } else {
            content = { [isVideo ? 'video' : 'image']: media, caption: cht.q || '' };
          }
        } else {
          content = { text: cht.q };
        }

        const waMsgContent = await buildMessageContent(Exp, content, {
          upload: Exp.waUploadToServer || Exp.uploadMedia,
        });

        await Exp.relayMessage(
          cht.id,
          { groupStatusMessageV2: { message: waMsgContent?.message || waMsgContent } },
          {}
        );

        await cht.reply(`✅ *Status Grup Diperbarui*\n• Waktu: ${func.newDate()}`);
      } catch (e) {
        await cht.reply(`Gagal upload status grup: ${e.message}`);
      }
    }
  );
}
