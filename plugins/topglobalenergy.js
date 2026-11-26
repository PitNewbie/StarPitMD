import { normalizeArgs } from '../lib/helpers.js';

export default async function on({ Exp, ev }) {
  const { func } = Exp;
  const { archiveMemories: memories } = func;

  ev.on(
    {
      cmd: ['topenergy', 'topglobalenergy'],
      listmenu: ['topenergy', 'topglobalenergy'],
      tag: 'rpg',
    },
    async ({ cht, args, is }) => {
      try {
        const isGlobal = cht.cmd === 'topglobalenergy';
        const parsedLimit = parseInt(normalizeArgs(args), 10);
        const limit = !isNaN(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 30) : 15;

        const sourceList =
          is?.group && !isGlobal && Array.isArray(Exp.groupMembers)
            ? Exp.groupMembers.map((a) => ({ id: a.id }))
            : Object.keys(Data.users || {}).map((a) => ({ id: String(a) }));

        const topEnergy = sourceList
          .map((a) => ({ id: a.id, energy: Number(memories.get(a.id)?.energy || 0) }))
          .filter((u) => u.energy > 0)
          .sort((a, b) => b.energy - a.energy)
          .slice(0, limit);

        if (topEnergy.length === 0) return cht.reply('Tidak ada user dengan energy tersedia.');

        const rows = await Promise.all(
          topEnergy.map(async (u, i) => {
            const rawName = String((await func.getName(u.id)) || u.id.split('@')[0]);
            const medal = i === 0 ? '🏆' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
            return `│ ${medal} *${rawName}* — ${u.energy.toLocaleString('id-ID')} ⚡`;
          })
        );

        await cht.reply(
          [
            `╭───〔 *${isGlobal ? 'TOP GLOBAL ENERGY' : 'TOP ENERGY GRUP'}* 〕───╮`,
            ...rows,
            `╰───────────────────────────────╯`,
            `_Powered by starpit.my.id_`,
          ].join('\n')
        );
      } catch (err) {
        cht.reply(`Gagal menampilkan top energy: ${err.message}`);
      }
    }
  );
            }
      
