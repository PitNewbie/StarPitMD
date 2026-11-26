# StarpitBot WA Engine

Bot WhatsApp modular berbasis Baileys ESM yang telah diperbaiki, dirapikan tata letak `.menu`, `.me`, `.info`, `.owner`, dilengkapi sistem **Auto-Reply** dan **Optimasi Performa** oleh **starpit.my.id**.

## Cara Menjalankan Bot Secara Langsung

1. Masuk ke folder `bot/` dan install dependencies:
   ```bash
   cd bot
   npm install
   ```
2. Salin `.env.example` menjadi `.env` (opsional, pengaturan utama juga tersimpan di `data/config.json`):
   ```bash
   cp .env.example .env
   ```
3. Jalankan bot:
   ```bash
   # Login menggunakan QR Code
   npm start

   # Atau login menggunakan Pairing Code
   PAIRING_NUMBER=6281234567890 npm run pairing
   ```

## Fitur Utama
- **Tata Letak Terpadu**: `.menu`, `.menu <kategori>`, `.allmenu`, `.me`, `.info`, `.owner`, `.ping`, `.daily`.
- **Auto-Reply Engine**: Mendukung pencocokan `exact`, `contains`, `startsWith`, dan `regex` dengan variabel dinamis (`{name}`, `{time}`, `{botname}`, `{developer}`), filter scope (`all`/`private`/`group`), dan cooldown anti-spam.
- **25 Plugin Diperbaiki**: Perbaikan infinite loop `toanime2`, error `sleep is not defined`, parsing `args` array/string, pengaman `BigInt` saldo RPG (`double`/`split`), pengaman `keys[sender]` dan file thumbnail, serta penghapusan duplikasi command.
- **Optimasi Performa**: Response caching dengan TTL, rate-limiting per user, cache metadata grup, dan auto-prune session game kadaluwarsa.

---
Developed by **starpit.my.id**
