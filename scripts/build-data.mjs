// Membuat data/data.js dan data/pesanan.js dari data/amazon_delivery.csv. Jalankan ulang jika CSV berubah:
//   node scripts/build-data.mjs
// File .js dipakai agar halaman bisa dibuka langsung (file://) tanpa server; browser memblokir fetch CSV lokal.
import { readFileSync, writeFileSync } from 'node:fs';

const DATA_DIR = new URL('../data/', import.meta.url); // path relatif ke file ini, jadi bisa dijalankan dari folder mana pun
const [header, ...baris] = readFileSync(new URL('amazon_delivery.csv', DATA_DIR), 'utf8').trim().split(/\r?\n/);
const kolom = header.split(',');
const ix = (nama) => kolom.indexOf(nama);
const rows = baris.map((b) => {
  const f = b.split(','); // aman: tidak ada koma di dalam nilai (semua baris tepat 16 kolom)
  if (f.length !== kolom.length) throw new Error(`Baris rusak: ${b}`);
  return f.map((v) => v.trim()); // beberapa nilai di CSV berakhiran spasi, misalnya "Urban "
});

// ---------- data.js: urutan rute per pesanan, untuk eksperimen FPB ----------
const rute = [];
let urutan = '';
for (const f of rows) {
  const nama = `${f[ix('Area')]} · ${f[ix('Vehicle')]}`;
  let i = rute.indexOf(nama);
  if (i < 0) i = rute.push(nama) - 1;
  urutan += String.fromCharCode(65 + i); // satu huruf per pesanan, urutan sama dengan CSV
}
writeFileSync(
  new URL('data.js', DATA_DIR),
  `// Dibuat otomatis oleh build-data.mjs dari amazon_delivery.csv. Jangan diedit manual.\n` +
  `const DATA = ${JSON.stringify({ rute, urutan })};\n`
);
console.log(`data.js: ${urutan.length} pesanan, ${rute.length} rute`);

// ---------- pesanan.js: tabel pesanan untuk halaman Dataset Rute ----------
// Kolom kategori disimpan sebagai kamus + satu huruf per baris agar file tetap kecil. "NaN" di CSV menjadi null (tidak tercatat).
const kamus = {};
const kode = {};
const URUTAN_LALIN = ['Low', 'Medium', 'High', 'Jam']; // urutan tingkat kepadatan, bukan abjad
for (const [kunci, csv] of [['area', 'Area'], ['kendaraan', 'Vehicle'], ['cuaca', 'Weather'], ['lalin', 'Traffic'], ['kategori', 'Category'], ['tanggal', 'Order_Date']]) {
  const nilai = [...new Set(rows.map((f) => f[ix(csv)]).filter((v) => v !== 'NaN'))];
  nilai.sort(kunci === 'lalin' ? (p, q) => URUTAN_LALIN.indexOf(p) - URUTAN_LALIN.indexOf(q) : undefined);
  if (kunci === 'lalin' && nilai.some((v) => !URUTAN_LALIN.includes(v))) throw new Error(`Nilai Traffic baru: ${nilai}`);
  kamus[kunci] = [...nilai, null];
  kode[kunci] = rows.map((f) => {
    const v = f[ix(csv)];
    return String.fromCharCode(65 + (v === 'NaN' ? nilai.length : nilai.indexOf(v)));
  }).join('');
}

// Jarak garis lurus toko ke tujuan (haversine). Koordinat toko 0 atau negatif dianggap tidak valid.
function jarak(f) {
  const [la1, lo1, la2, lo2] = ['Store_Latitude', 'Store_Longitude', 'Drop_Latitude', 'Drop_Longitude'].map((c) => +f[ix(c)]);
  if (la1 <= 0 || lo1 <= 0) return null;
  const r = Math.PI / 180;
  const h = Math.sin(((la2 - la1) * r) / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}
const angka = (v) => (v === '' || v === 'NaN' ? null : +v);

const pesanan = {
  kamus,
  id: rows.map((f) => f[ix('Order_ID')]).join(''), // semua Order_ID tepat 13 karakter
  ...kode,
  jarak: rows.map(jarak),
  waktu: rows.map((f) => angka(f[ix('Delivery_Time')])),
  rating: rows.map((f) => angka(f[ix('Agent_Rating')])),
  umur: rows.map((f) => angka(f[ix('Agent_Age')])),
};
if (rows.some((f) => f[ix('Order_ID')].length !== 13)) throw new Error('Order_ID tidak 13 karakter');
writeFileSync(
  new URL('pesanan.js', DATA_DIR),
  `// Dibuat otomatis oleh build-data.mjs dari amazon_delivery.csv. Jangan diedit manual.\n` +
  `const PESANAN = ${JSON.stringify(pesanan)};\n`
);
const valid = pesanan.jarak.filter((j) => j !== null).sort((p, q) => p - q);
console.log(`pesanan.js: ${rows.length} baris; jarak valid ${valid.length}, min ${valid[0]} km, median ${valid[valid.length >> 1]} km, maks ${valid.at(-1)} km`);
