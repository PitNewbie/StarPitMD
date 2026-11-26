import fs from 'fs';
import path from 'path';
import ms from 'ms';
import { DATA_DIR } from '../lib/store.js';
import { sleep } from '../lib/helpers.js';

const dbPath = path.join(DATA_DIR, 'panen.json');

const dealerWinMessages = [
  "😏 Dealer: 'Pengalaman adalah guru terbaik!'",
  "🃏 Dealer: 'House edge selalu menang!'",
  "💼 Dealer: 'Terima kasih sudah bermain!'",
];

const dealerLoseMessages = [
  "😅 Dealer: 'Wah, kamu hebat sekali!'",
  "🎊 Dealer: 'Selamat! Kamu pantas menang!'",
  "💸 Dealer: 'Ambil hadiahmu!'",
];

const bustMessages = ['BUST! Melewati batas 21!', 'BUST! Sabar adalah kunci blackjack!'];
const tieMessages = ['SERI! Seimbang!', 'SERI! Saldo tidak berubah!'];

const getRandomMessage = (arr) => arr[Math.floor(Math.random() * arr.length)];

function loadDB() {
  if (!fs.existsSync(dbPath)) fs.writeFileSync(dbPath, '{}');
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  for (const key in db) {
    db[key].uang = BigInt(db[key].uang || 0);
  }
  return db;
}

function saveDB(db) {
  const out = {};
  for (const key in db) {
    out[key] = { ...db[key], uang: db[key].uang.toString() };
  }
  fs.writeFileSync(dbPath, JSON.stringify(out, null, 2));
}

global.blackjack = global.blackjack || {};
global.russian = global.russian || {};
global.hilo = global.hilo || {};

function createDeck() {
  const suits = ['♠', '♥', '♦', '♣'];
  const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const deck = [];
  for (const suit of suits) for (const value of values) deck.push({ value, suit });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const drawCard = (deck) => deck.pop();
const cardToString = (c) => `[ ${c.value}${c.suit} ]`;
const formatHand = (h) => h.map(cardToString).join(' ');

function getHandValue(hand) {
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    if (['J', 'Q', 'K'].includes(card.value)) total += 10;
    else if (card.value === 'A') {
      total += 11;
      aces++;
    } else total += parseInt(card.value, 10);
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

async function autoDealerPlay(cht) {
  const session = global.blackjack[cht.sender];
  if (!session || session.status !== 'split') return;

  const { hands, dealer, taruhan } = session;
  const db = loadDB();
  const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });

  while (getHandValue(dealer) < 17) dealer.push(drawCard(session.deck));
  const nilaiDealer = getHandValue(dealer);

  let hasil = 'HASIL AKHIR SPLIT:\n\n';
  hands.forEach((hand, i) => {
    const nilaiKamu = getHandValue(hand.cards);
    hasil += `Tangan ${i + 1}: ${formatHand(hand.cards)} (${nilaiKamu})\n`;
    if (nilaiKamu > 21) {
      user.uang -= BigInt(taruhan);
      hasil += `BUST! -Rp ${taruhan.toLocaleString()}\n\n`;
    } else if (nilaiDealer > 21 || nilaiKamu > nilaiDealer) {
      user.uang += BigInt(taruhan);
      hasil += `MENANG! +Rp ${taruhan.toLocaleString()}\n\n`;
    } else if (nilaiKamu === nilaiDealer) {
      hasil += 'SERI!\n\n';
    } else {
      user.uang -= BigInt(taruhan);
      hasil += `KALAH! -Rp ${taruhan.toLocaleString()}\n\n`;
    }
  });

  hasil += `Dealer: ${formatHand(dealer)} (${nilaiDealer})\n💼 Saldo: Rp ${user.uang.toLocaleString()}`;
  saveDB(db);
  delete global.blackjack[cht.sender];
  await cht.reply(hasil);
}

