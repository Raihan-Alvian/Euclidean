// FPB Euclidean: dua versi yang diukur waktunya, versi berjejak untuk ditampilkan, dan pembentuk input uji.

function fpbIteratif(a, b) {
  while (b !== 0) {
    const sisa = a % b;
    a = b;
    b = sisa;
  }
  return a;
}

function fpbRekursif(a, b) {
  return b === 0 ? a : fpbRekursif(b, a % b);
}

// Tiap langkah: [a, b, a mod b]. Versi rekursif melakukan langkah yang sama ditambah satu panggilan basis saat b = 0.
function jejakIteratif(a, b) {
  const langkah = [];
  while (b !== 0) {
    langkah.push([a, b, a % b]);
    const sisa = a % b;
    a = b;
    b = sisa;
  }
  return { fpb: a, langkah };
}

// Kapasitas tiap rute = jumlah pesanannya di antara n pesanan pertama.
function hitungKapasitas(urutan, jumlahRute, n) {
  const kapasitas = new Array(jumlahRute).fill(0);
  for (let i = 0; i < n; i++) kapasitas[urutan.charCodeAt(i) - 65]++;
  return kapasitas;
}

// Hasil: larik datar [a0, b0, a1, b1, ...] berisi pasangan yang akan dihitung FPB-nya.
function operan(skenario, n, urutan, jumlahRute) {
  if (skenario === 'terbaik') return [n, n];
  if (skenario === 'terburuk') {
    let a = 1, b = 1;
    while (a + b <= n) [a, b] = [a + b, a];
    return [a, b];
  }
  const k = hitungKapasitas(urutan, jumlahRute, n);
  const hasil = [];
  for (let i = 0; i < k.length; i++)
    for (let j = i + 1; j < k.length; j++)
      if (k[i] || k[j]) hasil.push(k[i], k[j]); // FPB(0, 0) tidak terdefinisi
  return hasil;
}

if (typeof module !== 'undefined') {
  module.exports = { fpbIteratif, fpbRekursif, jejakIteratif, hitungKapasitas, operan };
}
