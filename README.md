# Euclidean

Aplikasi web yang membandingkan running time Algoritma Euclidean (FPB/GCD) versi **iteratif** dan **rekursif**.
Studi kasusnya adalah menyederhanakan rasio kapasitas pengiriman antar rute pada
[Amazon Delivery Dataset](https://www.kaggle.com/datasets/sujalsuthar/amazon-delivery-dataset) (Kaggle).

Kompleksitas waktu kedua versi: **O(log(min(a, b)))**.

## Menjalankan

Buka `index.html` langsung di browser. Tidak perlu server, instalasi, atau proses build.

Halaman yang tersedia:

| Halaman | Isi |
|---|---|
| `index.html` | Eksperimen: pilihan mode (iteratif, rekursif, keduanya), skenario masukan, ukuran masukan N, grafik dan tabel running time, simulator rasio dua rute |
| `dataset.html` | 78 pasangan rute beserta FPB, rasio sederhana, dan jejak langkah modulo, lalu tabel 43.739 pesanan mentah yang bisa dicari dan diurutkan |
| `analisis.html` | Pseudocode kedua versi dan ringkasan kompleksitas waktu serta ruang |

## Definisi

- **Rute**: kombinasi kolom `Area` dan `Vehicle`, misalnya `Metropolitian · motorcycle`. Ada 13 rute.
- **Kapasitas** rute: jumlah pesanan pada rute itu.
- **Rasio** dua rute: `A : B` dibagi `FPB(A, B)`. Contoh: 19.360 : 10.681 dengan FPB 11 menjadi 1.760 : 971.
- **Ukuran masukan N**: kapasitas dihitung dari N pesanan pertama di CSV, lalu FPB dihitung untuk semua pasangan rute.

Skenario masukan:

| Skenario | Masukan | Langkah |
|---|---|---|
| Data rute | Semua pasangan kapasitas rute dari N pesanan pertama | Bergantung data |
| Terbaik | (N, N) | 1 |
| Terburuk | Dua bilangan Fibonacci berurutan terbesar yang ≤ N (teorema Lamé) | Maksimum |

## Cara pengukuran

Setiap titik diukur setelah pemanasan JIT. Nilai yang ditampilkan adalah median dari 5 pengukuran. Satu pengukuran
mengulang semua pasangan masukan minimal 20 ms, lalu total waktunya dibagi jumlah pemanggilan, sehingga satuannya
**ns per pemanggilan**. Urutan iteratif dan rekursif diselang-seling agar tidak ada bias urutan. Hasilnya bergantung
pada browser dan perangkat.

## Struktur

```
index.html, dataset.html, analisis.html
assets/css/style.css       Stylesheet
assets/js/algoritma.js     FPB iteratif dan rekursif, jejak langkah, kapasitas, pembentuk operan
assets/js/app.js           Logika halaman eksperimen dan dataset
assets/fonts/              Font lokal
data/amazon_delivery.csv   Data sumber
data/data.js, pesanan.js   Dibuat otomatis dari CSV
scripts/build-data.mjs     Pembuat data/*.js
tests/test.js              Uji algoritma
```

## Perintah

Membuat ulang data dari CSV (butuh Node.js):

```
node scripts/build-data.mjs
```

Menjalankan uji algoritma:

```
node tests/test.js
```

## Sumber data

Amazon Delivery Dataset oleh Sujal Suthar, Kaggle:
https://www.kaggle.com/datasets/sujalsuthar/amazon-delivery-dataset
