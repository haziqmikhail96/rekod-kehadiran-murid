# Rekod Kehadiran Murid

Webapp ringkas untuk merekod kehadiran murid harian menggunakan **React + Vite + Tailwind CSS + Supabase** dan dihoskan di **Netlify**.

## Ciri-ciri
- **Kehadiran Harian**: Pilih tarikh & kelas, tandakan status (`Hadir`, `Tidak Hadir`, `Lewat`, `Bersebab`) dengan satu klik, tambah catatan, carian murid, tapisan status, dan butang *Tandakan Semua Hadir*.
- **Urus Murid & Kelas**: Tambah atau padam kelas dan murid dengan serta-merta.
- **Ringkasan & Eksport CSV**: Lihat peratus kehadiran mengikut tempoh tarikh dan eksport rekod ke CSV.

## Sumber Projek
- **GitHub**: https://github.com/haziqmikhail96/rekod-kehadiran-murid
- **Netlify**: https://rekod-kehadiran-murid.netlify.app
- **Supabase**: Projek `rekod-kehadiran-murid` (`ap-southeast-1`)

## Jalankan Secara Lokal
```bash
npm install
cp .env.example .env.local
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

Skema pangkalan data boleh dirujuk di `supabase/schema.sql`.

> **Nota keselamatan**: Polisi RLS semasa dibuka untuk kegunaan demo tanpa log masuk. Untuk kegunaan produksi sekolah, tambah Supabase Auth dan ketatkan polisi RLS mengikut peranan guru.
