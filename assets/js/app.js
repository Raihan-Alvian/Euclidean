// Logika halaman Eksperimen (index.html) dan Dataset Rute (dataset.html). Algoritma ada di algoritma.js.
const fmt = new Intl.NumberFormat('id-ID');
const fmt1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const $ = (id) => document.getElementById(id);
const pilihan = (nama) => document.querySelector(`[name="${nama}"]:checked`).value;

const WARNA = { iteratif: '#7b1318', rekursif: '#1960a3' };
const NAMA = { iteratif: 'Iteratif', rekursif: 'Rekursif' };
const FPB = { iteratif: fpbIteratif, rekursif: fpbRekursif };
// Selain warna, seri dibedakan bentuk penanda (lingkaran vs persegi) agar tetap terbaca oleh buta warna dan saat dicetak.
const PENANDA = {
  iteratif: (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="${WARNA.iteratif}" stroke="#fff" stroke-width="2"/>`,
  rekursif: (x, y) => `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="${WARNA.rekursif}" stroke="#fff" stroke-width="2"/>`,
};

const UKURAN_DASAR = [10, 100, 500, 1000, 2500, 5000, 10000];
const MIN_MS = 20;
const ULANG = 5;
let penampung = 0; // hasil FPB di-XOR ke sini agar mesin JS tidak membuang pemanggilan yang hasilnya tak terpakai

if (typeof DATA === 'undefined') {
  $('galat-data').hidden = false;
  document.querySelectorAll('main input, main button, main select').forEach((el) => (el.disabled = true));
} else {
  document.querySelectorAll('[data-jumlah-pesanan]').forEach((el) => (el.textContent = fmt.format(DATA.urutan.length)));
  if ($('form-uji')) siapkanEksperimen();
  if ($('tabel-rute')) siapkanDataset();
}
if ($('isi-pesanan')) siapkanPesanan();

/* ---------- Bersama ---------- */

function ruteTerurut() {
  const kap = hitungKapasitas(DATA.urutan, DATA.rute.length, DATA.urutan.length);
  return DATA.rute.map((nama, i) => ({ nama, kapasitas: kap[i] })).sort((p, q) => q.kapasitas - p.kapasitas);
}

// Isi kotak FPB, rasio, dan jejak "a = b × q + r" untuk satu pasangan.
function tampilkanFpb(a, b, el) {
  const { fpb, langkah } = jejakIteratif(a, b);
  console.assert(fpb === fpbRekursif(a, b), 'iteratif dan rekursif harus sama');
  el.fpb.textContent = fmt.format(fpb);
  el.rasio.textContent = `${fmt.format(a / fpb)} : ${fmt.format(b / fpb)}`;
  el.jejak.innerHTML = langkah.map(([x, y, sisa], k) =>
    `<span${k === langkah.length - 1 ? ' class="last"' : ''}>${k + 1}. ${fmt.format(x)} = ${fmt.format(y)} × ${fmt.format((x - sisa) / y)} + ${fmt.format(sisa)}</span>`).join('');
  el.langkah.textContent = `Iteratif: ${langkah.length} iterasi. Rekursif: ${langkah.length + 1} pemanggilan (termasuk kasus basis).`;
}

/* ---------- Halaman Eksperimen ---------- */

function siapkanEksperimen() {
  const slider = $('n'), chips = [...document.querySelectorAll('.chip')];
  const setN = (n) => {
    slider.value = n;
    $('n-tampil').textContent = fmt.format(n);
    chips.forEach((c) => c.setAttribute('aria-pressed', String(+c.dataset.n === n)));
  };
  slider.addEventListener('input', () => setN(+slider.value));
  chips.forEach((c) => c.addEventListener('click', () => setN(+c.dataset.n)));
  setN(+slider.value);

  const info = {
    data: 'N = jumlah pesanan pertama yang dihitung. Semua pasangan rute disederhanakan dengan kapasitas dari N pesanan itu.',
    terbaik: 'a = b = N, selesai dalam 1 langkah. Batas bawah running time.',
    terburuk: 'Dua bilangan Fibonacci berurutan terbesar yang ≤ N (teorema Lamé). Batas atas running time.',
  };
  const tulisInfo = () => ($('skenario-info').textContent = info[pilihan('skenario')]);
  document.querySelectorAll('[name=skenario]').forEach((el) => el.addEventListener('change', tulisInfo));
  tulisInfo();

  let hasil = null;
  const gambarUlang = () => { if (hasil) { gambarGrafik(hasil); gambarTabel(hasil); } };
  document.querySelectorAll('[name=mode]').forEach((el) => el.addEventListener('change', () => { gambarLegenda(); gambarUlang(); }));
  $('sumbu-log').addEventListener('change', gambarUlang);
  gambarLegenda();

  $('form-uji').addEventListener('submit', async (e) => {
    e.preventDefault();
    const tombol = $('tombol-uji');
    const n = +slider.value, skenario = pilihan('skenario');
    const ukuran = [...new Set([...UKURAN_DASAR, n])].sort((p, q) => p - q);
    tombol.disabled = true;
    try {
      sekali(fpbIteratif, [832040, 514229]); // pemanasan: biarkan JIT mengompilasi kedua fungsi sebelum diukur
      sekali(fpbRekursif, [832040, 514229]);
      const baris = [];
      for (const [k, ni] of ukuran.entries()) {
        tampilkanProgres(`Mengukur N = ${fmt.format(ni)}`, k, ukuran.length);
        await new Promise((r) => setTimeout(r, 0)); // beri browser kesempatan menggambar progres
        const ops = operan(skenario, ni, DATA.urutan, DATA.rute.length);
        baris.push({ n: ni, ops, langkah: rataLangkah(ops), waktu: ukur(ops) });
      }
      hasil = { n, skenario, baris };
      $('grafik-state').hidden = true;
      $('wadah-grafik').hidden = false;
      gambarUlang();
      $('status').textContent = `Selesai (N=${fmt.format(n)})`;
    } catch (err) {
      const s = $('grafik-state');
      s.hidden = false;
      s.className = 'state is-error';
      s.innerHTML = `<strong>Pengukuran gagal</strong><span>${err.message}. Muat ulang halaman lalu coba lagi.</span>`;
      $('wadah-grafik').hidden = true;
      $('status').textContent = 'Gagal';
    } finally {
      tombol.disabled = false;
    }
  });

  let lebar = 0;
  new ResizeObserver(() => {
    const w = $('wadah-grafik').clientWidth;
    if (hasil && w && w !== lebar) gambarGrafik(hasil);
    lebar = w;
  }).observe($('wadah-grafik'));

  // Simulator: terisi dua rute terbesar di dataset, bisa diganti angka apa pun.
  const [r1, r2] = ruteTerurut();
  $('kap-a').value = r1.kapasitas;
  $('kap-b').value = r2.kapasitas;
  const sim = { fpb: $('sim-fpb'), rasio: $('sim-rasio'), jejak: $('sim-jejak'), langkah: $('sim-langkah') };
  const hitungSim = () => {
    const a = bacaBilangan($('kap-a').value), b = bacaBilangan($('kap-b').value);
    $('kap-a').setAttribute('aria-invalid', String(a === null));
    $('kap-b').setAttribute('aria-invalid', String(b === null));
    const galat = a === null || b === null;
    $('sim-galat').hidden = !galat;
    if (galat) {
      $('sim-galat').textContent = 'Kapasitas harus bilangan bulat dari 1 sampai 1.000.000.000.';
      sim.fpb.textContent = sim.rasio.textContent = '–';
      sim.jejak.innerHTML = sim.langkah.textContent = '';
      return;
    }
    tampilkanFpb(a, b, sim);
  };
  $('kap-a').addEventListener('input', hitungSim);
  $('kap-b').addEventListener('input', hitungSim);
  hitungSim();

  // Ukur sekali saat halaman dibuka agar grafik dan tabel langsung berisi data nyata.
  setTimeout(() => $('form-uji').requestSubmit(), 300);
}

function bacaBilangan(teks) {
  const t = teks.trim();
  const angka = /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replaceAll('.', '') : t; // terima penulisan 10.000
  return /^\d+$/.test(angka) && +angka >= 1 && +angka <= 1e9 ? +angka : null;
}

function tampilkanProgres(teks, k, total) {
  $('status').textContent = `Mengukur ${k + 1}/${total}`;
  const s = $('grafik-state');
  if (!$('wadah-grafik').hidden) return; // grafik lama tetap tampil saat mengukur ulang
  s.hidden = false;
  s.className = 'state';
  s.innerHTML = `<strong>${teks}</strong><span>${k + 1} dari ${total} ukuran masukan</span><progress max="${total}" value="${k}"></progress>`;
}

// Satu pengukuran: ulangi semua pasangan sampai minimal MIN_MS, hasil dalam nanodetik per pemanggilan.
function sekali(fn, ops) {
  const pasangan = ops.length / 2;
  const putaran = Math.ceil(10000 / pasangan); // jam dibaca tiap ±10.000 pemanggilan agar biaya performance.now() tidak ikut terukur
  let panggilan = 0, ms;
  const t0 = performance.now();
  do {
    for (let r = 0; r < putaran; r++)
      for (let i = 0; i < ops.length; i += 2) penampung ^= fn(ops[i], ops[i + 1]);
    panggilan += putaran * pasangan;
    ms = performance.now() - t0;
  } while (ms < MIN_MS);
  return (ms * 1e6) / panggilan;
}

// Kedua algoritma selalu diukur; Mode Algoritma hanya memilih yang ditampilkan.
function ukur(ops) {
  const sampel = { iteratif: [], rekursif: [] };
  for (let t = 0; t < ULANG; t++) {
    const giliran = t % 2 ? ['rekursif', 'iteratif'] : ['iteratif', 'rekursif']; // selang-seling agar tidak ada yang selalu jalan duluan
    for (const a of giliran) sampel[a].push(sekali(FPB[a], ops));
  }
  const median = (xs) => [...xs].sort((p, q) => p - q)[xs.length >> 1];
  return { iteratif: median(sampel.iteratif), rekursif: median(sampel.rekursif) };
}

function rataLangkah(ops) {
  let total = 0;
  for (let i = 0; i < ops.length; i += 2) total += jejakIteratif(ops[i], ops[i + 1]).langkah.length;
  return total / (ops.length / 2);
}

function algoTampil() {
  const m = pilihan('mode');
  return m === 'keduanya' ? ['iteratif', 'rekursif'] : [m];
}

function gambarLegenda() {
  $('legenda').innerHTML = algoTampil().map((a) => `<span>
    <svg width="28" height="10" aria-hidden="true"><line x1="0" x2="28" y1="5" y2="5" stroke="${WARNA[a]}" stroke-width="2"/>${PENANDA[a](14, 5)}</svg>${NAMA[a]}</span>`).join('');
}

function gambarTabel({ n, skenario, baris }) {
  const algos = algoTampil(), dua = algos.length === 2, sintetis = skenario !== 'data';
  const th = (t, num = true) => `<th scope="col" class="label-sm variant${num ? ' num' : ''}">${t}</th>`;
  $('tabel-kepala').innerHTML = `<tr>${th('Ukuran masukan (N)', false)}${sintetis ? th('Masukan (a, b)') : ''}
    ${algos.map((a) => th(`${NAMA[a]} (ns)`)).join('')}${dua ? th('Selisih') : ''}${th('Rata-rata langkah')}</tr>`;
  $('tabel-isi').innerHTML = baris.map((b) => {
    const selisih = b.waktu.rekursif - b.waktu.iteratif;
    return `<tr class="mono-sm${b.n === n ? ' is-current' : ''}"${b.n === n ? ' aria-current="true"' : ''}>
      <td>${fmt.format(b.n)}</td>
      ${sintetis ? `<td class="num">(${fmt.format(b.ops[0])}, ${fmt.format(b.ops[1])})</td>` : ''}
      ${algos.map((a) => `<td class="num c-${a === 'iteratif' ? 'primary' : 'secondary'}">${fmt1.format(b.waktu[a])}</td>`).join('')}
      ${dua ? `<td class="num">${selisih >= 0 ? '+' : '−'}${fmt1.format(Math.abs(selisih))} ns</td>` : ''}
      <td class="num">${fmt1.format(b.langkah)}</td></tr>`;
  }).join('');
  $('tabel-ringkas').textContent = `${baris.length} titik uji ukuran masukan`;
}

// Langkah sumbu "rapi": 1, 2, atau 5 kali pangkat sepuluh.
function langkahRapi(maks, jumlah) {
  const kasar = maks / jumlah;
  const p = 10 ** Math.floor(Math.log10(kasar));
  const f = kasar / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

function gambarGrafik({ n, baris }) {
  const algos = algoTampil();
  const svg = $('grafik'), tooltip = $('tooltip');
  const W = Math.max(300, $('wadah-grafik').clientWidth), H = W < 500 ? 240 : 280;
  const m = { l: 52, r: 16, t: 24, b: 40 };
  const lebarPlot = W - m.l - m.r;
  const maksX = Math.max(...baris.map((b) => b.n));
  const maksY = Math.max(...baris.flatMap((b) => algos.map((a) => b.waktu[a])));
  const ty = langkahRapi(maksY, 4), atasY = Math.ceil(maksY / ty) * ty;
  const y = (v) => H - m.b - (v / atasY) * (H - m.t - m.b);

  // Skala log: pertumbuhan O(log N) tampil sebagai garis lurus, jadi kelas kompleksitasnya terbaca langsung.
  const log = $('sumbu-log').checked;
  let x, tickX, labelX;
  if (log) {
    const lo = Math.floor(Math.log10(Math.min(...baris.map((b) => b.n)))), hi = Math.max(lo + 1, Math.ceil(Math.log10(maksX)));
    x = (v) => m.l + ((Math.log10(v) - lo) / (hi - lo)) * lebarPlot;
    tickX = Array.from({ length: hi - lo + 1 }, (_, i) => 10 ** (lo + i));
    labelX = (v) => fmt.format(v);
  } else {
    const tx = Math.max(1, langkahRapi(maksX, W < 500 ? 2 : 5)), atasX = Math.ceil(maksX / tx) * tx;
    x = (v) => m.l + (v / atasX) * lebarPlot;
    tickX = Array.from({ length: Math.round(atasX / tx) + 1 }, (_, i) => i * tx);
    labelX = (v) => fmt.format(v);
  }

  let isi = '<g font-size="11" fill="#57534e">';
  for (let i = 0; i * ty <= atasY + 1e-9; i++) {
    const v = i * ty;
    isi += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e7e5e4" ${i ? 'stroke-dasharray="3 3"' : ''}/>`;
    isi += `<text x="${m.l - 8}" y="${y(v)}" dy="0.32em" text-anchor="end">${fmt.format(v)} ns</text>`;
  }
  isi += `<line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}" stroke="#e7e5e4"/>`;
  tickX.forEach((v, i) => {
    const anchor = i === tickX.length - 1 ? 'end' : i === 0 && log ? 'start' : 'middle'; // label ujung tidak terpotong
    isi += `<text x="${x(v)}" y="${H - m.b + 18}" text-anchor="${anchor}">${labelX(v)}</text>`;
  });
  isi += `<text x="${W - m.r}" y="${H - 4}" text-anchor="end">N${log ? ' (skala log)' : ''}</text></g>`;
  // Penanda N pilihan pengguna, sama dengan baris yang disorot di tabel.
  isi += `<line x1="${x(n)}" x2="${x(n)}" y1="${m.t}" y2="${H - m.b}" stroke="#78716c" stroke-dasharray="2 3"/>`;
  const anchorN = x(n) > W - m.r - 50 ? 'end' : x(n) < m.l + 50 ? 'start' : 'middle';
  isi += `<text x="${x(n)}" y="${m.t - 8}" text-anchor="${anchorN}" font-size="11" fill="#7b1318">N = ${fmt.format(n)}</text>`;
  isi += `<line id="garis-sorot" y1="${m.t}" y2="${H - m.b}" stroke="#a8a29e" visibility="hidden"/>`;
  for (const a of algos) {
    const titik = baris.map((b) => [x(b.n), y(b.waktu[a])]);
    isi += `<polyline points="${titik.join(' ')}" fill="none" stroke="${WARNA[a]}" stroke-width="2"/>`;
    isi += titik.map(([px, py]) => PENANDA[a](px, py)).join('');
  }
  isi += `<rect x="${m.l}" y="${m.t}" width="${lebarPlot}" height="${H - m.t - m.b}" fill="transparent"/>`; // area tangkap hover

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  svg.innerHTML = isi;

  // Sorotan saat kursor di atas grafik; angka yang sama tersedia di tabel untuk pengguna keyboard dan pembaca layar.
  const sorot = $('garis-sorot');
  svg.onpointermove = (e) => {
    const kotak = svg.getBoundingClientRect(), skala = kotak.width / W;
    const px = (e.clientX - kotak.left) / skala;
    let k = 0;
    baris.forEach((b, i) => { if (Math.abs(x(b.n) - px) < Math.abs(x(baris[k].n) - px)) k = i; });
    const b = baris[k];
    sorot.setAttribute('x1', x(b.n));
    sorot.setAttribute('x2', x(b.n));
    sorot.setAttribute('visibility', 'visible');
    tooltip.innerHTML = `N = ${fmt.format(b.n)}<br>${algos.map((a) => `${NAMA[a]}: ${fmt1.format(b.waktu[a])} ns`).join('<br>')}`;
    tooltip.hidden = false;
    const kiri = x(b.n) * skala, lebarTip = tooltip.offsetWidth;
    tooltip.style.left = `${kiri + 12 + lebarTip > kotak.width ? kiri - 12 - lebarTip : kiri + 12}px`;
    tooltip.style.top = `${m.t * skala}px`;
  };
  svg.onpointerleave = () => {
    sorot.setAttribute('visibility', 'hidden');
    tooltip.hidden = true;
  };
}