export default async function on({ ev }) {
  ev.on({ cmd: ['russian'], listmenu: ['russian'], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    const jumlah = parseInt(cht.msg?.split(' ')[1], 10);
    if (isNaN(jumlah) || jumlah < 20000) return cht.reply('Minimal taruhan Rp 20.000!\nContoh: *.russian 20000*');
    if (user.uang < BigInt(jumlah)) return cht.reply(`Saldo tidak cukup!\n💼 Saldo: Rp ${user.uang.toLocaleString()}`);

    const warna = ['⬛', '🟪', '🟨', '🟩', '🟦', '🟥'];
    const posisi = [1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5);
    const peluruSet = new Set(posisi.slice(0, 4));

    const msg = await cht.reply(
      `【 *RUSSIAN ROULETTE* 】\n\n[${warna.join('][')}]\n\n💰 Taruhan: Rp ${jumlah.toLocaleString()}\nKetik *.dor <1-6>* dalam 15 detik!`
    );

    global.russian[cht.sender] = {
      peluruSet,
      taruhan: jumlah,
      warna,
      key: msg?.key,
      timeout: setTimeout(() => {
        if (global.russian[cht.sender]) {
          delete global.russian[cht.sender];
          cht.reply('💥 Waktu habis! Game Russian Roulette dibatalkan.');
        }
      }, 15000),
    };
  });

  ev.on({ cmd: ['dor'], listmenu: [], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const session = global.russian[cht.sender];
    if (!session) return cht.reply('Belum ada game Russian! Ketik *.russian <jumlah>*');
    clearTimeout(session.timeout);

    const angka = parseInt(cht.msg.split(' ')[1], 10);
    if (isNaN(angka) || angka < 1 || angka > 6) return cht.reply('Pilih angka 1–6! Contoh: *.dor 3*');

    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    const adaPeluru = session.peluruSet.has(angka);

    if (adaPeluru) {
      user.uang -= BigInt(session.taruhan);
      await cht.reply(`💥 DOR! Terkena peluru di angka ${angka}.\n💸 -Rp ${session.taruhan.toLocaleString()}\n💼 Saldo: Rp ${user.uang.toLocaleString()}`);
    } else {
      const menang = session.taruhan * 3;
      user.uang += BigInt(menang);
      await cht.reply(`🎉 AMAN! Angka ${angka} kosong.\n💰 +Rp ${menang.toLocaleString()}\n💼 Saldo: Rp ${user.uang.toLocaleString()}`);
    }

    delete global.russian[cht.sender];
    saveDB(db);
  });

  ev.on({ cmd: ['spaceman'], listmenu: ['spaceman'], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    const jumlah = parseInt(cht.msg?.split(' ')[1], 10);
    if (isNaN(jumlah) || jumlah < 20000) return cht.reply('Minimal taruhan Rp 20.000!\nContoh: *.spaceman 20000*');
    if (user.uang < BigInt(jumlah)) return cht.reply(`Saldo tidak cukup!\nSaldo: Rp ${user.uang.toLocaleString()}`);

    const multiplier = (Math.random() * 5 + 1.2).toFixed(2);
    const crash = Math.random() < 0.65;
    const hasil = Math.floor(jumlah * parseFloat(multiplier));

    const msg = await cht.reply(`🚀 Meluncurkan roket... Taruhan Rp ${jumlah.toLocaleString()}`);
    await sleep(1500);

    if (crash) {
      user.uang -= BigInt(jumlah);
      await cht.edit(`💥 SPACEMAN MELEDAK di ${multiplier}x!\n💸 -Rp ${jumlah.toLocaleString()}\n💼 Saldo: Rp ${user.uang.toLocaleString()}`, msg?.key);
    } else {
      user.uang += BigInt(hasil);
      await cht.edit(`🎉 LANDED di ${multiplier}x!\n🎁 +Rp ${hasil.toLocaleString()}\n💼 Saldo: Rp ${user.uang.toLocaleString()}`, msg?.key);
    }
    saveDB(db);
  });

  ev.on({ cmd: ['roulette'], listmenu: ['roulette'], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    const args = cht.msg.split(' ');
    const warna = (args[1] || '').toLowerCase();
    const jumlah = parseInt(args[2], 10);

    if (!['merah', 'hitam', 'hijau'].includes(warna)) {
      return cht.reply('Format: *.roulette <merah/hitam/hijau> <jumlah>*');
    }
    if (isNaN(jumlah) || jumlah < 20000) return cht.reply('Taruhan minimal Rp 20.000!');
    if (user.uang < BigInt(jumlah)) return cht.reply(`Saldo tidak cukup!\nSaldo: Rp ${user.uang.toLocaleString()}`);

    const slot = ['🔴', '⚫', '🟢', '⚫', '🔴', '⚫', '🔴', '⚫'];
    const hasilEmoji = slot[Math.floor(Math.random() * slot.length)];
    const hasilWarna = hasilEmoji === '🔴' ? 'merah' : hasilEmoji === '⚫' ? 'hitam' : 'hijau';

    if (warna === hasilWarna) {
      const menang = hasilWarna === 'hijau' ? jumlah * 5 : jumlah * 2;
      user.uang += BigInt(menang);
      await cht.reply(`🎉 Bola berhenti di ${hasilEmoji} (${hasilWarna})!\n🎁 +Rp ${menang.toLocaleString()}\n💼 Saldo: Rp ${user.uang.toLocaleString()}`);
    } else {
      user.uang -= BigInt(jumlah);
      await cht.reply(`😔 Bola berhenti di ${hasilEmoji} (${hasilWarna}).\n💸 -Rp ${jumlah.toLocaleString()}\n💼 Saldo: Rp ${user.uang.toLocaleString()}`);
    }
    saveDB(db);
  });

  ev.on({ cmd: ['blackjack'], listmenu: ['blackjack'], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    const jumlah = parseInt(cht.msg?.split(' ')[1], 10);
    if (isNaN(jumlah) || jumlah < 20000) return cht.reply('Taruhan minimal Rp 20.000!\nContoh: *.blackjack 20000*');
    if (user.uang < BigInt(jumlah)) return cht.reply(`Saldo tidak cukup!\nSaldo: Rp ${user.uang.toLocaleString()}`);

    if (global.blackjack[cht.sender]?.timeout) clearTimeout(global.blackjack[cht.sender].timeout);

    const deck = createDeck();
    const player = [drawCard(deck), drawCard(deck)];
    const dealer = [drawCard(deck), drawCard(deck)];

    const timeout = setTimeout(() => {
      if (global.blackjack[cht.sender]) {
        delete global.blackjack[cht.sender];
        const d = loadDB();
        const u = (d[cht.sender] = d[cht.sender] || { uang: 0n });
        u.uang -= BigInt(jumlah);
        saveDB(d);
        cht.reply(`⏰ Waktu habis! -Rp ${jumlah.toLocaleString()}`);
      }
    }, ms('1m'));

    global.blackjack[cht.sender] = { deck, player, dealer, taruhan: jumlah, status: 'playing', timeout };

    await cht.reply(
      `[ *BLACKJACK* ]\n\nKamu: ${formatHand(player)} (Total: ${getHandValue(player)})\nDealer: [ ?? ] ${cardToString(dealer[1])}\n\n💰 Taruhan: Rp ${jumlah.toLocaleString()}\nKetik *.hit*, *.stand*, *.double*, atau *.split*.`
    );
  });

  ev.on({ cmd: ['hit'], listmenu: [], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const session = global.blackjack[cht.sender];
    if (!session) return cht.reply('Belum ada game blackjack! Ketik *.blackjack <jumlah>*');

    if (session.status === 'split') {
      const { hands, current } = session;
      hands[current].cards.push(drawCard(session.deck));
      const total = getHandValue(hands[current].cards);
      if (total > 21) {
        hands[current].done = true;
        if (current === 0) {
          session.current = 1;
          return cht.reply(`Tangan 1 BUST (${total})!\nLanjut Tangan 2: ${formatHand(hands[1].cards)} (${getHandValue(hands[1].cards)})`);
        }
        return autoDealerPlay(cht);
      }
      return cht.reply(`Tangan ${current + 1}: ${formatHand(hands[current].cards)} (${total})`);
    }

    clearTimeout(session.timeout);
    session.player.push(drawCard(session.deck));
    const total = getHandValue(session.player);
    if (total > 21) {
      delete global.blackjack[cht.sender];
      const db = loadDB();
      const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
      user.uang -= BigInt(session.taruhan);
      saveDB(db);
      return cht.reply(`${formatHand(session.player)} (${total})\n${getRandomMessage(bustMessages)}\n💸 -Rp ${session.taruhan.toLocaleString()}`);
    }
    return cht.reply(`Kamu: ${formatHand(session.player)} (${total})\nKetik *.hit* atau *.stand*.`);
  });

  ev.on({ cmd: ['stand'], listmenu: [], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const session = global.blackjack[cht.sender];
    if (!session) return cht.reply('Tidak ada permainan aktif!');

    if (session.status === 'split') {
      session.hands[session.current].done = true;
      if (session.current === 0) {
        session.current = 1;
        return cht.reply(`Tangan 2: ${formatHand(session.hands[1].cards)} (${getHandValue(session.hands[1].cards)})`);
      }
      return autoDealerPlay(cht);
    }

    clearTimeout(session.timeout);
    const { deck, player, dealer, taruhan } = session;
    const playerTotal = getHandValue(player);
    while (getHandValue(dealer) < 17) dealer.push(drawCard(deck));
    const dealerTotal = getHandValue(dealer);

    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    let teks;
    if (dealerTotal > 21 || playerTotal > dealerTotal) {
      user.uang += BigInt(taruhan);
      teks = `🎉 *YOU WIN!*\n${getRandomMessage(dealerLoseMessages)}\n💰 +Rp ${taruhan.toLocaleString()}`;
    } else if (dealerTotal === playerTotal) {
      teks = `🤝 ${getRandomMessage(tieMessages)}`;
    } else {
      user.uang -= BigInt(taruhan);
      teks = `😔 *YOU LOSE!*\n${getRandomMessage(dealerWinMessages)}\n💸 -Rp ${taruhan.toLocaleString()}`;
    }

    saveDB(db);
    delete global.blackjack[cht.sender];
    await cht.reply(
      `${teks}\n\nKamu: ${formatHand(player)} (${playerTotal})\nDealer: ${formatHand(dealer)} (${dealerTotal})\n💼 Saldo: Rp ${user.uang.toLocaleString()}`
    );
  });

  ev.on({ cmd: ['double'], listmenu: ['double'], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const session = global.blackjack[cht.sender];
    if (!session || session.status !== 'playing') return cht.reply('Tidak ada permainan aktif!');
    if (session.player.length > 2) return cht.reply('Double hanya bisa setelah 2 kartu pertama.');

    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    const doubledBet = session.taruhan * 2;
    if (user.uang < BigInt(doubledBet)) return cht.reply('Saldo tidak cukup untuk double (butuh 2x taruhan)!');

    clearTimeout(session.timeout);
    session.taruhan = doubledBet;
    session.player.push(drawCard(session.deck));
    const playerTotal = getHandValue(session.player);
    while (getHandValue(session.dealer) < 17) session.dealer.push(drawCard(session.deck));
    const dealerTotal = getHandValue(session.dealer);

    let msg;
    if (playerTotal <= 21 && (dealerTotal > 21 || playerTotal > dealerTotal)) {
      user.uang += BigInt(doubledBet);
      msg = `🎉 *DOUBLE WIN!* +Rp ${doubledBet.toLocaleString()}`;
    } else if (playerTotal <= 21 && playerTotal === dealerTotal) {
      msg = '🤝 SERI!';
    } else {
      user.uang -= BigInt(doubledBet);
      msg = `💥 *DOUBLE LOSE!* -Rp ${doubledBet.toLocaleString()}`;
    }

    delete global.blackjack[cht.sender];
    saveDB(db);
    await cht.reply(`${msg}\nKamu: ${formatHand(session.player)} (${playerTotal})\nDealer: ${formatHand(session.dealer)} (${dealerTotal})\n💼 Saldo: Rp ${user.uang.toLocaleString()}`);
  });

  ev.on({ cmd: ['split'], listmenu: ['split'], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const session = global.blackjack[cht.sender];
    if (!session || session.status !== 'playing') return cht.reply('Split hanya di awal permainan!');
    if (session.player.length !== 2 || session.player[0].value !== session.player[1].value) {
      return cht.reply('Dua kartu pertama harus bernilai sama untuk split.');
    }

    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    if (user.uang < BigInt(session.taruhan * 2)) return cht.reply('Saldo tidak cukup untuk split (butuh 2x taruhan)!');

    clearTimeout(session.timeout);
    const hands = [
      { cards: [session.player[0], drawCard(session.deck)], done: false },
      { cards: [session.player[1], drawCard(session.deck)], done: false },
    ];
    global.blackjack[cht.sender] = {
      deck: session.deck,
      hands,
      dealer: session.dealer,
      taruhan: session.taruhan,
      status: 'split',
      current: 0,
    };

    await cht.reply(
      `SPLIT BERHASIL!\nTangan 1: ${formatHand(hands[0].cards)} (${getHandValue(hands[0].cards)})\nKetik *.hit* atau *.stand*.`
    );
  });

  ev.on({ cmd: ['hilo'], listmenu: ['hilo'], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    const jumlah = parseInt(cht.msg?.split(' ')[1], 10);
    if (isNaN(jumlah) || jumlah < 20000) return cht.reply('Minimal taruhan Rp 20.000!\nContoh: *.hilo 20000*');
    if (user.uang < BigInt(jumlah)) return cht.reply(`Saldo tidak cukup!\nSaldo: Rp ${user.uang.toLocaleString()}`);

    user.uang -= BigInt(jumlah);
    saveDB(db);

    const cardValue = (c) => (c.value === 'A' ? 1 : c.value === 'J' ? 11 : c.value === 'Q' ? 12 : c.value === 'K' ? 13 : parseInt(c.value, 10));
    const deck = createDeck();
    let currentCard = drawCard(deck);
    while (cardValue(currentCard) === 1 || cardValue(currentCard) === 13) currentCard = drawCard(deck);

    global.hilo[cht.sender] = { deck, currentCard, taruhan: jumlah, pot: jumlah, status: 'playing', rounds: 0 };
    await cht.reply(
      `[ *HILO* ]\nKartu awal: ${cardToString(currentCard)} (${cardValue(currentCard)})\nKetik *.high* atau *.low*`
    );
  });

  ev.on({ cmd: ['high', 'low'], listmenu: [], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const session = global.hilo[cht.sender];
    if (!session || session.status !== 'playing') return cht.reply('Belum mulai HiLo! Ketik *.hilo <jumlah>*');

    const cardValue = (c) => (c.value === 'A' ? 1 : c.value === 'J' ? 11 : c.value === 'Q' ? 12 : c.value === 'K' ? 13 : parseInt(c.value, 10));
    const valNow = cardValue(session.currentCard);
    const nextCard = drawCard(session.deck);
    if (!nextCard) return cht.reply('Deck habis!');
    const valNext = cardValue(nextCard);
    session.rounds += 1;

    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });

    if (valNext === valNow) {
      user.uang += BigInt(session.taruhan);
      delete global.hilo[cht.sender];
      saveDB(db);
      return cht.reply(`SERI! Kartu: ${cardToString(nextCard)}. Taruhan dikembalikan.`);
    }

    const won = (cht.cmd === 'high' && valNext > valNow) || (cht.cmd === 'low' && valNext < valNow);
    if (won) {
      session.pot *= 2;
      session.currentCard = nextCard;
      if (valNext === 1 || valNext === 13) {
        user.uang += BigInt(session.pot);
        delete global.hilo[cht.sender];
        saveDB(db);
        return cht.reply(`🎉 Auto-Cashout! Kartu: ${cardToString(nextCard)}\n💰 +Rp ${session.pot.toLocaleString()}`);
      }
      return cht.reply(`✅ Benar! Kartu: ${cardToString(nextCard)}\n💰 Pot: Rp ${session.pot.toLocaleString()}\nKetik *.high*, *.low*, atau *.cashout*`);
    }

    delete global.hilo[cht.sender];
    return cht.reply(`❌ Salah! Kartu: ${cardToString(nextCard)} (${valNext}). Pot hangus.`);
  });

  ev.on({ cmd: ['cashout'], listmenu: [], tag: 'gacha', isGroup: true }, async ({ cht }) => {
    const session = global.hilo[cht.sender];
    if (!session) return cht.reply('Tidak ada game HiLo aktif.');
    if (session.rounds === 0) return cht.reply('Main minimal 1 round dulu!');

    const db = loadDB();
    const user = (db[cht.sender] = db[cht.sender] || { uang: 0n });
    user.uang += BigInt(session.pot);
    saveDB(db);
    delete global.hilo[cht.sender];
    await cht.reply(`💰 Cashout berhasil: Rp ${session.pot.toLocaleString()}\n💼 Saldo: Rp ${user.uang.toLocaleString()}`);
  });

  ev.on({ cmd: ['panduanhilo'], listmenu: ['panduanhilo'], tag: 'gacha', isGroup: true }, ({ cht }) =>
    cht.reply('Panduan HiLo: Ketik *.hilo 20000*, lalu tebak *.high* / *.low*, ketik *.cashout* untuk ambil hadiah.')
  );

  ev.on({ cmd: ['panduanbj'], listmenu: ['panduanbj'], tag: 'gacha', isGroup: true }, ({ cht }) =>
    cht.reply('Panduan Blackjack: Ketik *.blackjack 20000*, lalu *.hit*, *.stand*, *.double*, atau *.split*. Target mendekati 21!')
  );
}
