# Rekod Kehadiran Murid

React, Vite, Tailwind CSS dan Supabase. Pilih kelas dan tarikh Malaysia, rekod status dan catatan, kemudian eksport CSV harian atau ringkasan mengikut tempoh.

## Pembangunan dan Vercel

Jalankan `npm ci`, kemudian `npm run dev`. Bina dengan `npm run build` (output `dist`). Tanpa konfigurasi Supabase, aplikasi memaparkan demo sementara menggunakan murid rekaan sahaja.

1. Gunakan projek Supabase baharu khusus untuk satu sekolah. Jalankan `supabase/schema.sql` sekali dalam SQL Editor. Jangan jalankan ke atas projek sedia ada yang mempunyai jadual sama.
2. Salin `.env.example` ke `.env.local` dan isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY. Tetapkan kedua-duanya di Vercel dan bina semula. Gunakan kunci publishable sahaja.
3. Tetapkan Site URL Supabase Auth kepada domain Vercel. Daftar dan sahkan e-mel pentadbir. Dalam SQL Editor, gantikan alamat contoh dan jalankan arahan ini.

```sql
update public.profiles p set role = 'admin', is_active = true
from auth.users u where p.id = u.id and u.email_confirmed_at is not null
and u.email = 'admin@example.com' returning p.id;
```

4. Log masuk semula. Semak identiti pendaftar sebelum mengaktifkan mereka di Urus Pengguna. Semua guru aktif boleh membaca dan mengubah semua kelas, murid dan rekod sekolah. Memadam kelas atau murid turut memadam rekod berkaitan.
