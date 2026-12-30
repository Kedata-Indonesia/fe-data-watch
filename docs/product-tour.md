# Panduan pengguna (product tour)

Tur interaktif Data Watch memakai `driver.js` dan didefinisikan di:

- `services/features/tour/steps.js` — daftar langkah tur.
- `services/features/tour/product-tour-provider.js` — controller tur (auto-start, navigasi, fallback popover, persistensi).
- `services/features/tour/state.mjs` — logika versi/status/localStorage yang diuji di `tests/tour-state.test.js`.
- `services/features/tour/tour-context.js` — hook `useProductTour()` untuk tombol replay.

## Menambah atau mengubah langkah

Edit `TOUR_STEPS` di `services/features/tour/steps.js`. Setiap langkah memiliki:

- `id` — nama unik langkah.
- `route` — fungsi yang mengembalikan path tujuan (mis. `/app/upload`).
- `target` — fungsi yang mengembalikan satu selector atau array selector `data-tour`. Selector pertama yang ada dipakai; bila tidak ada, `driver.js` menampilkan popover di tengah.
- `title` dan `description` — teks popover.
- `side`, `align`, `waitMs` — opsional untuk posisi dan lama menunggu target async.

Tambahkan atribut `data-tour="nama-target"` pada elemen tujuan di komponen/halaman terkait, lalu daftarkan selector-nya di langkah. Untuk halaman yang butuh sesi upload, sertakan selector cadangan (mis. tab navigasi `data-tour="nav-table"`) agar highlight tetap muncul bila halaman diarahkan balik ke `/app/upload`.

## Versi dan persistensi

- `CURRENT_TOUR_VERSION` berada di `services/features/tour/state.mjs`. Naikkan versinya bila langkah berubah signifikan agar tur muncul lagi sekali untuk semua pengguna.
- Status `completed`/`skipped` disimpan di `localStorage` dengan key `dw-tour-state:<user id>` lalu disinkronkan ke `PUT /v1/auth/tour` pada `be-data-watch`.
- Backend menyimpan state per user di koleksi `tour_states`; versi lebih rendah tidak menimpa versi lebih tinggi dan permintaan yang sama idempotent. Profil (`GET /v1/auth/profile`) mengembalikan `tour_completed_version`, `tour_status`, dan `tour_updated_at`.
- Bila API gagal, status lokal tetap dipakai dan dicoba disinkronkan lagi saat aplikasi dibuka berikutnya.

## Replay dan aksesibilitas

Tombol **Tur Aplikasi** di header dan menu profil memanggil `start({ force: true })`. Tur mendukung tombol tutup, `Esc`, navigasi keyboard, fokus pada popover, serta mematikan animasi saat `prefers-reduced-motion: reduce`.

## Test

```bash
yarn test
```