/* ---------- Halaman Dataset Rute ---------- */

function siapkanDataset() {
  const rute = ruteTerurut();
  const pasangan = [];
  for (let i = 0; i < rute.length; i++)
    for (let j = i + 1; j < rute.length; j++) {
      const a = rute[i], b = rute[j], fpb = fpbIteratif(a.kapasitas, b.kapasitas);
      pasangan.push({ a, b, fpb, cari: `${a.nama} ${b.nama}`.toLowerCase() });
    }

  const tbody = $('tabel-rute');
  tbody.innerHTML = pasangan.map((p, i) => `<tr data-i="${i}">
    <td><button type="button" class="row-btn" aria-pressed="false"><span class="a">${p.a.nama}</span><span class="b">${p.b.nama}</span></button></td>
    <td class="num mono-sm">${fmt.format(p.a.kapasitas)} : ${fmt.format(p.b.kapasitas)}</td>
    <td class="num mono-sm c-primary">${fmt.format(p.fpb)}</td>
    <td class="num mono-sm c-secondary">${fmt.format(p.a.kapasitas / p.fpb)} : ${fmt.format(p.b.kapasitas / p.fpb)}</td>
  </tr>`).join('') + '<tr id="baris-kosong" hidden><td colspan="4" class="empty-row"></td></tr>';

  const el = { fpb: $('inspeksi-fpb'), rasio: $('inspeksi-rasio'), jejak: $('inspeksi-jejak'), langkah: $('inspeksi-langkah') };
  const pilih = (i) => {
    tbody.querySelectorAll('tr[data-i]').forEach((tr) => {
      const aktif = +tr.dataset.i === i;
      tr.classList.toggle('is-current', aktif);
      tr.querySelector('button').setAttribute('aria-pressed', String(aktif));
    });
    const p = pasangan[i];
    $('inspeksi-id').textContent = `${p.a.nama} : ${p.b.nama}`;
    tampilkanFpb(p.a.kapasitas, p.b.kapasitas, el);
  };
  tbody.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-i]');
    if (!tr) return;
    pilih(+tr.dataset.i);
    // Di layar sempit panel inspeksi ada di bawah tabel, jadi bawa ke sana agar hasilnya terlihat.
    if (matchMedia('(max-width: 1023px)').matches) $('inspeksi-judul').closest('aside').scrollIntoView({ block: 'nearest' });
  });

  const ringkas = (cocok, kata) => {
    $('jumlah-pasangan').textContent = kata
      ? `${cocok} dari ${pasangan.length} pasangan cocok dengan “${kata}”.`
      : `${pasangan.length} pasangan dari ${rute.length} rute, diurutkan dari kapasitas rute A terbesar.`;
  };
  $('cari').addEventListener('input', () => {
    const kata = $('cari').value.trim().toLowerCase();
    let cocok = 0;
    tbody.querySelectorAll('tr[data-i]').forEach((tr) => {
      const ya = pasangan[+tr.dataset.i].cari.includes(kata);
      tr.hidden = !ya;
      cocok += ya;
    });
    const kosong = $('baris-kosong');
    kosong.hidden = cocok > 0;
    kosong.firstElementChild.textContent = `Tidak ada pasangan rute yang cocok dengan “${$('cari').value.trim()}”. Coba kata lain, misalnya urban atau van.`;
    ringkas(cocok, $('cari').value.trim());
  });

  ringkas(pasangan.length, '');
  pilih(0);
}

