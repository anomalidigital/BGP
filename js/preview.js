/* Preview statis BGP (GitHub Pages).
   Interaksi halaman: menu HP, mega menu Produk, tombol katalog, laci filter,
   cari produk, pilihan tipe produk, dan formulir. Tidak memanggil server mana pun.
   Disalin ke _Pages/js/preview.js oleh bangun_pages.py. */
(function () {
  'use strict';

  // Alamat akar situs, diambil dari lokasi file ini (…/js/preview.js).
  var AKAR = ((document.currentScript && document.currentScript.src) || '').replace(/js\/preview\.js(\?.*)?$/, '');
  var layarLebar = function () { return window.innerWidth >= 768; };

  // ---- Menu HP ----
  var toggler = document.querySelector('.bgp-toggler');
  var menu = document.getElementById('bgpMenu');
  function aturMenu(buka) {
    menu.classList.toggle('show', buka);
    toggler.setAttribute('aria-expanded', buka ? 'true' : 'false');
    toggler.setAttribute('aria-label', buka ? 'Tutup menu' : 'Buka menu');
    var ikon = toggler.querySelector('i');
    if (ikon) {
      ikon.classList.toggle('fa-xmark', buka);
      ikon.classList.toggle('fa-bars', !buka);
    }
  }
  if (toggler && menu) {
    toggler.addEventListener('click', function () { aturMenu(!menu.classList.contains('show')); });
  }

  // ---- Mega menu Produk ----
  var itemMega = document.querySelector('.bgp-has-mega');
  var mega = document.getElementById('bgpMega');
  var tombolMega = document.querySelector('.bgp-mega-toggle');
  var jedaMega = null;
  var jedaTab = null;

  function pilihTab(id) {
    clearTimeout(jedaTab);
    document.querySelectorAll('.bgp-mega__tab').forEach(function (t) {
      var aktif = t.id === 'bgpTab-' + id;
      t.classList.toggle('is-active', aktif);
      t.setAttribute('aria-selected', aktif ? 'true' : 'false');
    });
    document.querySelectorAll('[data-mega-tab]').forEach(function (p) {
      p.hidden = p.getAttribute('data-mega-tab') !== id;
    });
    var panel = document.getElementById('bgpMegaPanel');
    if (panel) panel.setAttribute('aria-labelledby', 'bgpTab-' + id);
  }

  function aturMega(buka) {
    if (buka && !layarLebar()) pilihTab('kategori');
    mega.classList.toggle('is-open', buka);
    if (tombolMega) tombolMega.setAttribute('aria-expanded', buka ? 'true' : 'false');
  }

  if (itemMega && mega) {
    itemMega.addEventListener('mouseenter', function () {
      if (!layarLebar()) return;
      clearTimeout(jedaMega);
      jedaMega = setTimeout(function () { aturMega(true); }, 90);
    });
    itemMega.addEventListener('mouseleave', function () {
      if (!layarLebar()) return;
      clearTimeout(jedaMega);
      clearTimeout(jedaTab);
      jedaMega = setTimeout(function () { aturMega(false); }, 180);
    });
    itemMega.addEventListener('focusout', function () {
      setTimeout(function () {
        if (!itemMega.contains(document.activeElement)) aturMega(false);
      });
    });
    itemMega.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      aturMega(false);
      if (tombolMega) tombolMega.focus();
    });
    if (tombolMega) {
      tombolMega.addEventListener('click', function () { aturMega(!mega.classList.contains('is-open')); });
    }
    document.querySelectorAll('.bgp-mega__tab').forEach(function (t) {
      var id = t.id.replace('bgpTab-', '');
      // Jeda kecil saat kursor melintas, supaya gerakan diagonal ke kanan tidak mengganti tab.
      t.addEventListener('mouseenter', function () {
        clearTimeout(jedaTab);
        jedaTab = setTimeout(function () { pilihTab(id); }, 110);
      });
      t.addEventListener('click', function () { pilihTab(id); });
    });
  }

  // ---- Katalog ----
  var laciFilter = document.querySelector('.bgp-katalog__side');
  var latar = null;

  function aturLaci(buka) {
    if (!laciFilter) return;
    laciFilter.classList.toggle('show', buka);
    document.body.classList.toggle('bgp-kunci-gulir', buka);
    if (buka && !latar) {
      latar = document.createElement('div');
      latar.className = 'offcanvas-backdrop fade show d-lg-none';
      latar.addEventListener('click', function () { aturLaci(false); });
      laciFilter.parentNode.insertBefore(latar, laciFilter.nextSibling);
      laciFilter.focus();
    }
    if (!buka && latar) {
      latar.remove();
      latar = null;
    }
  }
  if (laciFilter) {
    laciFilter.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') aturLaci(false);
    });
  }

  function namaCabang(tombol) {
    var item = tombol.parentNode.querySelector('.bgp-tree__item');
    return item ? item.textContent.trim() : '';
  }

  // Tombol panah subkategori: membuka satu cabang dan menutup yang lain.
  function bukaTutupCabang(tombol) {
    var li = tombol.closest('li');
    var cabang = li && li.querySelector('.bgp-tree__children');
    if (!cabang) return;
    var buka = cabang.hidden;
    document.querySelectorAll('.bgp-tree__children').forEach(function (u) { u.hidden = true; });
    document.querySelectorAll('.bgp-tree__toggle').forEach(function (t) {
      t.setAttribute('aria-expanded', 'false');
      t.setAttribute('aria-label', 'Buka subkategori ' + namaCabang(t));
    });
    if (buka) {
      cabang.hidden = false;
      tombol.setAttribute('aria-expanded', 'true');
      tombol.setAttribute('aria-label', 'Tutup subkategori ' + namaCabang(tombol));
    }
  }

  // ---- Cari produk ----
  // Daftar produk ada di js/produk.js (file statis), dimuat saat pertama kali mencari.
  // Seperti katalog asli: cocokkan nama produk, tetap di kategori yang sedang dibuka.
  var UKURAN = 12;
  var inputCari = document.getElementById('bgpCariProduk');
  var katalogEl = document.getElementById('katalog');
  var kategoriAktif = katalogEl ? katalogEl.getAttribute('data-kategori') || '' : '';
  var hasilAsli = null;
  var jedaCari = null;
  var cariKini = '';
  var halamanCari = 0;
  var jumlahHalamanCari = 1;

  function buat(tag, kelas, teks) {
    var x = document.createElement(tag);
    if (kelas) x.className = kelas;
    if (teks != null) x.textContent = teks;
    return x;
  }

  function ikon(kelas) {
    var i = buat('i', 'fa-solid ' + kelas);
    i.setAttribute('aria-hidden', 'true');
    return i;
  }

  function tombol(kelas, teks, atribut) {
    var b = buat('button', kelas, teks);
    b.type = 'button';
    Object.keys(atribut).forEach(function (k) { b.setAttribute(k, atribut[k]); });
    return b;
  }

  var antreDaftar = null;
  function muatDaftar(lanjut) {
    if (window.BGP_PRODUK) return lanjut();
    var sedangDimuat = !!antreDaftar;
    antreDaftar = lanjut;
    if (sedangDimuat) return;
    var s = document.createElement('script');
    s.src = AKAR + 'js/produk.js';
    s.onload = function () {
      var f = antreDaftar;
      antreDaftar = null;
      f();
    };
    document.body.appendChild(s);
  }

  function gulirKeKatalog() {
    if (!katalogEl) return;
    var atas = katalogEl.getBoundingClientRect().top + window.scrollY - 90;
    if (window.scrollY > atas) window.scrollTo({ top: atas, behavior: 'smooth' });
  }

  // Nomor halaman ringkas: 1 … 4 5 6 … 10 (0 = tanda "…").
  function daftarHalaman(total, kini) {
    var hasil = [];
    var i;
    if (total <= 7) {
      for (i = 1; i <= total; i++) hasil.push(i);
      return hasil;
    }
    hasil.push(1);
    var awal = Math.max(2, kini - 1);
    var akhir = Math.min(total - 1, kini + 1);
    if (awal > 2) hasil.push(0);
    for (i = awal; i <= akhir; i++) hasil.push(i);
    if (akhir < total - 1) hasil.push(0);
    hasil.push(total);
    return hasil;
  }

  function navHalaman() {
    var nav = buat('nav', 'bgp-pages');
    nav.setAttribute('aria-label', 'Halaman katalog');
    var ul = buat('ul', 'pagination');
    var li = function (kelas, isi) {
      var x = buat('li', 'page-item' + kelas);
      x.appendChild(isi);
      ul.appendChild(x);
    };
    var panah = tombol('page-link', null, { 'aria-label': 'Halaman sebelumnya', 'data-cari-hal': halamanCari - 1 });
    panah.appendChild(ikon('fa-chevron-left'));
    li(halamanCari === 0 ? ' disabled' : '', panah);
    daftarHalaman(jumlahHalamanCari, halamanCari + 1).forEach(function (n) {
      if (!n) return li(' disabled', buat('span', 'page-link', '…'));
      var b = tombol('page-link', String(n), { 'data-cari-hal': n - 1 });
      if (n === halamanCari + 1) b.setAttribute('aria-current', 'page');
      li(n === halamanCari + 1 ? ' active' : '', b);
    });
    panah = tombol('page-link', null, { 'aria-label': 'Halaman berikutnya', 'data-cari-hal': halamanCari + 1 });
    panah.appendChild(ikon('fa-chevron-right'));
    li(halamanCari >= jumlahHalamanCari - 1 ? ' disabled' : '', panah);
    nav.appendChild(ul);
    return nav;
  }

  function tampilkanCari() {
    var toolbar = document.querySelector('.bgp-toolbar');
    if (!toolbar || !cariKini) return;
    var wadah = toolbar.parentNode;
    var q = cariKini.toLowerCase();
    var merek = (window.BGP_MEREK || []).filter(function (m) { return m.toLowerCase() === q; })[0] || '';
    // Kode tipe juga dicocokkan, termasuk tanpa spasi/titik/strip ("twi4 03" = "TWI4.03").
    var rapat = function (s) { return s.replace(/[^a-z0-9]/g, ''); };
    var qRapat = rapat(q);
    var cocokTipe = function (p) {
      return !!p.t && (p.t.indexOf(q) >= 0 || (qRapat.length >= 3 && rapat(p.t).indexOf(qRapat) >= 0));
    };
    var cocok = window.BGP_PRODUK.filter(function (p) {
      return (p.n.indexOf(q) >= 0 || cocokTipe(p)) && (!kategoriAktif || p.k.indexOf(kategoriAktif) >= 0);
    });
    jumlahHalamanCari = Math.max(1, Math.ceil(cocok.length / UKURAN));
    if (halamanCari >= jumlahHalamanCari) halamanCari = 0;
    var dari = halamanCari * UKURAN;
    var tampil = cocok.slice(dari, dari + UKURAN);

    if (hasilAsli === null) hasilAsli = wadah.innerHTML;
    wadah.querySelectorAll(':scope > .bgp-active, :scope > .bgp-grid-produk, :scope > .bgp-empty, :scope > .bgp-pages')
      .forEach(function (x) { x.remove(); });

    var hitung = toolbar.querySelector('.bgp-toolbar__count');
    if (hitung) {
      hitung.textContent = cocok.length
        ? 'Menampilkan ' + (dari + 1) + '-' + (dari + tampil.length) + ' dari ' + cocok.length + ' produk'
        : '0 produk';
    }
    var tombolFilter = toolbar.querySelector('[data-aksi="filter-buka"]');
    if (tombolFilter) {
      var angka = tombolFilter.querySelector('span') || tombolFilter.appendChild(buat('span'));
      angka.textContent = ' (' + (kategoriAktif ? 2 : 1) + ')';
    }

    var isi = document.createDocumentFragment();
    var aktif = buat('div', 'bgp-active');
    var chip = tombol('bgp-chip bgp-chip--hapus', (merek ? 'Merek ' + merek : '“' + cariKini + '”') + ' ',
      { 'data-aksi': 'hapus-cari', 'aria-label': 'Hapus pencarian ' + cariKini });
    chip.appendChild(ikon('fa-xmark'));
    aktif.appendChild(chip);
    if (kategoriAktif) aktif.appendChild(tombol('bgp-active__reset', 'Hapus semua filter', { 'data-href': AKAR + 'product/#katalog' }));
    isi.appendChild(aktif);

    if (tampil.length) {
      var grid = buat('div', 'bgp-grid-produk');
      grid.innerHTML = tampil.map(function (p) { return p.h; }).join('');
      grid.querySelectorAll('[href], [src]').forEach(function (x) {
        var a = x.hasAttribute('href') ? 'href' : 'src';
        x.setAttribute(a, new URL(x.getAttribute(a), AKAR).href);
      });
      isi.appendChild(grid);
      if (jumlahHalamanCari > 1) isi.appendChild(navHalaman());
    } else {
      var kosong = buat('div', 'bgp-empty');
      kosong.appendChild(buat('div', 'bgp-empty__symbol')).appendChild(ikon('fa-magnifying-glass'));
      kosong.appendChild(buat('h3', '', 'Tidak ada produk untuk “' + cariKini + '”'));
      kosong.appendChild(buat('p', '', merek
        ? 'Produk ' + merek + ' belum masuk katalog online. Tim BGP bisa memberikan informasi produk dan penawarannya.'
        : 'Coba kata lain, pilih kategori yang lebih umum, atau tanyakan langsung ke tim BGP.'));
      var aksi = kosong.appendChild(buat('div', 'd-flex flex-wrap justify-content-center gap-2'));
      aksi.appendChild(tombol('btn bgp-btn bgp-btn--line', 'Lihat semua produk', { 'data-href': AKAR + 'product/#katalog' }));
      var tanya = aksi.appendChild(buat('a', 'btn bgp-btn bgp-btn--primary', 'Tanya tim BGP'));
      tanya.href = AKAR + 'contact/?' + (merek ? 'brand=' + encodeURIComponent(merek) : 'category=' + encodeURIComponent(cariKini));
      isi.appendChild(kosong);
    }
    wadah.insertBefore(isi, toolbar.nextSibling);
  }

  function terapkanCari() {
    history.replaceState(history.state, '',
      location.pathname + (cariKini ? '?cari=' + encodeURIComponent(cariKini) : '') + location.hash);
    if (cariKini) return muatDaftar(tampilkanCari);
    // Kotak cari dikosongkan: kembali ke isi halaman semula.
    if (katalogEl && katalogEl.hasAttribute('data-merek')) {
      location.href = katalogEl.getAttribute('data-dasar') + '#katalog';
      return;
    }
    var toolbar = document.querySelector('.bgp-toolbar');
    if (toolbar && hasilAsli !== null) {
      toolbar.parentNode.innerHTML = hasilAsli;
      hasilAsli = null;
    }
  }

  if (inputCari && katalogEl) {
    inputCari.addEventListener('input', function () {
      clearTimeout(jedaCari);
      jedaCari = setTimeout(function () {
        cariKini = inputCari.value.trim();
        halamanCari = 0;
        terapkanCari();
      }, 400);
    });
    var cariAwal = new URLSearchParams(location.search).get('cari');
    if (cariAwal && cariAwal.trim()) {
      inputCari.value = cariAwal;
      cariKini = cariAwal.trim();
      muatDaftar(tampilkanCari);
    }
  }

  // Pilihan tipe di halaman detail: isi tiap tipe sudah disiapkan di <template>.
  function pilihVarian(nomor) {
    var isi = document.querySelector('template[data-varian-isi="' + nomor + '"]');
    var wadah = document.querySelector('.bgp-detail > .container');
    if (isi && wadah) wadah.innerHTML = isi.innerHTML;
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-href], [data-aksi], [data-varian], [data-cari-hal]');
    if (!el) return;
    if (el.hasAttribute('data-href')) {
      location.href = el.getAttribute('data-href');
      return;
    }
    if (el.hasAttribute('data-varian')) {
      pilihVarian(el.getAttribute('data-varian'));
      return;
    }
    if (el.hasAttribute('data-cari-hal')) {
      var n = Number(el.getAttribute('data-cari-hal'));
      if (n < 0 || n >= jumlahHalamanCari || n === halamanCari) return;
      halamanCari = n;
      tampilkanCari();
      gulirKeKatalog();
      return;
    }
    var aksi = el.getAttribute('data-aksi');
    if (aksi === 'cabang') bukaTutupCabang(el);
    else if (aksi === 'filter-buka') aturLaci(true);
    else if (aksi === 'filter-tutup') aturLaci(false);
    else if (aksi === 'hapus-cari' && inputCari) {
      clearTimeout(jedaCari);
      inputCari.value = '';
      cariKini = '';
      halamanCari = 0;
      terapkanCari();
    }
  });

  // Setelah pindah halaman katalog, langsung ke daftar produk (di bawah header yang menempel).
  var katalog = location.hash === '#katalog' && document.getElementById('katalog');
  if (katalog) {
    katalog.style.scrollMarginTop = '90px';
    window.addEventListener('load', function () { katalog.scrollIntoView(); });
  }

  // ---- Formulir "Hubungi Kami": membuka aplikasi email, tidak mengirim ke server ----
  var form = document.querySelector('.bgp-form');
  if (form) {
    var ambil = function (nama) {
      var f = form.querySelector('[name="' + nama + '"]');
      return f ? f.value : '';
    };
    var isiAwal = function (kebutuhan, pesan) {
      var k = form.querySelector('[name="kebutuhan"]');
      var p = form.querySelector('[name="pesan"]');
      if (k) k.value = kebutuhan;
      if (p) p.value = pesan;
    };
    // Isi otomatis dari tautan, mis. contact/?produk=... atau ?brand=Wilo
    var qp = new URLSearchParams(location.search);
    var v = qp.get('category');
    if (v) {
      isiAwal(/kerja/i.test(v) ? 'Kerja sama / menjadi dealer'
        : /proyek|konsultasi/i.test(v) ? 'Konsultasi proyek'
        : 'Permintaan penawaran produk', 'Saya ingin informasi mengenai: ' + v + '.');
    }
    v = qp.get('brand');
    if (v) isiAwal('Informasi merek dan produk', 'Saya ingin menanyakan produk merek ' + v + '.');
    v = qp.get('produk');
    if (v) isiAwal('Permintaan penawaran produk', 'Saya ingin meminta penawaran untuk produk ' + v + '.');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      form.classList.add('was-validated');
      if (!form.checkValidity()) {
        var salah = form.querySelector(':invalid');
        if (salah) salah.focus();
        return;
      }
      var isi = [
        'NAMA: ' + ambil('nama'),
        'PERUSAHAAN: ' + ambil('perusahaan'),
        'EMAIL: ' + ambil('email'),
        'WHATSAPP: ' + ambil('whatsapp'),
        'KEBUTUHAN: ' + ambil('kebutuhan'),
        'PESAN: ' + ambil('pesan'),
      ].join('\n');
      var subjek = 'Permintaan informasi BGP - ' + ambil('kebutuhan');
      location.href = 'mailto:?subject=' + encodeURIComponent(subjek) + '&body=' + encodeURIComponent(isi);
    });
  }
})();
