/**
 * @typedef TourStepDef
 * @property {string} id
 * @property {() => string} route
 * @property {() => string | string[]} target
 * @property {string} title
 * @property {string} description
 * @property {import('driver.js').Side | (() => import('driver.js').Side)} [side]
 * @property {import('driver.js').Alignment} [align]
 * @property {number} [waitMs]
 */

/** @type {TourStepDef[]} */
export const TOUR_STEPS = [
  {
    id: 'upload',
    route: () => '/app/upload',
    target: () => ['[data-tour="upload-dropzone"]', '[data-tour="nav-table"]'],
    title: 'Selamat datang di Data Watch',
    description:
      'Unggah file CSV atau XLSX di area ini. Data diproses untuk sesi sementara dan tidak disimpan permanen di platform.',
    side: 'bottom',
    align: 'center',
    waitMs: 5000,
  },
  {
    id: 'table',
    route: () => '/app/table',
    target: () => ['[data-tour="table-preview"]', '[data-tour="nav-table"]'],
    title: 'Preview tabel',
    description:
      'Setelah unggahan selesai, lihat isi tabel di sini. Atur kolom yang ditampilkan lewat menu Settings di bagian bawah.',
    side: 'top',
    align: 'center',
    waitMs: 5000,
  },
  {
    id: 'exploration',
    route: () => '/app/exploration',
    target: () => ['[data-tour="exploration-panel"]', '[data-tour="nav-exploration"]'],
    title: 'Profiling otomatis',
    description:
      'Exploration merangkum statistik variabel, korelasi, missing values, dan metadata AI. Pilih menu di kiri untuk lompat ke bagian tertentu.',
    side: 'bottom',
    align: 'center',
    waitMs: 5000,
  },
  {
    id: 'data-quality',
    route: () => '/app/data-quality',
    target: () => ['[data-tour="data-quality-rules"]', '[data-tour="nav-data-quality"]'],
    title: 'Data quality rules',
    description:
      'Tambahkan aturan pemeriksaan pada kolom, jalankan ulang pemeriksaan, lalu tinjau temuan dan unduh laporannya.',
    side: 'bottom',
    align: 'start',
    waitMs: 5000,
  },
  {
    id: 'check-queue',
    route: () => '/check-queue',
    target: () => ['[data-tour="check-queue-form"]'],
    title: 'Antrean pemeriksaan',
    description:
      'Halaman ini dipakai untuk mengecek posisi antrean berdasarkan email. Masukkan email lalu tekan tombol untuk melihat nomornya.',
    side: 'bottom',
    align: 'center',
    waitMs: 5000,
  },
  {
    id: 'session-export',
    route: () => '/app/upload',
    target: () => ['[data-tour="tour-export"]'],
    title: 'Ekspor dan impor sesi',
    description:
      'Tombol Export mengunduh sesi aktif dalam format .dat, sedangkan New File atau unggah ulang dipakai untuk membuka sesi baru.',
    side: 'bottom',
    align: 'end',
    waitMs: 5000,
  },
  {
    id: 'replay',
    route: () => '/app/upload',
    target: () => ['[data-tour="tour-replay"]'],
    title: 'Tur aplikasi',
    description:
      'Kapan pun ingin melihat panduan ini lagi, klik tombol Tur Aplikasi di header atau lewat menu profil. Status tur tersimpan di akunmu.',
    side: 'bottom',
    align: 'end',
    waitMs: 5000,
  },
];
