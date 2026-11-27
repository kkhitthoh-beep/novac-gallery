# NOVAC GALLERY — file awal website

Isi folder:
- index.html: halaman katalog
- style.css: tampilan responsif
- app.js: membaca tabel `public.products`, pilihan warna, keranjang, checkout WhatsApp
- config.js: konfigurasi Supabase dan nomor WhatsApp

## Sebelum dipublikasikan
1. Buka `config.js`.
2. Isi `supabaseUrl` dengan Project URL Supabase.
3. Isi `supabaseAnonKey` dengan publishable/anon key (bukan service_role).
4. Isi `whatsappNumber` dengan nomor WhatsApp toko format internasional, contoh 62812xxxxxxx.
5. Pastikan tabel `public.products` dapat dibaca oleh role `anon` melalui kebijakan RLS SELECT.
6. Pastikan kolom harga bernama `price`, stok `stock`, dan pilihan warna `color_options`.
7. Upload ke root repository GitHub `novac-gallery` dengan nama file persis seperti di atas.

Catatan:
- File ini belum mengimplementasikan login/dashboard admin atau upload gambar. Itu tahap berikutnya setelah katalog berhasil tampil.
- Pembacaan gambar mendukung kolom `image_url`, `image`, `photo_url`, atau `image_path` jika nilainya berupa URL publik.
- Jangan masukkan service_role key atau password ke website publik.