/* ---------- Data pesanan (dataset.html) ---------- */

function siapkanPesanan() {
  const KOLOM_PESANAN = [
    { k: 'id', judul: 'Order ID' },
    { k: 'tanggal', judul: 'Tanggal' },
    { k: 'area', judul: 'Area' },
    { k: 'kendaraan', judul: 'Kendaraan' },
    { k: 'cuaca', judul: 'Cuaca' },
    { k: 'lalin', judul: 'Lalu lintas' },
    { k: 'kategori', judul: 'Kategori' },
    { k: 'jarak', judul: 'Jarak (km)', angka: fmt1 },
    { k: 'waktu', judul: 'Waktu antar (menit)', angka: fmt },
    { k: 'rating', judul: 'Rating kurir', angka: fmt1 },
    { k: 'umur', judul: 'Umur kurir', angka: fmt },
  ];
  if (typeof PESANAN === 'undefined') {
    $('galat-pesanan').hidden = false;
    $('kotak-pesanan').hidden = true;
    document.querySelectorAll('#pesanan input, #pesanan select, #pesanan button').forEach((el) => (el.disabled = true));
    return;
  }
  const P = PESANAN, total = P.waktu.length;
  const kode = (k, i) => P[k].charCodeAt(i) - 65; // indeks ke P.kamus[k]
  const label = (k, i) => P.kamus[k][kode(k, i)];
  // Nilai untuk diurutkan; null berarti tidak tercatat dan selalu ditaruh paling bawah.
  const nilai = (k, i) => k === 'id' ? P.id.substr(i * 13, 13) : P.kamus[k] ? (label(k, i) === null ? null : kode(k, i)) : P[k][i];
  const teks = Array.from({ length: total }, (_, i) => `${P.id.substr(i * 13, 13)} ${label('kategori', i)}`.toLowerCase());

  $('jarak-kosong').textContent = fmt.format(P.jarak.filter((j) => j === null).length);

  const isiPilihan = (el, k, semua) => {
    const jumlah = P.kamus[k].map(() => 0);
    for (let i = 0; i < total; i++) jumlah[kode(k, i)]++;
    el.innerHTML = `<option value="">${semua} (${fmt.format(total)})</option>` +
      P.kamus[k].map((v, j) => jumlah[j] ? `<option value="${j}">${v ?? 'Tidak tercatat'} (${fmt.format(jumlah[j])})</option>` : '').join('');
  };
  isiPilihan($('f-area'), 'area', 'Semua');
  isiPilihan($('f-kendaraan'), 'kendaraan', 'Semua');
  isiPilihan($('f-cuaca'), 'cuaca', 'Semua');

  let urut = null; // { k, arah: 1 naik | -1 turun }
  let n = 20;

  const gambarKepala = () => {
    $('kepala-pesanan').innerHTML = KOLOM_PESANAN.map((c) => {
      const aktif = urut && urut.k === c.k;
      const sort = aktif ? (urut.arah === 1 ? 'ascending' : 'descending') : 'none';
      return `<th scope="col" class="sortable${c.angka ? ' num' : ''}" aria-sort="${sort}">
        <button type="button" class="sort label-sm" data-k="${c.k}">${c.judul}<span class="arah" aria-hidden="true">${aktif ? (urut.arah === 1 ? '↑' : '↓') : ''}</span></button></th>`;
    }).join('');
  };

  const gambar = () => {
    const kata = $('cari-pesanan').value.trim().toLowerCase();
    const fa = $('f-area').value, fk = $('f-kendaraan').value, fc = $('f-cuaca').value;
    const cocok = [];
    for (let i = 0; i < total; i++) {
      if (fa !== '' && kode('area', i) !== +fa) continue;
      if (fk !== '' && kode('kendaraan', i) !== +fk) continue;
      if (fc !== '' && kode('cuaca', i) !== +fc) continue;
      if (kata && !teks[i].includes(kata)) continue;
      cocok.push(i);
    }
    if (urut) {
      const { k, arah } = urut;
      cocok.sort((p, q) => {
        const a = nilai(k, p), b = nilai(k, q);
        if (a === null || b === null) return (a === null) - (b === null);
        return (a < b ? -1 : a > b ? 1 : 0) * arah || p - q;
      });
    }
    const tampil = cocok.slice(0, n);

    $('isi-pesanan').innerHTML = tampil.length
      ? tampil.map((i) => `<tr>${KOLOM_PESANAN.map((c) => {
          const v = c.k === 'id' ? P.id.substr(i * 13, 13) : P.kamus[c.k] ? label(c.k, i) : P[c.k][i];
          const isi = v === null ? '<span class="kosong">–</span>' : c.angka ? c.angka.format(v) : v;
          return `<td class="${c.angka ? 'num mono-sm' : c.k === 'id' || c.k === 'tanggal' ? 'mono-sm' : 'body-sm'}">${isi}</td>`;
        }).join('')}</tr>`).join('')
      : `<tr><td colspan="${KOLOM_PESANAN.length}" class="empty-row">Tidak ada pesanan yang cocok dengan filter ini. Ubah kata kunci atau pilihan, atau tekan Reset filter.</td></tr>`;

    let ringkas = `Menampilkan ${fmt.format(tampil.length)} dari ${fmt.format(cocok.length)} pesanan yang cocok (total ${fmt.format(total)}).`;
    if (urut) ringkas += ` Diurutkan menurut ${KOLOM_PESANAN.find((c) => c.k === urut.k).judul.toLowerCase()}, ${urut.arah === 1 ? 'terkecil' : 'terbesar'} dulu.`;
    if (fa !== '' && fk !== '' && fc === '' && !kata)
      ringkas += ` Angka ${fmt.format(cocok.length)} ini adalah kapasitas rute ${P.kamus.area[fa]} · ${P.kamus.kendaraan[fk]} yang dipakai di tabel pasangan.`;
    $('ringkas-pesanan').textContent = ringkas;
  };

  $('kepala-pesanan').addEventListener('click', (e) => {
    const tombol = e.target.closest('.sort');
    if (!tombol) return;
    const k = tombol.dataset.k;
    urut = urut && urut.k === k ? { k, arah: -urut.arah } : { k, arah: 1 };
    gambarKepala();
    gambar();
    $('kepala-pesanan').querySelector(`[data-k="${k}"]`).focus({ preventScroll: true }); // kepala digambar ulang, jadi kembalikan fokus ke tombol yang sama
  });

  const bacaN = () => {
    const el = $('f-n'), v = el.value.trim();
    const ok = /^\d+$/.test(v) && +v >= 1 && +v <= 1000;
    el.setAttribute('aria-invalid', String(!ok));
    $('f-n-galat').hidden = ok;
    $('f-n-galat').textContent = ok ? '' : 'N harus bilangan bulat dari 1 sampai 1.000. Tabel masih menampilkan N sebelumnya.';
    if (ok) n = +v;
  };
  $('cari-pesanan').addEventListener('input', gambar);
  ['f-area', 'f-kendaraan', 'f-cuaca'].forEach((id) => $(id).addEventListener('change', gambar));
  $('f-n').addEventListener('input', () => { bacaN(); gambar(); });
  $('form-pesanan').addEventListener('submit', (e) => e.preventDefault()); // semua isian sudah langsung diterapkan
  $('reset-pesanan').addEventListener('click', () => {
    $('form-pesanan').reset();
    urut = null;
    bacaN();
    gambarKepala();
    gambar();
  });

  gambarKepala();
  gambar();
}
