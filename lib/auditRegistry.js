export const PLUGIN_FIX_NOTES = {
  'core-menu.js': {
    category: 'core',
    status: 'Baru',
    fixes: [
      'Menyusun tata letak .menu, .menu <kategori>, dan .allmenu dengan box Unicode rapi',
      'Menghubungkan seluruh listmenu dari 25 plugin agar tidak ada command yatim',
      'Menambahkan ringkasan energy, saldo, plugin aktif, dan developer starpit.my.id',
    ],
  },
  'core-profile.js': {
    category: 'core',
    status: 'Baru',
    fixes: [
      'Menambahkan .me / .profile / .saldo dengan tampilan profil, kasta, energy, dan ATM',
      'Menambahkan .daily untuk klaim energy dan saldo ATM harian',
    ],
  },
  'core-info.js': {
    category: 'core',
    status: 'Baru',
    fixes: [
      'Menambahkan .info / .infobot / .ping / .owner dengan metrik RAM, uptime, dan cache',
      'Menampilkan informasi developer resmi starpit.my.id dan kontak dukungan',
    ],
  },
  'core-autoreply.js': {
    category: 'core',
    status: 'Baru',
    fixes: [
      'Mesin Auto-Reply real-time mendukung exact, contains, startsWith, dan regex',
      'Mendukung variabel dinamis {name}, {time}, {date}, {botname}, {developer} & cooldown anti-spam',
      'Terintegrasi dua arah antara chat WhatsApp (.autoreply) dan Dashboard Web',
    ],
  },
  'aiart.js': {
    category: 'art',
    status: 'Diperbaiki',
    fixes: [
      'Menambahkan pengaman global.keys?.[sender] agar tidak crash saat properti belum ada',
      'Menghapus potensi double-reply akibat bentrok command dengan edit.js',
    ],
  },
  'cerpen.js': {
    category: 'cerpen',
    status: 'Diperbaiki',
    fixes: [
      'Memperbaiki perintah gabungan seperti .cerpenremaja yang sebelumnya gagal membaca genre',
      'Mengamankan pembacaan thumbnail agar tidak crash jika file aset belum tersedia',
    ],
  },
  'donghua.js': {
    category: 'anime',
    status: 'Diperbaiki',
    fixes: [
      'Menormalisasi parsing args array/string dan menambahkan timeout permintaan HTTP',
    ],
  },
  'edit.js': {
    category: 'ai',
    status: 'Diperbaiki',
    fixes: [
      'Memperbaiki bug infinite loop di .toanime2 (menambahkan tryng += 1)',
      'Menghapus duplikasi command yang bentrok dengan aiart.js',
      'Menambahkan encodeURIComponent pada parameter prompt API',
    ],
  },
  'ephoto.js': {
    category: 'ephoto',
    status: 'Diperbaiki',
    fixes: [
      'Memperbaiki crash args.split("|") saat args berbentuk array',
      'Mengganti thumbnail sync dengan safeReadBuffer dan menyematkan kredit starpit.my.id',
    ],
  },
  'fakeff.js': {
    category: 'maker',
    status: 'Diperbaiki',
    fixes: [
      'Membungkus registerFont() dengan pengecekan fs.existsSync agar bot tidak crash saat startup',
      'Memperbaiki context binding pada cht.reply',
    ],
  },
  'game-ulartangga.js': {
    category: 'game',
    status: 'Diperbaiki',
    fixes: [
      'Memperbaiki typo instruksi .*kocok* menjadi *.kocok*',
      'Menambahkan fallback aman ketika gagal mengunduh gambar papan/thumbnail',
    ],
  },
  'hd.js': {
    category: 'tools',
    status: 'Diperbaiki',
    fixes: [
      'Menambahkan blok try/catch dan timeout agar error API tidak menggantung proses bot',
      'Menambahkan pengaman keys?.[sender]',
    ],
  },
  'image.js': {
    category: 'image',
    status: 'Diperbaiki',
    fixes: [
      'Memperbaiki command gabungan seperti .imagecosplay agar genre terbaca dari cht.cmd',
      'Mengamankan pembacaan thumbnail bell.jpg',
    ],
  },
  'imageios.js': {
    category: 'tools',
    status: 'Diperbaiki',
    fixes: [
      'Memvalidasi msgTimestamp numerik sebelum dikalikan 1000 agar tidak menghasilkan NaN',
    ],
  },
  'inquiry.js': {
    category: 'tools',
    status: 'Diperbaiki',
    fixes: [
      'Memperbaiki path import limit.js agar tidak gagal saat module load',
      'Memperbaiki cht.delete(id) menjadi cht.delete(cht.key) dan normalisasi args',
    ],
  },
  'jpm.js': {
    category: 'owner',
    status: 'Diperbaiki',
    fixes: [
      'Mengamankan fungsi getThumbnail() agar tidak crash jika data.jpg belum ada',
      'Menyeragamkan identitas broadcast ke starpit.my.id',
    ],
  },
  'nanobanana.js': {
    category: 'ai',
    status: 'Diperbaiki',
    fixes: [
      'Memperbaiki typo media type "\'sticker" menjadi "sticker" dan duplikasi cmd "nano"',
      'Membatasi polling job maksimal 20 iterasi agar tidak infinite loop',
      'Memindahkan penghapusan file sementara ke blok finally agar tidak bocor di disk',
    ],
  },
  'random.js': {
    category: 'random',
    status: 'Diperbaiki',
    fixes: [
      'Mendefinisikan sleep() yang sebelumnya hilang dan memicu ReferenceError di .ppcp',
      'Memperbaiki posisi parameter { quoted: cht } pada .storyanime',
      'Menambahkan error reply di .harisangar dan validasi format tanggal primbon',
    ],
  },
  'rpg-gacha.js': {
    category: 'gacha',
    status: 'Diperbaiki',
    fixes: [
      'Memperbaiki celah saldo pada .double dan .split (wajib cek saldo >= 2x taruhan)',
      'Menyeragamkan perbandingan BigInt dan path database data/panen.json',
    ],
  },
  'sambungkata.js': {
    category: 'game',
    status: 'Diperbaiki',
    fixes: [
      'Menginisialisasi Data.preferences[chat] ??= {} untuk mencegah crash saat pertama main',
    ],
  },
  'scrape-mediafire.js': {
    category: 'downloader',
    status: 'Diperbaiki',
    fixes: [
      'Menambahkan pengaman keys?.[sender] dan pesan error yang informatif saat gagal scrape',
    ],
  },
  'scrape-search.js': {
    category: 'search',
    status: 'Diperbaiki',
    fixes: [
      'Menghapus import tidak terpakai dan menambahkan guard jika poster karakter kosong',
    ],
  },
  'scrape-tiktokdl.js': {
    category: 'downloader',
    status: 'Diperbaiki',
    fixes: [
      'Menambahkan pengaman keys?.[sender] dan delay antar pengiriman slide foto',
    ],
  },
  'shortlink.js': {
    category: 'tools',
    status: 'Diperbaiki',
    fixes: [
      'Memperbaiki crash args.indexOf("|") saat args berupa array di .readmore',
    ],
  },
  'spotify.js': {
    category: 'downloader',
    status: 'Diperbaiki',
    fixes: [
      'Normalisasi query lagu/URL dan menambahkan pengaman keys?.[sender]',
    ],
  },
  'sticker.js': {
    category: 'sticker',
    status: 'Diperbaiki',
    fixes: [
      'Menambahkan sleep() yang sebelumnya hilang (ReferenceError) di .fstick',
      'Memperbaiki crash args.trim() dan memperbarui watermark packname ke starpit.my.id',
    ],
  },
  'swgc.js': {
    category: 'group',
    status: 'Diperbaiki',
    fixes: [
      'Memvalidasi input kosong sebelum memanggil relayMessage status grup',
    ],
  },
  'topglobalatm.js': {
    category: 'rpg',
    status: 'Diperbaiki',
    fixes: [
      'Menambahkan guard untuk Exp.groupMembers agar tidak crash saat array kosong/undefined',
      'Menyeragamkan sumber data ke data/panen.json',
    ],
  },
  'topglobalenergy.js': {
    category: 'rpg',
    status: 'Diperbaiki',
    fixes: [
      'Menambahkan await pada func.getName() dan guard tipe string sebelum rendering',
    ],
  },
};
