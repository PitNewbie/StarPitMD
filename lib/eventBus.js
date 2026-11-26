import { normalizeArgs } from './helpers.js';

export function createEventBus() {
  const handlers = [];
  const commandMap = new Map();
  const menuRegistry = new Map();

  function register(meta, fn) {
    if (!meta || !Array.isArray(meta.cmd) || typeof fn !== 'function') return;

    const cmds = meta.cmd.map((c) => String(c).toLowerCase().trim()).filter(Boolean);
    const listmenu = Array.isArray(meta.listmenu) ? meta.listmenu : cmds.slice(0, 1);
    const tag = String(meta.tag || 'other').toLowerCase().trim();

    const record = {
      ...meta,
      cmd: cmds,
      listmenu,
      tag,
      handler: fn,
      pluginFile: meta._pluginFile || 'core',
    };

    handlers.push(record);
    for (const c of cmds) {
      commandMap.set(c, record);
    }

    if (listmenu.length > 0) {
      if (!menuRegistry.has(tag)) menuRegistry.set(tag, []);
      const existing = menuRegistry.get(tag);
      for (const item of listmenu) {
        if (!existing.some((x) => x.name === item)) {
          existing.push({
            name: item,
            energy: Number(meta.energy || 0),
            premium: Boolean(meta.premium),
            isOwner: Boolean(meta.isOwner),
            isGroup: Boolean(meta.isGroup),
            desc: meta.desc || '',
            pluginFile: record.pluginFile,
          });
        }
      }
    }
  }

  function getCatalog() {
    const categories = {};
    let totalCommands = 0;
    for (const [tag, items] of menuRegistry.entries()) {
      categories[tag] = items;
      totalCommands += items.length;
    }
    return {
      categories,
      totalCommands,
      totalRegisteredTriggers: commandMap.size,
    };
  }

  function findCommand(cmdName) {
    if (!cmdName) return null;
    return commandMap.get(String(cmdName).toLowerCase().trim()) || null;
  }

  async function dispatch(cmdName, ctx) {
    const entry = findCommand(cmdName);
    if (!entry) return false;

    const { cht, is, Exp } = ctx;
    if (entry.isOwner && !is?.owner) {
      await cht.reply('Perintah ini khusus *Owner Bot*.');
      return true;
    }
    if (entry.isGroup && !is?.group) {
      await cht.reply('Perintah ini hanya dapat digunakan di dalam *Grup*.');
      return true;
    }
    if (entry.isAdmin && is?.group && !is?.admin && !is?.owner) {
      await cht.reply('Perintah ini khusus *Admin Grup*.');
      return true;
    }
    if (entry.premium && !is?.premium && !is?.owner) {
      await cht.reply('Fitur ini khusus pengguna *Premium*.');
      return true;
    }

    const argsStr = normalizeArgs(ctx.args ?? cht.q);
    if (entry.args && typeof entry.args === 'string' && !argsStr && !entry.media) {
      await cht.reply(entry.args);
      return true;
    }

    if (entry.media && !ctx.media) {
      const types = Array.isArray(entry.media.type) ? entry.media.type.join('/') : 'media';
      await cht.reply(`Kirim atau balas *${types}* dengan perintah *.${cmdName}*`);
      return true;
    }

    if (entry.energy && entry.energy > 0 && !is?.owner && Exp?.minusEnergy) {
      const userEnergy = global.Data?.users?.[cht.sender]?.energy ?? 0;
      if (userEnergy < entry.energy) {
        await cht.reply(`Energy kamu tidak cukup (butuh *${entry.energy}*, sisa *${userEnergy}*).\nKetik *.daily* untuk klaim bonus harian!`);
        return true;
      }
      Exp.minusEnergy(cht.sender, entry.energy);
    }

    await entry.handler({
      ...ctx,
      args: argsStr,
    });
    return true;
  }

  return {
    on: register,
    findCommand,
    dispatch,
    getCatalog,
    getHandlers: () => handlers,
  };
}
