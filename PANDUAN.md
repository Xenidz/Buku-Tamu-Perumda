# Buku Tamu — Panduan singkat
1. Coba dulu tanpa database: buka `index.html` (form) dan `admin.html` (rekap, PIN uji 123456). Data hanya di browser.
2. Database: supabase.com → New project → SQL Editor → tempel `supabase/schema.sql` → Run. (Aman dijalankan ulang di proyek lama; ini menutup akses baca publik.)
3. Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` (anon/publishable, BUKAN service_role) di `js/config.js`.
4. Zip folder → Netlify (perbarui situs yang sama agar alamat/QR tidak berubah).
5. Buka `/admin.html` → masukkan PIN (awal 123456) → Pengaturan → ganti PIN, atur nama/NIPP/jabatan tanda tangan.
6. Excel/PDF mengikuti rentang yang dipilih. "Cadangkan semua bulan" = ZIP berisi Excel tiap bulan.
7. Admin → ikon ✎ di baris tamu → ubah keperluan, tanggal, dan waktu kunjungan. Proyek Supabase yang sudah berjalan: jalankan dulu `supabase/update_ubah_waktu.sql` di SQL Editor.
