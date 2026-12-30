// Aplikasi SPA WMS MESIN: instant client-side routing, SWR cache, RBAC harga, scanner, dan cetak label.
window.WMS_APP = (function () {
  const I18N = window.WMS_I18N;
  const API = window.WMS_API;

  const SEED_LOKATOR = [
    { lokator_id: 'LOK-01', kode_lokator: 'BGL', nama_lokator: 'Bengkel Las', nama_lokator_zh: '焊接车间', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-02', kode_lokator: 'CNC', nama_lokator: 'CNC Area', nama_lokator_zh: 'CNC加工区', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-03', kode_lokator: 'CRS', nama_lokator: 'Crusher', nama_lokator_zh: '破碎区', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-04', kode_lokator: 'CUT', nama_lokator: 'Cutting', nama_lokator_zh: '裁切区', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-05', kode_lokator: 'GDP', nama_lokator: 'Gudang Part', nama_lokator_zh: '配件仓库', kategori: 'Gudang', aktif: 'TRUE' },
    { lokator_id: 'LOK-06', kode_lokator: 'LAB', nama_lokator: 'Lab', nama_lokator_zh: '实验室', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-07', kode_lokator: 'LDG', nama_lokator: 'Loading', nama_lokator_zh: '装卸区', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-08', kode_lokator: 'MIX', nama_lokator: 'Mixing', nama_lokator_zh: '混炼区', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-09', kode_lokator: 'MLD', nama_lokator: 'Molding', nama_lokator_zh: '成型区', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-10', kode_lokator: 'SMX', nama_lokator: 'Set Mixing', nama_lokator_zh: '配料混炼', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-11', kode_lokator: 'SWA', nama_lokator: 'Sewing Atas', nama_lokator_zh: '楼上缝纫', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-12', kode_lokator: 'PR1', nama_lokator: 'Perakitan 1', nama_lokator_zh: '装配一线', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-13', kode_lokator: 'PR2', nama_lokator: 'Perakitan 2', nama_lokator_zh: '装配二线', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-14', kode_lokator: 'PR3', nama_lokator: 'Perakitan 3', nama_lokator_zh: '装配三线', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-15', kode_lokator: 'PR5', nama_lokator: 'Perakitan 5', nama_lokator_zh: '装配五线', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-16', kode_lokator: 'PR6', nama_lokator: 'Perakitan 6', nama_lokator_zh: '装配六线', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-17', kode_lokator: 'MX3', nama_lokator: 'Mixing 3', nama_lokator_zh: '混炼三区', kategori: 'Produksi', aktif: 'TRUE' },
    { lokator_id: 'LOK-RSK', kode_lokator: 'RSK', nama_lokator: 'Rusak', nama_lokator_zh: '损坏区', kategori: 'Rusak', aktif: 'TRUE' },
    { lokator_id: 'LOK-SLO', kode_lokator: 'SLO', nama_lokator: 'Solo', nama_lokator_zh: '梭罗分厂', kategori: 'Eksternal', aktif: 'TRUE' }
  ];

  // State aplikasi terpusat agar perpindahan menu berlangsung tanpa menunggu jaringan.
  const state = {
    preview: false,
    route: 'dashboard',
    user: null,
    lokator: [],
    supplier: [],
    dokumenBc: [],
    mesin: [],
    produksiPl: [],
    produksiItem: [],
    produksiLokator: [],
    produksiTrx: [],
    transaksi: [],
    sto: [],
    users: [],
    auditLog: [],
    docTemplates: [],
    filters: {
      dashTab: 'mesin',
      invMainTab: 'mesin',
      invQ: '',
      invPrefix: '',
      invLok: '',
      invStatus: '',
      invBc: '',
      prodTab: 'invoice',
      prodTrxMode: 'keluar',
      prodQ: '',
      prodSumber: '',
      prodJenis: '',
      prodLok: '',
      prodCurr: '',
      trxTab: 'Pengeluaran',
      mutasiJenis: 'Pindah Lokasi',
      masterTab: 'bc',
      reportTab: 'Pemasukan',
      adminTab: 'users',
      scanMode: 'Cek Stok',
      barcodeCat: '',
      barcodeTab: 'sn',
      barcodeSnQ: '',
      barcodeGenSn: '',
      barcodeGenLabel: ''
    },
    importBuffer: { target: 'MASTER_MESIN', rows: [], errors: 0 },
    scanStream: null
  };

  function canSeePrices() {
    return state.user && (state.user.role === 'Owner' || state.user.role === 'Manajer');
  }

  function lokById(id) {
    return state.lokator.find(l => l.lokator_id === id || l.kode_lokator === id) || null;
  }

  function lokLabel(id) {
    const l = lokById(id);
    return l ? I18N.lokatorName(l) : (id || '-');
  }

  function bcById(id) {
    if (!id) return null;
    const raw = String(id).trim();
    return state.dokumenBc.find(b => b.id_dokumen_bc === raw || b.no_aju === raw) || null;
  }

  function supplierTextLabel(val) {
    const raw = String(val || '').trim();
    if (!raw) return '-';
    const found = state.supplier.find(s => s.id_supplier === raw || s.nama_supplier === raw);
    return found ? found.nama_supplier : raw;
  }

  function bcTextLabel(val) {
    const raw = String(val || '').trim();
    if (!raw) return '-';
    const bc = bcById(raw);
    return bc ? `${bc.jenis_bc} · ${bc.no_aju}` : raw;
  }

  function bcKindFromValue(val) {
    const bc = bcById(val);
    if (bc) return bc.jenis_bc;
    const norm = String(val || '').toUpperCase().replace(/\s+/g, '');
    if (norm.includes('BC2.3') || norm.includes('BC23')) return 'BC 2.3';
    if (norm.includes('BC4.0') || norm.includes('BC40')) return 'BC 4.0';
    return '';
  }

  function machineBcType(m) {
    const mu = String(m.mata_uang || '').toUpperCase().replace(/\s+/g, '');
    if (mu.includes('BC4.0') || mu.includes('BC40')) return 'BC 4.0';
    if (mu.includes('BC2.3') || mu.includes('BC23')) return 'BC 2.3';
    const byDoc = bcKindFromValue(m.id_dokumen_bc);
    if (byDoc) return byDoc;
    if (Number(m.harga_usd) > 0) return 'BC 2.3';
    if (Number(m.harga_idr) > 0) return 'BC 4.0';
    return '';
  }

  function toast(msg, type = 'info') {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => { el.remove(); }, 3400);
  }

  let _lastFocus = null;
  function openModal(title, bodyHtml, opts) {
    const root = document.getElementById('modal-root');
    const card = document.getElementById('modal-card');
    if (root.hidden) {
      _lastFocus = document.activeElement;
    }
    if (card) card.classList.toggle('modal-card-xl', !!(opts && opts.wide));
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    root.hidden = false;
    const closeBtn = document.getElementById('modal-close');
    if (closeBtn && closeBtn.focus) closeBtn.focus({ preventScroll: true });
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    const card = document.getElementById('modal-card');
    root.hidden = true;
    if (card) card.classList.remove('modal-card-xl');
    document.getElementById('modal-body').innerHTML = '';
    const prev = _lastFocus;
    _lastFocus = null;
    if (prev && prev.isConnected && prev.focus) {
      try { prev.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function loadPreviewData(role) {
    state.preview = true;
    state.user = { username: 'preview', nama: 'Pengguna Contoh', role: role || 'Owner', bahasa: I18N.lang };
    state.lokator = SEED_LOKATOR.map(x => ({ ...x }));
    state.supplier = [
      { id_supplier: 'SUP-01', nama_supplier: 'Contoh Supplier Import A', asal_supplier: 'Import', negara: 'Japan', kontak: '00-0000', alamat: 'Alamat contoh', aktif: 'TRUE' },
      { id_supplier: 'SUP-02', nama_supplier: 'Contoh Supplier Lokal B', asal_supplier: 'Lokal', negara: 'Indonesia', kontak: '00-0000', alamat: 'Alamat contoh', aktif: 'TRUE' }
    ];
    state.dokumenBc = [
      { id_dokumen_bc: 'BC-01', jenis_bc: 'BC 2.3', no_aju: '000023-DEMO-001', tgl_aju: '2026-11-10', no_pendaftaran: '010001', tgl_bc: '2026-11-12', ata: '2026-11-15', id_supplier: 'SUP-01', mata_uang: 'USD', harga_total_usd: 42000, harga_total_idr: 0, catatan: 'Data contoh pratinjau' },
      { id_dokumen_bc: 'BC-02', jenis_bc: 'BC 4.0', no_aju: '000040-DEMO-002', tgl_aju: '2026-11-20', no_pendaftaran: '020002', tgl_bc: '2026-11-21', ata: '2026-11-22', id_supplier: 'SUP-02', mata_uang: 'IDR', harga_total_usd: 0, harga_total_idr: 185000000, catatan: 'Data contoh pratinjau' }
    ];
    state.mesin = [
      { id_mesin: 'MSN-DEMO-1', kode_barang: 'MSN-CNC-01', nama_barang: 'CNC Milling Machine', nama_indonesia: 'Mesin CNC Milling', satuan: 'Unit', sn_internal: 'INT-DEMO-001', sn_original: 'ORG-DEMO-001', tipe: 'VF-2', merek: 'Contoh A', lokator_id: 'LOK-02', qty: 2, status_kondisi: 'Aktif', id_dokumen_bc: 'BC-01', mata_uang: 'USD', harga_usd: 21000, harga_idr: 0, foto_url: '', qr_value: 'WMS:MSN-CNC-01:INT-DEMO-001' },
      { id_mesin: 'MSN-DEMO-2', kode_barang: 'MSN-LAS-02', nama_barang: 'Welding Unit', nama_indonesia: 'Mesin Las MIG', satuan: 'Unit', sn_internal: 'INT-DEMO-002', sn_original: 'ORG-DEMO-002', tipe: 'MIG-350', merek: 'Contoh B', lokator_id: 'LOK-RSK', qty: 1, status_kondisi: 'Rusak', id_dokumen_bc: 'BC-02', mata_uang: 'IDR', harga_usd: 0, harga_idr: 45000000, foto_url: '', qr_value: 'WMS:MSN-LAS-02:INT-DEMO-002' },
      { id_mesin: 'MSN-DEMO-3', kode_barang: 'MSN-SWA-03', nama_barang: 'Sewing Machine', nama_indonesia: 'Mesin Jahit Industri', satuan: 'Unit', sn_internal: 'INT-DEMO-003', sn_original: 'ORG-DEMO-003', tipe: 'DDL-900', merek: 'Contoh C', lokator_id: 'LOK-SLO', qty: 3, status_kondisi: 'Di Solo', id_dokumen_bc: 'BC-02', mata_uang: 'IDR', harga_usd: 0, harga_idr: 15000000, foto_url: '', qr_value: 'WMS:MSN-SWA-03:INT-DEMO-003' },
      { id_mesin: 'MSN-DEMO-4', kode_barang: 'MSN-PR1-04', nama_barang: 'Assembly Press', nama_indonesia: 'Mesin Press Perakitan', satuan: 'Unit', sn_internal: 'INT-DEMO-004', sn_original: 'ORG-DEMO-004', tipe: 'AP-50', merek: 'Contoh D', lokator_id: 'LOK-12', qty: 4, status_kondisi: 'Aktif', id_dokumen_bc: 'BC-02', mata_uang: 'IDR', harga_usd: 0, harga_idr: 23750000, foto_url: '', qr_value: 'WMS:MSN-PR1-04:INT-DEMO-004' }
    ];
    state.transaksi = [
      { id_transaksi: 'TRX-DEMO-01', tanggal: '2026-12-20', jenis_transaksi: 'Pemasukan', id_mesin: 'MSN-DEMO-1', kode_barang: 'MSN-CNC-01', sn_internal: 'INT-DEMO-001', qty: 2, lokator_asal: 'LOK-05', lokator_tujuan: 'LOK-02', id_dokumen_bc: 'BC-01', keterangan: 'Contoh pemasukan', dibuat_oleh: 'preview' },
      { id_transaksi: 'TRX-DEMO-02', tanggal: '2026-12-21', jenis_transaksi: 'Ke Solo', id_mesin: 'MSN-DEMO-3', kode_barang: 'MSN-SWA-03', sn_internal: 'INT-DEMO-003', qty: 3, lokator_asal: 'LOK-11', lokator_tujuan: 'LOK-SLO', id_dokumen_bc: 'BC-02', keterangan: 'Contoh mutasi Solo', dibuat_oleh: 'preview' },
      { id_transaksi: 'TRX-DEMO-03', tanggal: '2026-12-22', jenis_transaksi: 'Pindah ke Rusak', id_mesin: 'MSN-DEMO-2', kode_barang: 'MSN-LAS-02', sn_internal: 'INT-DEMO-002', qty: 1, lokator_asal: 'LOK-01', lokator_tujuan: 'LOK-RSK', id_dokumen_bc: 'BC-02', keterangan: 'Contoh kerusakan', dibuat_oleh: 'preview' }
    ];
    state.sto = [
      { id_sto: 'STO-DEMO-01', periode_sto: '2026-12', tanggal_sto: '2026-12-22', lokator_id: 'LOK-12', id_mesin: 'MSN-DEMO-4', kode_barang: 'MSN-PR1-04', sn_internal: 'INT-DEMO-004', stok_sistem: 4, stok_fisik: 3, selisih: -1, kondisi_fisik: 'Rusak', foto_sto_url: '', catatan: 'Contoh selisih STO', petugas: 'preview', status_approval: 'Draft' }
    ];
    state.users = [
      { user_id: 'USR-DEMO-1', username: 'preview', nama_lengkap: 'Pengguna Contoh', role: 'Owner', bahasa_default: 'id', aktif: 'TRUE' }
    ];
    state.auditLog = [
      { id_log: 'LOG-DEMO-1', timestamp: '2026-12-22T08:00:00Z', user_id: 'preview', role: 'Owner', aksi: 'MODE_PRATINJAU', modul: 'UI', referensi_id: '-', ringkasan: 'Pratinjau antarmuka aktif' }
    ];
    state.docTemplates = [
      { id: 'TPL-RPT-MASUK', kode: 'LAP_MASUK', nama: 'Laporan Pemasukan Mesin (BC 2.3/4.0)', engine: 'builtin_pdf', bidang: [] },
      { id: 'TPL-RPT-STO', kode: 'LAP_STO', nama: 'Berita Acara Stock Opname (STO)', engine: 'builtin_pdf', bidang: [] }
    ];
    showShell();
  }

  function showShell() {
    document.getElementById('login-view').hidden = true;
    document.getElementById('app-shell').hidden = false;
    document.getElementById('preview-ribbon').hidden = !state.preview;
    const roleSelect = document.getElementById('preview-role-select');
    if (roleSelect && state.user) roleSelect.value = state.user.role;
    applyUserChrome();
    const initialRoute = (window.location.hash || '#dashboard').slice(1);
    navigate(initialRoute || 'dashboard');
  }

  function applyUserChrome() {
    const role = (state.user && state.user.role) || 'Admin';
    const name = (state.user && state.user.nama) || 'User';
    document.getElementById('user-name').textContent = name;
    document.getElementById('user-role-sub').textContent = role;
    document.getElementById('user-avatar').textContent = name.charAt(0).toUpperCase();
    document.getElementById('sidebar-role-pill').textContent = role;

    const showAdmin = role === 'Owner' || role === 'Manajer';
    document.getElementById('nav-admin-label').hidden = !showAdmin;
    document.getElementById('nav-admin-link').hidden = !showAdmin;

    const draftCount = state.sto.filter(s => s.status_approval === 'Draft').length;
    const badge = document.getElementById('nav-sto-badge');
    badge.textContent = String(draftCount);
    badge.hidden = draftCount === 0;
  }

  let _bootPromise = null;

  function persistSwrState() {
    if (state.preview || !state.user) return;
    API.writeSwr('boot', {
      user: state.user,
      lokator: state.lokator,
      supplier: state.supplier,
      dokumenBc: state.dokumenBc,
      mesin: state.mesin,
      produksiPl: state.produksiPl,
      produksiItem: state.produksiItem,
      produksiLokator: state.produksiLokator,
      produksiTrx: state.produksiTrx,
      transaksi: state.transaksi,
      sto: state.sto,
      docTemplates: state.docTemplates
    });
  }

  function renderCurrentRoutePreserveScroll() {
    const main = document.getElementById('main-content');
    const prevY = window.scrollY || window.pageYOffset || 0;
    const prevH = main ? main.offsetHeight : 0;
    if (main && prevH > 0) main.style.minHeight = prevH + 'px';
    renderCurrentRoute();
    window.scrollTo({ top: prevY, behavior: 'auto' });
    requestAnimationFrame(() => {
      window.scrollTo({ top: prevY, behavior: 'auto' });
      if (main) main.style.minHeight = '';
    });
  }

  async function bootFromServer(opts) {
    const o = opts || {};
    const silent = !!o.silent;
    const skipRender = !!o.skipRender;
    const shell = document.getElementById('app-shell');
    const isInitialHidden = shell ? shell.hidden : true;

    if (!silent && isInitialHidden) {
      const swr = API.readSwr('boot');
      if (swr && swr.v && swr.v.mesin) {
        applyBootPayload(swr.v);
        showShell();
      }
    }

    if (_bootPromise) return _bootPromise;
    _bootPromise = (async () => {
      try {
        const res = await API.call('boot');
        if (!res.success) {
          if (res.code === 'AUTH_REQUIRED') {
            API.setToken('');
            document.getElementById('app-shell').hidden = true;
            document.getElementById('login-view').hidden = false;
          }
          if (!silent) toast(res.message || 'Gagal memuat data server.', 'error');
          return;
        }
        API.writeSwr('boot', res.data);
        applyBootPayload(res.data);
        if (document.getElementById('app-shell').hidden) {
          showShell();
        } else if (skipRender || (silent && !document.getElementById('modal-root').hidden)) {
          applyUserChrome();
        } else {
          renderCurrentRoutePreserveScroll();
        }
      } finally {
        _bootPromise = null;
      }
    })();
    return _bootPromise;
  }

  function applyBootPayload(d) {
    state.preview = false;
    state.user = d.user;
    state.lokator = d.lokator || SEED_LOKATOR;
    state.supplier = d.supplier || [];
    state.dokumenBc = d.dokumenBc || [];
    state.mesin = d.mesin || [];
    state.produksiPl = d.produksiPl || [];
    state.produksiItem = d.produksiItem || [];
    state.produksiLokator = d.produksiLokator || [];
    state.produksiTrx = d.produksiTrx || [];
    state.transaksi = d.transaksi || [];
    state.sto = d.sto || [];
    state.docTemplates = d.docTemplates || [];
    if (d.struk) window.StrukPrinter.pasang(d.struk);
  }

  function stopCamera() {
    if (state.scanStream) {
      state.scanStream.getTracks().forEach(t => t.stop());
      state.scanStream = null;
    }
  }

  function navigate(route) {
    const valid = ['dashboard', 'scan', 'inventori', 'produksi', 'transaksi', 'sto', 'master', 'barcode', 'transfer', 'laporan', 'admin'];
    let target = valid.includes(route) ? route : 'dashboard';
    if (target === 'produksi') {
      state.filters.invMainTab = 'produksi';
      target = 'inventori';
    }
    if (target === 'admin' && state.user && state.user.role === 'Admin') {
      toast('Halaman Pengguna & Audit khusus Manajer dan Owner.', 'warning');
      return;
    }
    if (state.route === 'scan' && target !== 'scan') stopCamera();
    state.route = target;
    window.location.hash = '#' + target;

    document.querySelectorAll('[data-route]').forEach(el => {
      el.classList.toggle('active', el.dataset.route === target);
    });
    toggleSidebar(false);
    renderCurrentRoute();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function toggleSidebar(open) {
    const sb = document.getElementById('app-sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    const btn = document.getElementById('btn-open-sidebar');
    sb.classList.toggle('open', open);
    bd.hidden = !open;
    if (btn) btn.setAttribute('aria-expanded', String(open));
  }

  function renderCurrentRoute() {
    applyUserChrome();
    const main = document.getElementById('main-content');
    const views = {
      dashboard: renderDashboard,
      scan: renderScan,
      inventori: renderInventori,
      produksi: renderProduksi,
      transaksi: renderTransaksi,
      sto: renderSto,
      master: renderMaster,
      barcode: renderBarcode,
      transfer: renderTransfer,
      laporan: renderLaporan,
      admin: renderAdmin
    };
    (views[state.route] || renderDashboard)(main);
    I18N.setLang(I18N.lang);
  }

  function statusPill(status) {
    const cls = status === 'Rusak'
      ? 'pill-rusak'
      : status === 'Scrap'
        ? 'pill-scrap'
        : status === 'Scrap Sebagian' || status === 'Dijual ke Supplier' || status === 'Dijual'
          ? 'pill-dijual'
          : status === 'Di Solo' || status === 'Dipinjamkan' || status === 'Perbaikan' || status === 'Dipakai Produksi' || status === 'Dipakai Sebagian'
            ? 'pill-solo'
            : status === 'Tidak Dipakai' || status === 'Habis Dipakai'
              ? 'pill-nonaktif'
              : 'pill-aktif';
    return `<span class="pill ${cls}">${escapeHtml(I18N.statusLabel(status))}</span>`;
  }

  function bcPill(jenis) {
    if (!jenis) return '-';
    return `<span class="pill ${jenis === 'BC 2.3' ? 'pill-bc23' : 'pill-bc40'}">${escapeHtml(jenis)}</span>`;
  }

  function parsePriceInput(raw) {
    if (typeof raw === 'number') return isFinite(raw) && raw > 0 ? raw : 0;
    const s = String(raw === undefined || raw === null ? '' : raw)
      .replace(/Rp|\$/gi, '')
      .replace(/\s+/g, '')
      .trim();
    if (!s) return 0;
    let norm = s;
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    if (lastComma > -1 && lastDot > -1) {
      if (lastComma > lastDot) {
        norm = s.replace(/\./g, '').replace(',', '.');
      } else {
        norm = s.replace(/,/g, '');
      }
    } else if (lastComma > -1) {
      const commaCount = (s.match(/,/g) || []).length;
      norm = commaCount === 1 ? s.replace(',', '.') : s.replace(/,/g, '');
    } else if (lastDot > -1) {
      const dotCount = (s.match(/\./g) || []).length;
      if (dotCount > 1) norm = s.replace(/\./g, '');
    }
    const n = Number(norm);
    return isFinite(n) && n >= 0 ? n : NaN;
  }

  function formatPriceInput(val) {
    const n = Number(val);
    if (!isFinite(n) || n <= 0) return '0';
    return String(n).replace('.', ',');
  }

  function formatUsdNumber(val) {
    const n = Number(val) || 0;
    return n.toLocaleString('en-US', { maximumFractionDigits: 4 });
  }

  function formatIdrNumber(val) {
    const n = Number(val) || 0;
    return n.toLocaleString('id-ID', { maximumFractionDigits: 4 });
  }

  function formatMoney(usd, idr) {
    if (!canSeePrices()) return '';
    const u = Number(usd) || 0;
    const i = Number(idr) || 0;
    const parts = [];
    if (u > 0) parts.push('$' + formatUsdNumber(u));
    if (i > 0) parts.push('Rp ' + formatIdrNumber(i));
    return parts.length ? parts.join(' / ') : '-';
  }

  function formatMoneyHtml(usd, idr) {
    if (!canSeePrices()) return '';
    const u = Number(usd) || 0;
    const i = Number(idr) || 0;
    if (u > 0 && i > 0) {
      return `<div><strong>$${formatUsdNumber(u)}</strong></div><div style="font-size:11px;color:#475569;">Rp ${formatIdrNumber(i)}</div>`;
    }
    return `<strong>${escapeHtml(formatMoney(u, i))}</strong>`;
  }

  function renderDashboard(main) {
    const dashTab = state.filters.dashTab === 'produksi' ? 'produksi' : 'mesin';
    const dashTabsHtml = `
      <div class="tabs" role="tablist" style="margin-bottom:16px;">
        <button type="button" role="tab" class="tab-btn ${dashTab === 'mesin' ? 'active' : ''}" data-dt="mesin">${escapeHtml(I18N.t('dashTabMesin'))}</button>
        <button type="button" role="tab" class="tab-btn ${dashTab === 'produksi' ? 'active' : ''}" data-dt="produksi">${escapeHtml(I18N.t('dashTabProduksi'))}</button>
      </div>
    `;
    if (dashTab === 'produksi') {
      renderDashboardProduksi(main, dashTabsHtml);
      return;
    }

    let totalUnit = 0, totalAktif = 0, totalRusak = 0, totalSolo = 0, totalTidakDipakai = 0;
    let bc23Usd = 0, bc23Idr = 0, bc23Count = 0;
    let bc40Idr = 0, bc40Count = 0;
    const perLok = {};

    state.mesin.forEach(m => {
      const q = Number(m.qty) || 0;
      totalUnit += q;
      if (m.status_kondisi === 'Rusak') totalRusak += q;
      else if (m.status_kondisi === 'Di Solo') totalSolo += q;
      else if (m.status_kondisi === 'Tidak Dipakai') totalTidakDipakai += q;
      else totalAktif += q;
      perLok[m.lokator_id] = (perLok[m.lokator_id] || 0) + q;
      if (canSeePrices()) {
        const bcType = machineBcType(m);
        const hUsd = Number(m.harga_usd) || 0;
        const hIdr = Number(m.harga_idr) || 0;
        if (bcType === 'BC 2.3') {
          bc23Usd += hUsd * q;
          bc23Idr += hIdr * q;
          bc23Count += q;
        } else if (bcType === 'BC 4.0') {
          bc40Idr += hIdr * q;
          bc40Count += q;
        }
      }
    });

    const masukCount = state.transaksi.filter(t => t.jenis_transaksi === 'Pemasukan').reduce((a, b) => a + (Number(b.qty) || 0), 0);
    const keluarCount = state.transaksi.filter(t => t.jenis_transaksi === 'Pengeluaran').reduce((a, b) => a + (Number(b.qty) || 0), 0);
    const lokAktif = state.lokator.filter(l => String(l.aktif).toUpperCase() !== 'FALSE').length;
    const prodStorable = state.produksiPl.filter(p => p.jenis_inventori !== 'Consumables Product').length;
    const prodConsumables = state.produksiPl.filter(p => p.jenis_inventori === 'Consumables Product').length;
    const prodScrap = state.produksiItem.filter(it => it.status_item === 'Scrap').length;

    const priceSection = canSeePrices() ? `
      <section class="price-gate-box" aria-label="Valuasi aset">
        <div class="price-gate-head">
          <span>${escapeHtml(I18N.t('valuasiTitle'))}</span>
          <span class="pill pill-lock">${escapeHtml(I18N.t('ownerManagerOnly'))}</span>
        </div>
        <div class="price-grid-split">
          <div class="price-bucket">
            <div class="price-bucket-head">
              <span class="pill pill-bc23">BC 2.3 Import</span>
              <span class="kpi-foot tabular">${bc23Count} unit</span>
            </div>
            <div class="price-bucket-values price-bucket-values-2">
              <div>
                <span class="kpi-label">Total Harga USD (BC 2.3)</span>
                <div class="kpi-value" style="font-size:clamp(18px,2.4vw,24px);">$${formatUsdNumber(bc23Usd)}</div>
              </div>
              <div>
                <span class="kpi-label">Total Harga IDR (BC 2.3)</span>
                <div class="kpi-value" style="font-size:clamp(18px,2.4vw,24px);">Rp ${formatIdrNumber(bc23Idr)}</div>
              </div>
            </div>
          </div>
          <div class="price-bucket">
            <div class="price-bucket-head">
              <span class="pill pill-bc40">BC 4.0 Lokal</span>
              <span class="kpi-foot tabular">${bc40Count} unit</span>
            </div>
            <div class="price-bucket-values">
              <div>
                <span class="kpi-label">Total Harga IDR (BC 4.0)</span>
                <div class="kpi-value" style="font-size:clamp(18px,2.4vw,24px);">Rp ${formatIdrNumber(bc40Idr)}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    ` : `<div class="notice-banner notice-info">${escapeHtml(I18N.t('hargaDisembunyikan'))}</div>`;

    const recentRows = state.transaksi.slice(0, 6).map(t => `
      <tr>
        <td class="tabular">${escapeHtml(t.id_transaksi)}</td>
        <td>${escapeHtml(t.tanggal)}</td>
        <td><strong>${escapeHtml(t.jenis_transaksi)}</strong></td>
        <td class="tabular">${escapeHtml(t.kode_barang)} / ${escapeHtml(t.sn_internal)}</td>
        <td>${escapeHtml(lokLabel(t.lokator_asal))} → ${escapeHtml(lokLabel(t.lokator_tujuan))}</td>
        <td class="tabular"><strong>${escapeHtml(t.qty)}</strong></td>
      </tr>
    `).join('');

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navDashboard'))}</h1>
          <p class="page-desc">${escapeHtml(I18N.t('appSubtitle'))}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" data-go="barcode">${escapeHtml(I18N.t('navBarcode'))}</button>
          <button type="button" class="btn btn-primary" data-go="scan">${escapeHtml(I18N.t('navScan'))}</button>
        </div>
      </div>

      ${dashTabsHtml}

      <section class="kpi-grid" aria-label="Ringkasan statistik">
        <div class="kpi-card"><span class="kpi-label">${escapeHtml(I18N.t('totalUnit'))}</span><span class="kpi-value">${totalUnit}</span></div>
        <div class="kpi-card"><span class="kpi-label">${escapeHtml(I18N.t('lokatorAktif'))}</span><span class="kpi-value">${lokAktif}</span></div>
        <div class="kpi-card kpi-danger"><span class="kpi-label">${escapeHtml(I18N.t('mesinRusak'))}</span><span class="kpi-value">${totalRusak}</span></div>
        <div class="kpi-card kpi-amber"><span class="kpi-label">${escapeHtml(I18N.t('mesinSolo'))}</span><span class="kpi-value">${totalSolo}</span></div>
        <div class="kpi-card kpi-muted"><span class="kpi-label">${escapeHtml(I18N.t('mesinTidakDipakai'))}</span><span class="kpi-value">${totalTidakDipakai}</span></div>
        <div class="kpi-card"><span class="kpi-label">${escapeHtml(I18N.t('trxBulanIni'))}</span><span class="kpi-value" style="font-size:18px;">+${masukCount} / -${keluarCount}</span></div>
      </section>

      <section class="card" style="margin-bottom:16px;" aria-label="Ringkasan Inventori Produksi">
        <div class="card-header" style="margin-bottom:10px;">
          <h2 class="card-title">${escapeHtml(I18N.t('dashProdSummary'))}</h2>
          <button type="button" class="btn btn-secondary btn-sm" data-dt="produksi">${escapeHtml(I18N.t('seeAllProduksi'))}</button>
        </div>
        <div class="form-grid form-grid-3">
          <div class="kpi-card" style="box-shadow:none;background:#f8fafc;">
            <span class="kpi-label">${escapeHtml(I18N.t('optStorable'))}</span>
            <span class="kpi-value">${prodStorable}</span>
          </div>
          <div class="kpi-card kpi-amber" style="box-shadow:none;background:#fffbeb;">
            <span class="kpi-label">${escapeHtml(I18N.t('optConsumables'))}</span>
            <span class="kpi-value">${prodConsumables}</span>
          </div>
          <div class="kpi-card kpi-danger" style="box-shadow:none;background:#fef2f2;">
            <span class="kpi-label">${escapeHtml(I18N.t('totalScrap'))}</span>
            <span class="kpi-value">${prodScrap}</span>
          </div>
        </div>
      </section>

      <div class="quick-grid">
        <button type="button" class="quick-tile" data-trx="Pemasukan">${escapeHtml(I18N.t('pemasukan'))}</button>
        <button type="button" class="quick-tile" data-trx="Pengeluaran">${escapeHtml(I18N.t('pengeluaran'))}</button>
        <button type="button" class="quick-tile" data-trx="Ke Solo">${escapeHtml(I18N.t('keSolo'))}</button>
        <button type="button" class="quick-tile" data-go="sto">${escapeHtml(I18N.t('navSto'))}</button>
      </div>

      ${priceSection}

      <div class="chart-grid">
        <section class="card">
          <div class="card-header"><h2 class="card-title">${escapeHtml(I18N.t('chartLokatorTitle'))}</h2></div>
          <div id="chart-lokator" class="chart-wrap"></div>
        </section>
        <section class="card">
          <div class="card-header"><h2 class="card-title">${escapeHtml(I18N.t('chartStatusTitle'))}</h2></div>
          <div id="chart-status" class="chart-wrap"></div>
        </section>
      </div>

      <div class="chart-grid">
        <section class="card">
          <div class="card-header"><h2 class="card-title">${escapeHtml(I18N.t('chartTrendTitle'))}</h2></div>
          <div id="chart-trend" class="chart-wrap"></div>
        </section>
        ${canSeePrices() ? `
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">${escapeHtml(I18N.t('chartAsetTitle'))}</h2>
            <span class="pill pill-lock">${escapeHtml(I18N.t('ownerManagerOnly'))}</span>
          </div>
          <div id="chart-aset" class="chart-wrap"></div>
        </section>` : ''}
      </div>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${escapeHtml(I18N.t('recentTrx'))}</h2>
          <button type="button" class="btn btn-secondary btn-sm" data-go="laporan">${escapeHtml(I18N.t('seeAllReports'))}</button>
        </div>
        ${recentRows ? `
          <div class="table-wrap"><table class="compact-table">
            <thead><tr><th>ID</th><th>Tanggal</th><th>Jenis</th><th>Mesin / SN</th><th>Mutasi</th><th>QTY</th></tr></thead>
            <tbody>${recentRows}</tbody>
          </table></div>
        ` : `<div class="empty-state"><h3>Belum ada transaksi</h3><p>Catat pemasukan atau mutasi pertama lewat menu Transaksi.</p></div>`}
      </section>
    `;

    const lokChartItems = state.lokator
      .filter(l => String(l.aktif).toUpperCase() !== 'FALSE' || (perLok[l.lokator_id] || 0) > 0)
      .map(l => ({ label: I18N.lokatorName(l), qty: perLok[l.lokator_id] || 0, kategori: l.kategori }));

    window.WMS_CHARTS.barLocators(document.getElementById('chart-lokator'), lokChartItems, { empty: 'Belum ada stok mesin per lokator.' });
    window.WMS_CHARTS.donutStatus(document.getElementById('chart-status'), totalAktif, totalRusak, totalSolo, {
      aktif: I18N.t('statusAktif'),
      rusak: I18N.t('statusRusak'),
      solo: I18N.t('statusSolo'),
      tidakDipakai: I18N.t('statusTidakDipakai'),
      unit: 'Unit'
    }, totalTidakDipakai);

    const monthly = {};
    state.transaksi.forEach(t => {
      const m = String(t.tanggal || '').slice(0, 7) || 'N/A';
      if (!monthly[m]) monthly[m] = { label: m, masuk: 0, keluar: 0 };
      if (t.jenis_transaksi === 'Pemasukan') monthly[m].masuk += Number(t.qty) || 0;
      if (t.jenis_transaksi === 'Pengeluaran') monthly[m].keluar += Number(t.qty) || 0;
    });
    window.WMS_CHARTS.trendBars(document.getElementById('chart-trend'), Object.values(monthly).slice(-6), {
      masuk: I18N.t('pemasukan'),
      keluar: I18N.t('pengeluaran')
    });

    if (canSeePrices()) {
      window.WMS_CHARTS.assetCompare(document.getElementById('chart-aset'), bc23Count, bc23Usd, bc23Idr, bc40Count, bc40Idr);
    }

    main.querySelectorAll('[data-dt]').forEach(el => el.addEventListener('click', () => {
      state.filters.dashTab = el.dataset.dt;
      renderDashboard(main);
    }));
    main.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', () => navigate(el.dataset.go)));
    main.querySelectorAll('[data-trx]').forEach(el => el.addEventListener('click', () => {
      state.filters.trxTab = el.dataset.trx;
      navigate('transaksi');
    }));
  }

  function renderDashboardProduksi(main, dashTabsHtml) {
    const showPrice = canSeePrices();
    const pls = state.produksiPl;
    const items = state.produksiItem;
    const totalInv = pls.length;
    const totalItems = items.length;
    let totalQty = 0, storableCount = 0, consumablesCount = 0, scrapCount = 0;
    let importCount = 0, lokalCount = 0;
    const perLok = {};
    const totalsByCurr = { IDR: 0, USD: 0, RMB: 0 };

    pls.forEach(pl => {
      const q = Number(pl.total_qty) || 0;
      totalQty += q;
      if (pl.jenis_inventori === 'Consumables Product') consumablesCount++;
      else storableCount++;
      if (pl.sumber === 'Lokal') lokalCount++;
      else importCount++;
      const lokKey = String(pl.lokator || '').trim() || '-';
      perLok[lokKey] = (perLok[lokKey] || 0) + (q || 1);
      if (showPrice) {
        const c = String(pl.mata_uang || 'IDR').toUpperCase();
        if (totalsByCurr[c] !== undefined) totalsByCurr[c] += Number(pl.total_harga) || 0;
      }
    });
    items.forEach(it => {
      if (it.status_item === 'Scrap') scrapCount++;
    });

    const priceSection = showPrice ? `
      <section class="price-gate-box" aria-label="Valuasi produksi">
        <div class="price-gate-head">
          <span>${escapeHtml(I18N.t('valuasiProdTitle'))}</span>
          <span class="pill pill-lock">${escapeHtml(I18N.t('ownerManagerOnly'))}</span>
        </div>
        <div class="form-grid form-grid-3">
          <div class="price-bucket">
            <span class="kpi-label">IDR (Rp)</span>
            <div class="kpi-value" style="font-size:clamp(18px,2.2vw,24px);">${escapeHtml(formatCurrency(totalsByCurr.IDR, 'IDR'))}</div>
          </div>
          <div class="price-bucket">
            <span class="kpi-label">USD ($)</span>
            <div class="kpi-value" style="font-size:clamp(18px,2.2vw,24px);">${escapeHtml(formatCurrency(totalsByCurr.USD, 'USD'))}</div>
          </div>
          <div class="price-bucket">
            <span class="kpi-label">RMB (¥)</span>
            <div class="kpi-value" style="font-size:clamp(18px,2.2vw,24px);">${escapeHtml(formatCurrency(totalsByCurr.RMB, 'RMB'))}</div>
          </div>
        </div>
      </section>
    ` : `<div class="notice-banner notice-info">${escapeHtml(I18N.t('hargaDisembunyikan'))}</div>`;

    const recentRows = pls.slice(-8).reverse().map(pl => `
      <tr>
        <td class="tabular"><strong style="color:#2563eb;">${escapeHtml(pl.no_packing_list)}</strong></td>
        <td class="tabular">${escapeHtml(pl.tanggal_pl || '-')}</td>
        <td><span class="pill ${pl.sumber === 'Import' ? 'pill-bc23' : 'pill-bc40'}">${escapeHtml(pl.sumber === 'Import' ? I18N.t('optImport') : I18N.t('optLokal'))}</span></td>
        <td>${escapeHtml(pl.lokator || '-')}</td>
        <td>${escapeHtml(pl.supplier || '-')}</td>
        <td>${statusPill(pl.status_pl || 'Aktif')}</td>
        <td class="tabular"><strong>${escapeHtml(pl.total_qty || 0)}</strong></td>
        <td><button type="button" class="btn btn-secondary btn-sm" data-dp-detail="${escapeAttr(pl.id_pl)}">${escapeHtml(I18N.t('detailBtn'))}</button></td>
      </tr>
    `).join('');

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navDashboard'))}</h1>
          <p class="page-desc">${escapeHtml(I18N.t('prodDesc'))}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" data-go="produksi">${escapeHtml(I18N.t('navProduksi'))}</button>
        </div>
      </div>

      ${dashTabsHtml}

      <section class="kpi-grid" aria-label="Ringkasan statistik produksi">
        <div class="kpi-card"><span class="kpi-label">${escapeHtml(I18N.t('totalInvoice'))}</span><span class="kpi-value">${totalInv}</span></div>
        <div class="kpi-card"><span class="kpi-label">${escapeHtml(I18N.t('totalItemProd'))}</span><span class="kpi-value">${totalItems}</span></div>
        <div class="kpi-card"><span class="kpi-label">${escapeHtml(I18N.t('totalQtyProd'))}</span><span class="kpi-value">${totalQty}</span></div>
        <div class="kpi-card"><span class="kpi-label">${escapeHtml(I18N.t('optStorable'))}</span><span class="kpi-value">${storableCount}</span></div>
        <div class="kpi-card kpi-amber"><span class="kpi-label">${escapeHtml(I18N.t('optConsumables'))}</span><span class="kpi-value">${consumablesCount}</span></div>
        <div class="kpi-card kpi-danger"><span class="kpi-label">${escapeHtml(I18N.t('totalScrap'))}</span><span class="kpi-value">${scrapCount}</span></div>
      </section>

      ${priceSection}

      <div class="chart-grid">
        <section class="card">
          <div class="card-header"><h2 class="card-title">${escapeHtml(I18N.t('chartProdLokTitle'))}</h2></div>
          <div id="chart-prod-lok" class="chart-wrap"></div>
        </section>
        <section class="card">
          <div class="card-header"><h2 class="card-title">${escapeHtml(I18N.t('chartProdSumberTitle'))}</h2></div>
          <div id="chart-prod-sumber" class="chart-wrap"></div>
        </section>
      </div>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${escapeHtml(I18N.t('recentInvoice'))}</h2>
          <button type="button" class="btn btn-secondary btn-sm" data-go="produksi">${escapeHtml(I18N.t('seeAllProduksi'))}</button>
        </div>
        ${recentRows ? `
          <div class="table-wrap"><table class="compact-table">
            <thead>
              <tr>
                <th>${escapeHtml(I18N.t('noPl'))}</th>
                <th>${escapeHtml(I18N.t('tglPl'))}</th>
                <th>${escapeHtml(I18N.t('sumberLabel'))}</th>
                <th>${escapeHtml(I18N.t('lokator'))}</th>
                <th>${escapeHtml(I18N.t('supplierLabel'))}</th>
                <th>${escapeHtml(I18N.t('status'))}</th>
                <th>${escapeHtml(I18N.t('qty'))}</th>
                <th>${escapeHtml(I18N.t('aksi'))}</th>
              </tr>
            </thead>
            <tbody>${recentRows}</tbody>
          </table></div>
        ` : `<div class="empty-state"><h3>${escapeHtml(I18N.t('emptyProdTitle'))}</h3><p>${escapeHtml(I18N.t('emptyProdDesc'))}</p></div>`}
      </section>
    `;

    const lokItems = Object.keys(perLok).sort().map(k => ({ label: k, qty: perLok[k], kategori: 'Produksi' }));
    window.WMS_CHARTS.barLocators(document.getElementById('chart-prod-lok'), lokItems, { empty: I18N.t('emptyProdTitle') });
    window.WMS_CHARTS.barLocators(document.getElementById('chart-prod-sumber'), [
      { label: I18N.t('optImport'), qty: importCount, kategori: 'Produksi' },
      { label: I18N.t('optLokal'), qty: lokalCount, kategori: 'Eksternal' }
    ], { empty: I18N.t('emptyProdTitle') });

    main.querySelectorAll('[data-dt]').forEach(el => el.addEventListener('click', () => {
      state.filters.dashTab = el.dataset.dt;
      renderDashboard(main);
    }));
    main.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', () => navigate(el.dataset.go)));
    main.querySelectorAll('[data-dp-detail]').forEach(btn => btn.addEventListener('click', () => {
      const pl = state.produksiPl.find(x => x.id_pl === btn.dataset.dpDetail);
      if (pl) openProduksiDetail(pl);
    }));
  }

  function renderScan(main) {
    const modes = ['Cek Stok', 'Pemasukan', 'Pengeluaran', 'STO'];
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navScan'))}</h1>
          <p class="page-desc">Scan label QR/barcode mesin atau barcode lokator untuk aksi cepat.</p>
        </div>
      </div>

      <div class="tabs" role="tablist">
        ${modes.map(m => `<button type="button" role="tab" class="tab-btn ${state.filters.scanMode === m ? 'active' : ''}" data-mode="${m}">${m}</button>`).join('')}
      </div>

      <div class="two-col">
        <section class="scanner-box">
          <div class="scanner-viewport">
            <video id="scan-video" playsinline muted></video>
            <div id="scan-placeholder" style="padding:20px;text-align:center;color:#cbd5e1;font-size:13px;">
              Tekan tombol di bawah untuk mengaktifkan kamera HP, atau gunakan input kode manual.
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
            <button type="button" class="btn btn-primary" id="btn-start-cam">Aktifkan Kamera</button>
            <button type="button" class="btn btn-secondary" id="btn-stop-cam">Hentikan Kamera</button>
          </div>
        </section>

        <section class="card">
          <h2 class="card-title" style="margin-bottom:10px;">Pencarian Manual / Hasil Scan</h2>
          <form id="scan-manual-form" style="display:flex;gap:8px;margin-bottom:14px;">
            <input id="scan-manual-input" type="text" placeholder="${escapeAttr(I18N.t('scanFallbackPlaceholder'))}" aria-label="Kode barang, SN internal, atau kode lokator">
            <button type="submit" class="btn btn-dark">${escapeHtml(I18N.t('cari'))}</button>
          </form>
          <div id="scan-result">
            <div class="empty-state">
              <h3>Siap memindai</h3>
              <p>Arahkan kamera ke label QR/barcode atau masukkan Kode Barang / SN Internal / Kode Lokator.</p>
            </div>
          </div>
        </section>
      </div>
    `;

    main.querySelectorAll('[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.filters.scanMode = btn.dataset.mode;
        renderScan(main);
      });
    });

    document.getElementById('btn-start-cam').addEventListener('click', async () => {
      const video = document.getElementById('scan-video');
      const ph = document.getElementById('scan-placeholder');
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Perangkat tidak mendukung kamera browser.');
        }
        stopCamera();
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        state.scanStream = stream;
        video.srcObject = stream;
        await video.play();
        ph.hidden = true;
        if ('BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({ formats: ['qr_code', 'code_128', 'ean_13'] });
          const tick = async () => {
            if (!state.scanStream) return;
            try {
              const codes = await detector.detect(video);
              if (codes.length && codes[0].rawValue) {
                document.getElementById('scan-manual-input').value = codes[0].rawValue;
                handleScanLookup(codes[0].rawValue);
                stopCamera();
                return;
              }
            } catch (e) {}
            requestAnimationFrame(tick);
          };
          tick();
        } else {
          toast('Kamera aktif. Gunakan input manual jika browser tidak mendukung BarcodeDetector.', 'info');
        }
      } catch (err) {
        toast(err.message || 'Izin kamera ditolak.', 'warning');
      }
    });

    document.getElementById('btn-stop-cam').addEventListener('click', () => {
      stopCamera();
      document.getElementById('scan-placeholder').hidden = false;
    });

    document.getElementById('scan-manual-form').addEventListener('submit', e => {
      e.preventDefault();
      handleScanLookup(document.getElementById('scan-manual-input').value);
    });
  }

  function handleScanLookup(raw) {
    const q = String(raw || '').trim().toUpperCase();
    const out = document.getElementById('scan-result');
    if (!q) return;

    const lok = state.lokator.find(l => q === l.kode_lokator.toUpperCase() || q === l.lokator_id.toUpperCase() || q === ('LOK:' + l.kode_lokator.toUpperCase()));
    if (lok) {
      const units = state.mesin.filter(m => m.lokator_id === lok.lokator_id);
      const total = units.reduce((a, b) => a + (Number(b.qty) || 0), 0);
      out.innerHTML = `
        <div class="card" style="background:#f8fafc;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong>${escapeHtml(I18N.lokatorName(lok))} (${escapeHtml(lok.kode_lokator)})</strong>
            <span class="pill pill-bc23">${total} unit</span>
          </div>
          <p style="margin:0 0 10px;font-size:12px;color:#475569;">Kategori: ${escapeHtml(lok.kategori)}</p>
          <button type="button" class="btn btn-primary btn-sm" id="scan-open-lok">Lihat Inventori Lokator Ini</button>
        </div>
      `;
      document.getElementById('scan-open-lok').addEventListener('click', () => {
        state.filters.invLok = lok.lokator_id;
        navigate('inventori');
      });
      return;
    }

    const found = state.mesin.find(m =>
      q.includes(String(m.sn_internal || '').toUpperCase()) && m.sn_internal ||
      String(m.kode_barang || '').toUpperCase() === q ||
      String(m.qr_value || '').toUpperCase() === q
    );
    if (!found) {
      out.innerHTML = `<div class="notice-banner notice-error"><span>Kode "${escapeHtml(q)}" tidak terdaftar.</span><button type="button" class="btn btn-secondary btn-sm" id="scan-add-new">${escapeHtml(I18N.t('tambahMesin'))}</button></div>`;
      document.getElementById('scan-add-new').addEventListener('click', () => openMesinForm());
      return;
    }

    out.innerHTML = `
      <div class="card" style="background:#f8fafc;">
        <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:8px;">
          <div>
            <strong>${escapeHtml(found.kode_barang)}</strong>
            <div style="font-size:13px;">${escapeHtml(found.nama_indonesia || found.nama_barang)}</div>
          </div>
          ${statusPill(found.status_kondisi)}
        </div>
        <div class="tabular" style="font-size:12px;color:#475569;margin-bottom:10px;">
          SN: ${escapeHtml(found.sn_internal)} | Lokator: ${escapeHtml(lokLabel(found.lokator_id))} | QTY: <strong>${found.qty}</strong>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-secondary btn-sm" id="scan-detail">Detail &amp; QR</button>
          <button type="button" class="btn btn-primary btn-sm" id="scan-next">Lanjut: ${escapeHtml(state.filters.scanMode)}</button>
        </div>
      </div>
    `;
    document.getElementById('scan-detail').addEventListener('click', () => openMesinDetail(found));
    document.getElementById('scan-next').addEventListener('click', () => {
      if (state.filters.scanMode === 'STO') {
        navigate('sto');
      } else if (state.filters.scanMode === 'Pemasukan' || state.filters.scanMode === 'Pengeluaran') {
        state.filters.trxTab = state.filters.scanMode;
        navigate('transaksi');
      } else {
        openMesinDetail(found);
      }
    });
  }

  function codePrefix(kode) {
    const raw = String(kode || '').trim().toUpperCase();
    const m = raw.match(/^[A-Z]+/);
    return m ? m[0] : (raw ? raw.slice(0, 3) : '');
  }

  function filteredMesin() {
    const q = state.filters.invQ.trim().toLowerCase();
    const pfx = state.filters.invPrefix;
    return state.mesin.filter(m => {
      if (pfx && codePrefix(m.kode_barang) !== pfx) return false;
      if (state.filters.invLok && m.lokator_id !== state.filters.invLok) return false;
      if (state.filters.invStatus && m.status_kondisi !== state.filters.invStatus) return false;
      const bc = bcById(m.id_dokumen_bc);
      const bcKind = machineBcType(m);
      if (state.filters.invBc && bcKind !== state.filters.invBc) return false;
      if (!q) return true;
      const hay = [m.kode_barang, m.nama_barang, m.nama_indonesia, m.sn_internal, m.sn_original, m.tipe, m.merek, m.id_dokumen_bc || '', bc ? bc.no_aju : ''].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function renderInventoriResultsHtml(list, showPrice) {
    if (!list.length) {
      return `
        <div class="empty-state">
          <h3>${escapeHtml(state.mesin.length ? I18N.t('filterEmptyTitle') : I18N.t('emptyInvTitle'))}</h3>
          <p>${escapeHtml(state.mesin.length ? I18N.t('filterEmptyDesc') : I18N.t('emptyInvDesc'))}</p>
          <button type="button" class="btn btn-primary" id="btn-empty-add">${escapeHtml(I18N.t('tambahMesin'))}</button>
        </div>
      `;
    }
    const isMobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
    if (isMobile) {
      return `
        <div class="mobile-cards">
          ${list.map((m, idx) => `
            <div class="m-card">
              <div class="m-card-top">
                ${m.foto_url ? `<img class="thumb" src="${escapeAttr(m.foto_url)}" alt="${escapeAttr(m.nama_indonesia)}" loading="lazy" decoding="async" width="44" height="44">` : `<span class="thumb" aria-hidden="true">QR</span>`}
                <div class="m-card-info">
                  <div class="m-card-title"><span class="tabular" style="color:#64748b;">#${idx + 1}</span> · ${escapeHtml(m.kode_barang)} · ${escapeHtml(m.nama_indonesia || m.nama_barang)}</div>
                  <div class="m-card-sub">SN: ${escapeHtml(m.sn_internal || '-')} · ${escapeHtml(lokLabel(m.lokator_id))}</div>
                  ${showPrice ? `<div class="m-card-sub"><strong>${escapeHtml(formatMoney(m.harga_usd, m.harga_idr))}</strong></div>` : ''}
                </div>
                ${statusPill(m.status_kondisi)}
              </div>
              <div class="m-card-meta">
                <span class="tabular" style="font-size:12px;">QTY: <strong>${m.qty}</strong></span>
                <button type="button" class="btn btn-secondary btn-sm" data-detail="${escapeAttr(m.id_mesin)}">Detail</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
    return `
      <div class="desktop-only-table table-wrap">
        <table>
          <thead>
            <tr>
              <th>No</th>
              <th>Foto</th>
              <th>${escapeHtml(I18N.t('kodeBarang'))}</th>
              <th>${escapeHtml(I18N.t('namaIndonesia'))}</th>
              <th>SN Internal / Original</th>
              <th>${escapeHtml(I18N.t('tipe'))} / ${escapeHtml(I18N.t('merek'))}</th>
              <th>${escapeHtml(I18N.t('lokator'))}</th>
              <th>${escapeHtml(I18N.t('qty'))}</th>
              <th>${escapeHtml(I18N.t('status'))}</th>
              <th>BC / ATA</th>
              ${showPrice ? `<th>${escapeHtml(I18N.t('harga'))}</th>` : ''}
              <th>${escapeHtml(I18N.t('aksi'))}</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((m, idx) => {
              const bc = bcById(m.id_dokumen_bc);
              const img = m.foto_url
                ? `<img class="thumb" src="${escapeAttr(m.foto_url)}" alt="Foto ${escapeAttr(m.nama_indonesia)}" loading="lazy" decoding="async" width="44" height="44">`
                : `<span class="thumb" aria-hidden="true">QR</span>`;
              return `
                <tr>
                  <td class="tabular" style="width:42px;color:#64748b;font-weight:600;">${idx + 1}</td>
                  <td>${img}</td>
                  <td class="tabular"><strong style="color:#2563eb;">${escapeHtml(m.kode_barang)}</strong></td>
                  <td><div><strong>${escapeHtml(m.nama_indonesia || m.nama_barang)}</strong></div><div style="font-size:11px;color:#64748b;">${escapeHtml(m.nama_barang)}</div></td>
                  <td class="tabular">
                    <div><strong>${escapeHtml(m.sn_internal || '-')}</strong></div>
                    <div style="font-size:11px;color:#64748b;">${escapeHtml(m.sn_original || '-')}</div>
                  </td>
                  <td><div>${escapeHtml(m.tipe || '-')}</div><div style="font-size:11px;color:#64748b;">${escapeHtml(m.merek || '-')}</div></td>
                  <td>${escapeHtml(lokLabel(m.lokator_id))}</td>
                  <td class="tabular"><strong>${escapeHtml(m.qty)}</strong> ${escapeHtml(m.satuan || '')}</td>
                  <td>${statusPill(m.status_kondisi)}</td>
                  <td>
                    <div>${bc ? bcPill(bc.jenis_bc) : (m.id_dokumen_bc ? `<span class="tabular" style="font-size:12px;">${escapeHtml(m.id_dokumen_bc)}</span>` : '-')}</div>
                    <div class="tabular" style="font-size:11px;color:#64748b;">${bc ? escapeHtml(bc.ata || '-') : ''}</div>
                  </td>
                  ${showPrice ? `<td class="tabular">${(() => {
                    const t = machineBcType(m);
                    const tag = t ? `<span class="pill ${t === 'BC 2.3' ? 'pill-bc23' : 'pill-bc40'}" style="margin-bottom:3px;font-size:10px;">${escapeHtml(t)}</span>` : '';
                    return tag + formatMoneyHtml(m.harga_usd, m.harga_idr);
                  })()}</td>` : ''}
                  <td>
                    <button type="button" class="btn btn-secondary btn-sm" data-detail="${escapeAttr(m.id_mesin)}">Detail</button>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function invMainSwitcherHtml(active) {
    return `
      <div class="tabs" role="tablist" style="margin-bottom:12px;">
        <button type="button" role="tab" class="tab-btn ${active === 'mesin' ? 'active' : ''}" data-imt="mesin">${escapeHtml(I18N.t('navInventori'))}</button>
        <button type="button" role="tab" class="tab-btn ${active === 'produksi' ? 'active' : ''}" data-imt="produksi">${escapeHtml(I18N.t('navProduksi'))}</button>
      </div>
    `;
  }

  function bindInvMainSwitcher(main) {
    main.querySelectorAll('[data-imt]').forEach(btn => btn.addEventListener('click', () => {
      state.filters.invMainTab = btn.dataset.imt;
      renderInventori(main);
    }));
  }

  function renderInventori(main) {
    if (state.filters.invMainTab === 'produksi') {
      renderProduksi(main);
      return;
    }
    const list = filteredMesin();
    const showPrice = canSeePrices();
    const lokCounts = {};
    const prefixCounts = {};
    state.mesin.forEach(m => {
      lokCounts[m.lokator_id] = (lokCounts[m.lokator_id] || 0) + 1;
      const p = codePrefix(m.kode_barang);
      if (p) prefixCounts[p] = (prefixCounts[p] || 0) + 1;
    });
    const prefixList = Object.keys(prefixCounts).sort();

    main.innerHTML = `
      <div class="inv-sticky-bar">
        ${invMainSwitcherHtml('mesin')}
        <div class="page-header">
          <div>
            <h1 class="page-title">${escapeHtml(I18N.t('navInventori'))}</h1>
            <p class="page-desc">Daftar mesin di ${state.lokator.filter(l => l.kategori === 'Produksi' || l.kategori === 'Gudang').length} lokator produksi/gudang, Rusak, dan Solo.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-secondary" id="btn-inv-csv">${escapeHtml(I18N.t('exportCsv'))}</button>
            <button type="button" class="btn btn-primary" id="btn-add-mesin">${escapeHtml(I18N.t('tambahMesin'))}</button>
          </div>
        </div>

        <section class="card">
        <div class="form-grid form-grid-5">
          <div class="field-group" style="margin:0;">
            <label for="inv-q">${escapeHtml(I18N.t('cari'))}</label>
            <input id="inv-q" type="search" value="${escapeAttr(state.filters.invQ)}" placeholder="Kode, nama, SN, No. Aju...">
          </div>
          <div class="field-group" style="margin:0;">
            <label for="inv-prefix">Awalan Kode</label>
            <select id="inv-prefix">
              <option value="">Semua (${state.mesin.length})</option>
              ${prefixList.map(p => `<option value="${escapeAttr(p)}" ${state.filters.invPrefix === p ? 'selected' : ''}>${escapeHtml(p)} (${prefixCounts[p]})</option>`).join('')}
            </select>
          </div>
          <div class="field-group" style="margin:0;">
            <label for="inv-lok">${escapeHtml(I18N.t('lokator'))}</label>
            <select id="inv-lok">
              <option value="">${escapeHtml(I18N.t('allLocators'))} (${state.mesin.length})</option>
              ${state.lokator.map(l => {
                const inactive = String(l.aktif).toUpperCase() === 'FALSE' ? ' [Nonaktif]' : '';
                return `<option value="${escapeAttr(l.lokator_id)}" ${state.filters.invLok === l.lokator_id ? 'selected' : ''}>${escapeHtml(I18N.lokatorName(l))} (${lokCounts[l.lokator_id] || 0})${inactive}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field-group" style="margin:0;">
            <label for="inv-status">${escapeHtml(I18N.t('status'))}</label>
            <select id="inv-status">
              <option value="">${escapeHtml(I18N.t('optAllStatus'))}</option>
              <option value="Aktif" ${state.filters.invStatus === 'Aktif' ? 'selected' : ''}>${escapeHtml(I18N.t('statusAktif'))}</option>
              <option value="Rusak" ${state.filters.invStatus === 'Rusak' ? 'selected' : ''}>${escapeHtml(I18N.t('statusRusak'))}</option>
              <option value="Di Solo" ${state.filters.invStatus === 'Di Solo' ? 'selected' : ''}>${escapeHtml(I18N.t('statusSolo'))}</option>
              <option value="Tidak Dipakai" ${state.filters.invStatus === 'Tidak Dipakai' ? 'selected' : ''}>${escapeHtml(I18N.t('statusTidakDipakai'))}</option>
              <option value="Dijual ke Supplier" ${state.filters.invStatus === 'Dijual ke Supplier' ? 'selected' : ''}>${escapeHtml(I18N.t('statusDijual'))}</option>
            </select>
          </div>
          <div class="field-group" style="margin:0;">
            <label for="inv-bc">${escapeHtml(I18N.t('dokBc'))}</label>
            <select id="inv-bc">
              <option value="">${escapeHtml(I18N.t('optAllBc'))}</option>
              <option value="BC 2.3" ${state.filters.invBc === 'BC 2.3' ? 'selected' : ''}>BC 2.3 (${escapeHtml(I18N.t('optImport'))})</option>
              <option value="BC 4.0" ${state.filters.invBc === 'BC 4.0' ? 'selected' : ''}>BC 4.0 (${escapeHtml(I18N.t('optLokal'))})</option>
            </select>
          </div>
        </div>
        <div class="filter-footer">
          <span class="filter-count tabular" id="inv-count">${escapeHtml(I18N.t('showingMesin').replace('{n}', list.length).replace('{t}', state.mesin.length))}</span>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-inv-reset">${escapeHtml(I18N.t('resetFilter'))}</button>
        </div>
        </section>
      </div>

      <div id="inv-results">${renderInventoriResultsHtml(list, showPrice)}</div>
    `;

    const resultsEl = document.getElementById('inv-results');
    const countEl = document.getElementById('inv-count');

    const bindResultActions = () => {
      const emptyAdd = document.getElementById('btn-empty-add');
      if (emptyAdd) emptyAdd.addEventListener('click', () => openMesinForm());
      if (!resultsEl) return;
      resultsEl.querySelectorAll('[data-detail]').forEach(btn => btn.addEventListener('click', () => {
        const m = state.mesin.find(x => x.id_mesin === btn.dataset.detail);
        if (m) openMesinDetail(m);
      }));
    };

    const refreshResults = () => {
      const next = filteredMesin();
      if (countEl) countEl.textContent = I18N.t('showingMesin').replace('{n}', next.length).replace('{t}', state.mesin.length);
      if (resultsEl) resultsEl.innerHTML = renderInventoriResultsHtml(next, showPrice);
      bindResultActions();
    };

    let _qTimer = null;
    document.getElementById('inv-q').addEventListener('input', e => {
      state.filters.invQ = e.target.value;
      clearTimeout(_qTimer);
      _qTimer = setTimeout(refreshResults, 180);
    });
    document.getElementById('inv-prefix').addEventListener('change', e => { state.filters.invPrefix = e.target.value; refreshResults(); });
    document.getElementById('inv-lok').addEventListener('change', e => { state.filters.invLok = e.target.value; refreshResults(); });
    document.getElementById('inv-status').addEventListener('change', e => { state.filters.invStatus = e.target.value; refreshResults(); });
    document.getElementById('inv-bc').addEventListener('change', e => { state.filters.invBc = e.target.value; refreshResults(); });
    document.getElementById('btn-inv-reset').addEventListener('click', () => {
      state.filters.invQ = ''; state.filters.invPrefix = ''; state.filters.invLok = ''; state.filters.invStatus = ''; state.filters.invBc = '';
      document.getElementById('inv-q').value = '';
      document.getElementById('inv-prefix').value = '';
      document.getElementById('inv-lok').value = '';
      document.getElementById('inv-status').value = '';
      document.getElementById('inv-bc').value = '';
      refreshResults();
    });
    document.getElementById('btn-add-mesin').addEventListener('click', () => openMesinForm());
    document.getElementById('btn-inv-csv').addEventListener('click', () => exportTable('inventori', 'csv'));
    bindInvMainSwitcher(main);
    bindResultActions();
  }

  function confirmDeleteMesin(m) {
    if (!canSeePrices()) {
      toast('Hanya Owner atau Manajer yang dapat menghapus data mesin.', 'warning');
      return;
    }
    openModal('Konfirmasi Hapus Data Mesin', `
      <div>
        <div class="notice-banner notice-error">
          <span>Data mesin berikut akan dihapus permanen dari database. Tindakan ini khusus Owner dan Manajer.</span>
        </div>
        <div class="card" style="background:#f8fafc;margin-bottom:14px;">
          <div><strong>${escapeHtml(m.kode_barang)}</strong> : ${escapeHtml(m.nama_indonesia || m.nama_barang)}</div>
          <div class="tabular" style="font-size:12px;color:#475569;margin-top:4px;">
            SN Internal: ${escapeHtml(m.sn_internal || '-')} | Lokator: ${escapeHtml(lokLabel(m.lokator_id))} | QTY: ${escapeHtml(m.qty)}
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn btn-secondary" id="del-m-cancel">${escapeHtml(I18N.t('batal'))}</button>
          <button type="button" class="btn btn-danger" id="del-m-confirm">Hapus Permanen</button>
        </div>
      </div>
    `);
    document.getElementById('del-m-cancel').addEventListener('click', closeModal);
    document.getElementById('del-m-confirm').addEventListener('click', async e => {
      const btn = e.currentTarget;
      btn.disabled = true;
      const prevIdx = state.mesin.findIndex(x => x.id_mesin === m.id_mesin);
      const prevRow = prevIdx >= 0 ? { ...state.mesin[prevIdx] } : null;
      if (state.preview) {
        if (prevIdx >= 0) state.mesin.splice(prevIdx, 1);
        toast('Data mesin dihapus (pratinjau).', 'success');
        closeModal();
        renderCurrentRoutePreserveScroll();
        return;
      }
      if (prevIdx >= 0) state.mesin.splice(prevIdx, 1);
      persistSwrState();
      closeModal();
      renderCurrentRoutePreserveScroll();
      toast('Menghapus data mesin...', 'info');
      API.call('deleteMesin', { id_mesin: m.id_mesin }).then(res => {
        if (!res.success) {
          if (prevRow) state.mesin.splice(prevIdx, 0, prevRow);
          persistSwrState();
          if (document.getElementById('modal-root').hidden) renderCurrentRoutePreserveScroll();
          toast(res.message || 'Gagal menghapus data mesin.', 'error');
          return;
        }
        toast(res.message || 'Data mesin berhasil dihapus.', 'success');
      }).catch(() => {
        if (prevRow) state.mesin.splice(prevIdx, 0, prevRow);
        persistSwrState();
        if (document.getElementById('modal-root').hidden) renderCurrentRoutePreserveScroll();
        toast('Gagal menghapus data mesin. Periksa koneksi internet.', 'error');
      });
    });
  }

  function printSnBarcode(m) {
    const sn = String(m.sn_internal || m.kode_barang || '').trim();
    if (!sn) {
      toast('SN Internal masih kosong. Isi terlebih dahulu pada menu Edit Data.', 'warning');
      return;
    }
    window.StrukUI.pratinjau({
      kodeTemplate: 'SN_BARCODE',
      judul: 'Barcode Barang (SN Internal): ' + sn,
      data: {
        KODE_BARANG: m.kode_barang || '-',
        NAMA_INDONESIA: m.nama_indonesia || m.nama_barang || '-',
        SN_INTERNAL: sn,
        LOKATOR_NAMA: lokLabel(m.lokator_id),
        BARCODE_VALUE: sn,
        QR_VALUE: m.qr_value || ('WMS:' + (m.kode_barang || '') + ':' + sn)
      }
    });
  }

  function printMesinLabel(m) {
    const bc = bcById(m.id_dokumen_bc);
    window.StrukUI.pratinjau({
      kodeTemplate: 'MESIN_LABEL',
      judul: 'Cetak Label QR Mesin: ' + m.kode_barang,
      data: {
        KODE_BARANG: m.kode_barang,
        NAMA_INDONESIA: m.nama_indonesia || m.nama_barang,
        SN_INTERNAL: m.sn_internal,
        SN_ORIGINAL: m.sn_original || '-',
        LOKATOR_NAMA: lokLabel(m.lokator_id),
        STATUS: I18N.statusLabel(m.status_kondisi),
        JENIS_BC: bc ? bc.jenis_bc : '-',
        TIPE: m.tipe || '-',
        MEREK: m.merek || '-',
        QR_VALUE: m.qr_value || ('WMS:' + m.kode_barang + ':' + m.sn_internal),
        BARCODE_VALUE: m.sn_internal || m.kode_barang
      }
    });
  }

  function openMesinDetail(m) {
    const bc = bcById(m.id_dokumen_bc);
    const history = state.transaksi.filter(t => t.id_mesin === m.id_mesin || t.sn_internal === m.sn_internal).slice(0, 10);
    openModal(`Detail Mesin: ${m.kode_barang}`, `
      <div class="two-col">
        <div>
          ${m.foto_url ? `<img src="${escapeAttr(m.foto_url)}" alt="${escapeAttr(m.nama_indonesia)}" style="width:100%;max-height:220px;object-fit:cover;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:12px;">` : ''}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px;">
            <div><strong>Kode</strong><div class="tabular">${escapeHtml(m.kode_barang)}</div></div>
            <div><strong>Status</strong><div>${statusPill(m.status_kondisi)}</div></div>
            <div><strong>Nama Indonesia</strong><div>${escapeHtml(m.nama_indonesia || m.nama_barang)}</div></div>
            <div><strong>QTY</strong><div class="tabular">${escapeHtml(m.qty)} ${escapeHtml(m.satuan || '')}</div></div>
            <div><strong>SN Internal</strong><div class="tabular">${escapeHtml(m.sn_internal)}</div></div>
            <div><strong>SN Original</strong><div class="tabular">${escapeHtml(m.sn_original || '-')}</div></div>
            <div><strong>Tipe / Merek</strong><div>${escapeHtml(m.tipe || '-')} / ${escapeHtml(m.merek || '-')}</div></div>
            <div><strong>Lokator</strong><div>${escapeHtml(lokLabel(m.lokator_id))}</div></div>
            <div><strong>Dokumen BC</strong><div>${escapeHtml(bcTextLabel(m.id_dokumen_bc))}</div></div>
            <div><strong>ATA</strong><div class="tabular">${bc ? escapeHtml(bc.ata || '-') : '-'}</div></div>
          </div>
          ${canSeePrices() ? `
            <div class="notice-banner notice-warn" style="margin-top:12px;">
              <span>Harga (Owner/Manajer): <strong class="tabular">${escapeHtml(formatMoney(m.harga_usd, m.harga_idr))}</strong></span>
            </div>` : `
            <div class="notice-banner notice-info" style="margin-top:12px;">
              <span>${escapeHtml(I18N.t('hargaDisembunyikan'))}</span>
            </div>`}
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" id="mdl-edit-m">Edit Data</button>
            <button type="button" class="btn btn-secondary btn-sm" id="mdl-dup-m">Duplikat</button>
            <button type="button" class="btn btn-secondary btn-sm" id="mdl-dl-bar">${escapeHtml(I18N.t('unduhPng'))} Barcode</button>
            <button type="button" class="btn btn-primary btn-sm" id="mdl-print-m">${escapeHtml(I18N.t('cetakLabelQr'))}</button>
            ${canSeePrices() ? `<button type="button" class="btn btn-danger-outline btn-sm" id="mdl-del-m">Hapus</button>` : ''}
          </div>
        </div>
        <div>
          <h3 style="margin:0 0 8px;font-size:14px;">Barcode Barang (SN Internal)</h3>
          <div class="sn-barcode-preview" style="margin-bottom:14px;">
            ${m.sn_internal
              ? window.StrukEngine.code128Svg(m.sn_internal, 52, { showText: true, barWidth: 2 })
              : `<span style="font-size:12px;color:#64748b;">SN Internal belum diisi.</span>`}
            ${m.sn_internal ? `<button type="button" class="btn btn-secondary btn-xs" id="mdl-print-bar">${escapeHtml(I18N.t('cetakBarcode'))}</button>` : ''}
          </div>
          <h3 style="margin:0 0 8px;font-size:14px;">Riwayat Pergerakan</h3>
          ${history.length ? history.map(h => `
            <div style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:12px;">
              <div><strong>${escapeHtml(h.jenis_transaksi)}</strong> · <span class="tabular">${escapeHtml(h.tanggal)}</span></div>
              <div style="color:#475569;">${escapeHtml(lokLabel(h.lokator_asal))} → ${escapeHtml(lokLabel(h.lokator_tujuan))} (QTY: ${h.qty})</div>
            </div>`).join('') : '<p style="font-size:12px;color:#64748b;">Belum ada riwayat mutasi.</p>'}
        </div>
      </div>
    `);
    document.getElementById('mdl-edit-m').addEventListener('click', () => openMesinForm(m));
    document.getElementById('mdl-dup-m').addEventListener('click', () => openMesinForm(m, { isDuplicate: true }));
    document.getElementById('mdl-print-m').addEventListener('click', () => printMesinLabel(m));
    document.getElementById('mdl-dl-bar').addEventListener('click', () => {
      if (!m.sn_internal) { toast('SN Internal masih kosong.', 'warning'); return; }
      window.StrukEngine.downloadBarcodePng(m.sn_internal, 'Barcode_' + m.sn_internal, m.nama_indonesia || m.kode_barang);
    });
    const printBarBtn = document.getElementById('mdl-print-bar');
    if (printBarBtn) printBarBtn.addEventListener('click', () => printSnBarcode(m));
    const delBtn = document.getElementById('mdl-del-m');
    if (delBtn) delBtn.addEventListener('click', () => confirmDeleteMesin(m));
  }

  function suggestNextSnInternal(rawSn) {
    const sn = String(rawSn || '').trim().toUpperCase();
    if (!sn) return '';
    const used = new Set(state.mesin.map(x => String(x.sn_internal || '').trim().toUpperCase()).filter(Boolean));
    const match = sn.match(/^(.*?-)(\d+)$/);
    if (match) {
      const prefix = match[1];
      const padLen = match[2].length;
      let num = Number(match[2]) + 1;
      let candidate = prefix + String(num).padStart(padLen, '0');
      while (used.has(candidate)) {
        num++;
        candidate = prefix + String(num).padStart(padLen, '0');
      }
      return candidate;
    }
    let idx = 2;
    let candidate = `${sn}-${idx}`;
    while (used.has(candidate)) {
      idx++;
      candidate = `${sn}-${idx}`;
    }
    return candidate;
  }

  function openMesinForm(existing, opts) {
    const isDuplicate = !!(opts && opts.isDuplicate && existing);
    const isEdit = !!existing && !isDuplicate;
    const m = existing ? { ...existing } : {};
    if (isDuplicate) {
      m.id_mesin = '';
      m.sn_internal = suggestNextSnInternal(existing.sn_internal);
      if (existing.sn_original && String(existing.sn_original).trim().toUpperCase() === String(existing.sn_internal || '').trim().toUpperCase()) {
        m.sn_original = m.sn_internal;
      }
      if (!m.qty || Number(m.qty) < 1) m.qty = 1;
    }
    const showPrice = canSeePrices();
    let priceBcMode = existing ? (machineBcType(existing) || 'BC 2.3') : 'BC 2.3';
    const modalTitle = isDuplicate ? 'Duplikat Data Mesin' : (isEdit ? 'Edit Data Mesin' : I18N.t('tambahMesin'));
    const submitLabel = isDuplicate ? 'Simpan Duplikat' : I18N.t('simpan');
    openModal(modalTitle, `
      <form id="form-mesin">
        ${isDuplicate ? `
          <div class="notice-banner notice-info">
            <span>Menyalin dari <strong>${escapeHtml(existing.kode_barang)}</strong> (${escapeHtml(existing.sn_internal || '-')}). SN Internal otomatis disarankan baru; silakan sesuaikan sebelum menyimpan.</span>
          </div>` : ''}
        <div class="form-grid form-grid-2">
          <div class="field-group"><label for="fm-kode">${escapeHtml(I18N.t('kodeBarang'))} *</label><input id="fm-kode" type="text" required value="${escapeAttr(m.kode_barang || '')}"></div>
          <div class="field-group"><label for="fm-nama">${escapeHtml(I18N.t('namaBarang'))} *</label><input id="fm-nama" type="text" required value="${escapeAttr(m.nama_barang || '')}"></div>
          <div class="field-group"><label for="fm-nama-id">${escapeHtml(I18N.t('namaIndonesia'))}</label><input id="fm-nama-id" type="text" value="${escapeAttr(m.nama_indonesia || '')}"></div>
          <div class="field-group"><label for="fm-satuan">${escapeHtml(I18N.t('satuan'))}</label><input id="fm-satuan" type="text" value="${escapeAttr(m.satuan || 'Unit')}"></div>
          <div class="field-group"><label for="fm-sn-int">${escapeHtml(I18N.t('snInternal'))}</label><input id="fm-sn-int" type="text" value="${escapeAttr(m.sn_internal || '')}" placeholder="Contoh: INT-2026-001"></div>
          <div class="field-group"><label for="fm-sn-org">${escapeHtml(I18N.t('snOriginal'))}</label><input id="fm-sn-org" type="text" value="${escapeAttr(m.sn_original || '')}"></div>
        </div>
        <div id="fm-sn-preview-wrap" class="sn-barcode-preview" style="margin-bottom:12px;">
          ${m.sn_internal
            ? window.StrukEngine.code128Svg(m.sn_internal, 44, { showText: true, barWidth: 2 })
            : `<span style="font-size:12px;color:#64748b;">Ketik SN Internal untuk menampilkan pratinjau barcode Code128 otomatis.</span>`}
        </div>
        <div class="form-grid form-grid-2">
          <div class="field-group"><label for="fm-tipe">${escapeHtml(I18N.t('tipe'))}</label><input id="fm-tipe" type="text" value="${escapeAttr(m.tipe || '')}"></div>
          <div class="field-group"><label for="fm-merek">${escapeHtml(I18N.t('merek'))}</label><input id="fm-merek" type="text" value="${escapeAttr(m.merek || '')}"></div>
          <div class="field-group">
            <label for="fm-lok">${escapeHtml(I18N.t('lokator'))}</label>
            <select id="fm-lok">${state.lokator.map(l => `<option value="${escapeAttr(l.lokator_id)}" ${m.lokator_id === l.lokator_id ? 'selected' : ''}>${escapeHtml(I18N.lokatorName(l))}</option>`).join('')}</select>
          </div>
          <div class="field-group"><label for="fm-qty">${escapeHtml(I18N.t('qty'))}</label><input id="fm-qty" type="number" min="0" value="${escapeAttr(m.qty !== undefined ? m.qty : 1)}" ${isEdit ? 'disabled' : ''}></div>
          <div class="field-group">
            <label for="fm-bc">${escapeHtml(I18N.t('dokBc'))}</label>
            <input id="fm-bc" type="text" value="${escapeAttr(m.id_dokumen_bc || '')}">
          </div>
          <div class="field-group">
            <label for="fm-foto">Upload Foto Mesin (Kamera HP)</label>
            <input id="fm-foto" type="file" accept="image/*" capture="environment">
          </div>
        </div>
        ${showPrice ? `
          <div class="price-gate-box" style="margin-top:8px;">
            <div class="price-gate-head"><span>Input Harga</span><span class="pill pill-lock">${escapeHtml(I18N.t('ownerManagerOnly'))}</span></div>
            <div class="tabs" role="tablist" style="margin-bottom:12px;">
              <button type="button" role="tab" class="tab-btn ${priceBcMode === 'BC 2.3' ? 'active' : ''}" data-pbc="BC 2.3">BC 2.3 Import (USD &amp; IDR)</button>
              <button type="button" role="tab" class="tab-btn ${priceBcMode === 'BC 4.0' ? 'active' : ''}" data-pbc="BC 4.0">BC 4.0 Lokal (IDR)</button>
            </div>
            <div id="fm-price-bc23" class="form-grid form-grid-2" ${priceBcMode === 'BC 2.3' ? '' : 'hidden'}>
              <div class="field-group" style="margin:0;"><label for="fm-usd">Harga USD (BC 2.3 Import)</label><input id="fm-usd" type="text" inputmode="decimal" class="tabular" placeholder="Contoh: 50245,75" value="${escapeAttr(priceBcMode === 'BC 2.3' ? formatPriceInput(m.harga_usd) : '0')}"></div>
              <div class="field-group" style="margin:0;"><label for="fm-idr-23">Harga IDR (BC 2.3 Import)</label><input id="fm-idr-23" type="text" inputmode="decimal" class="tabular" placeholder="Contoh: 829494705,50" value="${escapeAttr(priceBcMode === 'BC 2.3' ? formatPriceInput(m.harga_idr) : '0')}"></div>
            </div>
            <div id="fm-price-bc40" class="form-grid" ${priceBcMode === 'BC 4.0' ? '' : 'hidden'}>
              <div class="field-group" style="margin:0;max-width:340px;"><label for="fm-idr-40">Harga IDR (BC 4.0 Lokal)</label><input id="fm-idr-40" type="text" inputmode="decimal" class="tabular" placeholder="Contoh: 15000000,50" value="${escapeAttr(priceBcMode === 'BC 4.0' ? formatPriceInput(m.harga_idr) : '0')}"></div>
            </div>
            <p style="margin:8px 0 0;font-size:12px;color:#475569;">Bisa memakai tanda koma (,) atau titik (.) untuk angka desimal.</p>
          </div>` : ''}
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
          <button type="button" class="btn btn-secondary" id="fm-cancel">${escapeHtml(I18N.t('batal'))}</button>
          <button type="submit" class="btn btn-primary">${escapeHtml(submitLabel)}</button>
        </div>
      </form>
    `);

    document.querySelectorAll('[data-pbc]').forEach(btn => {
      btn.addEventListener('click', () => {
        priceBcMode = btn.dataset.pbc;
        document.querySelectorAll('[data-pbc]').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('fm-price-bc23').hidden = priceBcMode !== 'BC 2.3';
        document.getElementById('fm-price-bc40').hidden = priceBcMode !== 'BC 4.0';
      });
    });

    document.getElementById('fm-cancel').addEventListener('click', closeModal);
    document.getElementById('fm-sn-int').addEventListener('input', e => {
      const val = e.target.value.trim().toUpperCase();
      const box = document.getElementById('fm-sn-preview-wrap');
      if (!box) return;
      box.innerHTML = val
        ? window.StrukEngine.code128Svg(val, 44, { showText: true, barWidth: 2 })
        : `<span style="font-size:12px;color:#64748b;">Ketik SN Internal untuk menampilkan pratinjau barcode Code128 otomatis.</span>`;
    });
    document.getElementById('form-mesin').addEventListener('submit', async e => {
      e.preventDefault();
      const formEl = e.currentTarget;
      const submitBtn = formEl.querySelector('button[type="submit"]');
      if (submitBtn && submitBtn.disabled) return;

      const origBtnText = submitBtn ? submitBtn.textContent : '';
      const setSaving = (busy, label) => {
        if (!submitBtn) return;
        submitBtn.disabled = busy;
        submitBtn.textContent = busy ? (label || 'Menyimpan...') : origBtnText;
      };

      const payload = {
        id_mesin: isEdit ? (m.id_mesin || '') : '',
        kode_barang: document.getElementById('fm-kode').value.trim().toUpperCase(),
        nama_barang: document.getElementById('fm-nama').value.trim(),
        nama_indonesia: document.getElementById('fm-nama-id').value.trim(),
        satuan: document.getElementById('fm-satuan').value.trim() || 'Unit',
        sn_internal: document.getElementById('fm-sn-int').value.trim().toUpperCase(),
        sn_original: document.getElementById('fm-sn-org').value.trim(),
        tipe: document.getElementById('fm-tipe').value.trim(),
        merek: document.getElementById('fm-merek').value.trim(),
        lokator_id: document.getElementById('fm-lok').value,
        qty: Number(document.getElementById('fm-qty').value) || 0,
        status_kondisi: isEdit ? (m.status_kondisi || 'Aktif') : 'Aktif',
        id_dokumen_bc: document.getElementById('fm-bc').value.trim(),
        foto_url: m.foto_url || ''
      };
      if (!isEdit && payload.lokator_id === 'LOK-SLO') payload.status_kondisi = 'Di Solo';
      if (isDuplicate && payload.sn_internal && state.mesin.some(x => String(x.sn_internal || '').trim().toUpperCase() === payload.sn_internal)) {
        toast('SN Internal sudah digunakan oleh mesin lain. Ubah agar unik.', 'error');
        return;
      }
      if (showPrice) {
        payload.mata_uang = priceBcMode;
        if (priceBcMode === 'BC 2.3') {
          const usdVal = parsePriceInput(document.getElementById('fm-usd').value);
          const idrVal = parsePriceInput(document.getElementById('fm-idr-23').value);
          if (isNaN(usdVal) || isNaN(idrVal)) {
            toast('Format harga USD/IDR tidak valid. Gunakan angka dan koma/titik desimal.', 'error');
            return;
          }
          payload.harga_usd = usdVal;
          payload.harga_idr = idrVal;
        } else {
          const idrVal = parsePriceInput(document.getElementById('fm-idr-40').value);
          if (isNaN(idrVal)) {
            toast('Format harga IDR tidak valid. Gunakan angka dan koma/titik desimal.', 'error');
            return;
          }
          payload.harga_usd = 0;
          payload.harga_idr = idrVal;
        }
      }

      try {
        const fileInp = document.getElementById('fm-foto');
        const photoFile = (fileInp && fileInp.files && fileInp.files[0]) ? fileInp.files[0] : null;

        if (state.preview) {
          if (photoFile) {
            setSaving(true, 'Mengompres foto...');
            payload.foto_url = await compressImage(photoFile);
          }
          if (isEdit) {
            Object.assign(existing, payload);
          } else {
            state.mesin.push({ ...payload, id_mesin: 'MSN-' + Date.now() });
          }
          toast('Data mesin tersimpan (pratinjau).', 'success');
          closeModal();
          renderCurrentRoutePreserveScroll();
          return;
        }

        // Optimistic UI: tutup modal & perbarui tampilan seketika (0ms delay), sinkronkan ke server di latar belakang.
        const tempId = isEdit ? payload.id_mesin : ('TMP-' + Date.now());
        const prevIdx = isEdit ? state.mesin.findIndex(x => x.id_mesin === tempId) : -1;
        const prevRow = prevIdx >= 0 ? { ...state.mesin[prevIdx] } : null;

        const optimisticRow = {
          ...(isEdit ? existing : {}),
          ...payload,
          id_mesin: tempId,
          nama_indonesia: payload.nama_indonesia || payload.nama_barang,
          qr_value: 'WMS:' + payload.kode_barang + ':' + payload.sn_internal,
          updated_at: new Date().toISOString(),
          updated_by: (state.user && state.user.username) || ''
        };

        if (isEdit) {
          if (prevIdx >= 0) state.mesin[prevIdx] = optimisticRow;
        } else {
          // Taruh di urutan paling bawah agar sama persis dengan urutan baris Google Sheets.
          state.mesin.push(optimisticRow);
        }

        if (!photoFile) persistSwrState();
        closeModal();
        renderCurrentRoutePreserveScroll();
        toast(photoFile ? 'Mengunggah foto & menyimpan...' : 'Menyimpan ke server...', 'info');

        (async () => {
          try {
            if (photoFile) {
              const compressed = await compressImage(photoFile);
              const up = await API.call('uploadFoto', { base64: compressed, kategori: 'Foto_Mesin', filename: photoFile.name });
              if (!up.success) {
                throw new Error(up.message || 'Gagal mengunggah foto.');
              }
              payload.foto_url = up.data.url;
            }
            const res = await API.call('saveMesin', payload);
            if (!res.success) {
              throw new Error(res.message || 'Gagal menyimpan data mesin.');
            }
            const realId = (res.data && res.data.id_mesin) || tempId;
            const curIdx = state.mesin.findIndex(x => x.id_mesin === tempId);
            if (curIdx >= 0) {
              state.mesin[curIdx] = {
                ...state.mesin[curIdx],
                id_mesin: realId,
                foto_url: payload.foto_url
              };
            }
            if (realId !== tempId) {
              document.querySelectorAll(`[data-detail="${CSS.escape ? CSS.escape(tempId) : tempId}"]`).forEach(el => {
                el.dataset.detail = realId;
              });
            }
            persistSwrState();
            if (photoFile && document.getElementById('modal-root').hidden) {
              renderCurrentRoutePreserveScroll();
            }
            toast(res.message || 'Data mesin tersimpan.', 'success');
          } catch (bgErr) {
            const curIdx = state.mesin.findIndex(x => x.id_mesin === tempId);
            if (isEdit && prevRow) {
              if (curIdx >= 0) state.mesin[curIdx] = prevRow;
            } else if (curIdx >= 0) {
              state.mesin.splice(curIdx, 1);
            }
            persistSwrState();
            if (document.getElementById('modal-root').hidden) {
              renderCurrentRoutePreserveScroll();
            }
            toast('Gagal menyimpan: ' + ((bgErr && bgErr.message) || 'Periksa koneksi internet.'), 'error');
          }
        })();
      } catch (err) {
        toast('Terjadi kendala saat menyimpan: ' + ((err && err.message) || 'Coba ulangi.'), 'error');
      } finally {
        setSaving(false);
      }
    });
  }

  function formatCurrency(amount, curr) {
    const n = Number(amount) || 0;
    const c = String(curr || 'IDR').toUpperCase();
    const sym = c === 'USD' ? '$' : c === 'RMB' ? '¥' : 'Rp ';
    const loc = c === 'USD' ? 'en-US' : 'id-ID';
    return sym + n.toLocaleString(loc, { minimumFractionDigits: 0, maximumFractionDigits: 4 });
  }

  function allProduksiLokatorNames() {
    const uniq = [];
    const fromMaster = state.produksiLokator.map(x => String(x.nama_lokator || '').trim()).filter(Boolean);
    const fromPl = state.produksiPl.map(x => String(x.lokator || '').trim()).filter(Boolean);
    [...fromMaster, ...fromPl].forEach(n => {
      if (n && !uniq.some(x => x.toLowerCase() === n.toLowerCase())) uniq.push(n);
    });
    return uniq.sort((a, b) => a.localeCompare(b));
  }

  function filteredProduksiPl() {
    const q = state.filters.prodQ.trim().toLowerCase();
    return state.produksiPl.filter(pl => {
      if (state.filters.prodSumber && pl.sumber !== state.filters.prodSumber) return false;
      if (state.filters.prodJenis && pl.jenis_inventori !== state.filters.prodJenis) return false;
      if (state.filters.prodLok && String(pl.lokator || '').trim().toLowerCase() !== state.filters.prodLok.toLowerCase()) return false;
      if (state.filters.prodCurr && String(pl.mata_uang || '').toUpperCase() !== state.filters.prodCurr) return false;
      if (!q) return true;
      const items = state.produksiItem.filter(it => it.id_pl === pl.id_pl);
      const itemHay = items.map(it => [it.kode_barang, it.nama_barang, it.nama_barang_zh].join(' ')).join(' ');
      const hay = [pl.no_packing_list, pl.no_container_truck, pl.supplier, pl.lokator, pl.sumber, pl.jenis_inventori, itemHay].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function renderProduksiResultsHtml(list, showPrice) {
    if (!list.length) {
      return `
        <div class="empty-state">
          <h3>${escapeHtml(state.produksiPl.length ? I18N.t('filterEmptyTitle') : I18N.t('emptyProdTitle'))}</h3>
          <p>${escapeHtml(state.produksiPl.length ? I18N.t('filterEmptyDesc') : I18N.t('emptyProdDesc'))}</p>
          <button type="button" class="btn btn-primary" id="btn-prod-empty-add">${escapeHtml(I18N.t('tambahPl'))}</button>
        </div>
      `;
    }
    const isMobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
    if (isMobile) {
      return `
        <div class="mobile-cards">
          ${list.map((pl, idx) => {
            const countItems = state.produksiItem.filter(it => it.id_pl === pl.id_pl).length || Number(pl.jumlah_item) || 0;
            const totalQty = Number(pl.total_qty) || 0;
            return `
              <div class="m-card">
                <div class="m-card-top">
                  <div class="m-card-info">
                    <div class="m-card-title"><span class="tabular" style="color:#64748b;">#${idx + 1}</span> · ${escapeHtml(pl.no_packing_list)}</div>
                    <div class="m-card-sub">${escapeHtml(pl.tanggal_pl || '-')} · ${escapeHtml(pl.no_container_truck || '-')}</div>
                    <div class="m-card-sub">${escapeHtml(pl.supplier || '-')} · ${escapeHtml(pl.lokator || '-')} · ${escapeHtml(pl.jenis_inventori === 'Storable Product' ? I18N.t('optStorable') : I18N.t('optConsumables'))}</div>
                    ${showPrice ? `<div class="m-card-sub"><strong>${escapeHtml(formatCurrency(pl.total_harga, pl.mata_uang))}</strong></div>` : ''}
                  </div>
                  <span class="pill ${pl.sumber === 'Import' ? 'pill-bc23' : 'pill-bc40'}">${escapeHtml(pl.sumber || '-')}</span>
                </div>
                <div class="m-card-meta">
                  <span class="tabular" style="font-size:12px;">${countItems} item · QTY: <strong>${totalQty}</strong></span>
                  <button type="button" class="btn btn-secondary btn-sm" data-pl-detail="${escapeAttr(pl.id_pl)}">Detail</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
    return `
      <div class="desktop-only-table table-wrap">
        <table>
          <thead>
            <tr>
              <th>No</th>
              <th>${escapeHtml(I18N.t('noPl'))}</th>
              <th>${escapeHtml(I18N.t('tglPl'))}</th>
              <th>${escapeHtml(I18N.t('noContainer'))}</th>
              <th>${escapeHtml(I18N.t('sumberLabel'))}</th>
              <th>${escapeHtml(I18N.t('supplierLabel'))}</th>
              <th>${escapeHtml(I18N.t('lokator'))}</th>
              <th>${escapeHtml(I18N.t('jenisInvProd'))}</th>
              <th>${escapeHtml(I18N.t('itemQtyLabel'))}</th>
              <th>${escapeHtml(I18N.t('status'))}</th>
              ${showPrice ? `<th>${escapeHtml(I18N.t('totalFinal'))}</th>` : ''}
              <th>${escapeHtml(I18N.t('aksi'))}</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((pl, idx) => {
              const countItems = state.produksiItem.filter(it => it.id_pl === pl.id_pl).length || Number(pl.jumlah_item) || 0;
              return `
                <tr>
                  <td class="tabular" style="width:42px;color:#64748b;font-weight:600;">${idx + 1}</td>
                  <td class="tabular"><strong style="color:#2563eb;">${escapeHtml(pl.no_packing_list)}</strong></td>
                  <td class="tabular">${escapeHtml(pl.tanggal_pl || '-')}</td>
                  <td class="tabular">${escapeHtml(pl.no_container_truck || '-')}</td>
                  <td><span class="pill ${pl.sumber === 'Import' ? 'pill-bc23' : 'pill-bc40'}">${escapeHtml(pl.sumber === 'Import' ? I18N.t('optImport') : I18N.t('optLokal'))}</span></td>
                  <td>${escapeHtml(pl.supplier || '-')}</td>
                  <td>${escapeHtml(pl.lokator || '-')}</td>
                  <td><span class="pill ${pl.jenis_inventori === 'Storable Product' ? 'pill-aktif' : 'pill-solo'}">${escapeHtml(pl.jenis_inventori === 'Storable Product' ? I18N.t('optStorable') : I18N.t('optConsumables'))}</span></td>
                  <td class="tabular"><strong>${countItems}</strong> / <strong>${escapeHtml(pl.total_qty || 0)}</strong></td>
                  <td>${statusPill(pl.status_pl || 'Aktif')}</td>
                  ${showPrice ? `<td class="tabular"><span class="pill pill-nonaktif" style="margin-right:4px;font-size:10px;">${escapeHtml(pl.mata_uang || 'IDR')}</span><strong>${escapeHtml(formatCurrency(pl.total_harga, pl.mata_uang))}</strong></td>` : ''}
                  <td><button type="button" class="btn btn-secondary btn-sm" data-pl-detail="${escapeAttr(pl.id_pl)}">${escapeHtml(I18N.t('detailBtn'))}</button></td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderProduksi(main) {
    let activeTab = state.filters.prodTab || 'invoice';
    if (activeTab === 'keluar' || activeTab === 'kembali') {
      state.filters.prodTrxMode = activeTab;
      activeTab = 'transaksi';
      state.filters.prodTab = 'transaksi';
    }
    const scrapItemsCount = state.produksiItem.filter(it => it.status_item === 'Scrap').length;
    const prodTabsHtml = invMainSwitcherHtml('produksi') + `
      <div class="tabs" role="tablist" style="margin-bottom:14px;">
        <button type="button" role="tab" class="tab-btn ${activeTab === 'invoice' ? 'active' : ''}" data-pt="invoice">${escapeHtml(I18N.t('prodTabInvoice'))}</button>
        <button type="button" role="tab" class="tab-btn tab-danger ${activeTab === 'scrap' ? 'active' : ''}" data-pt="scrap">${escapeHtml(I18N.t('prodTabScrap'))} (${scrapItemsCount})</button>
        <button type="button" role="tab" class="tab-btn tab-amber ${activeTab === 'transaksi' ? 'active' : ''}" data-pt="transaksi">${escapeHtml(I18N.t('prodTabTrx'))}</button>
        <button type="button" role="tab" class="tab-btn ${activeTab === 'riwayat' ? 'active' : ''}" data-pt="riwayat">${escapeHtml(I18N.t('prodTabRiwayat'))}</button>
      </div>
    `;

    if (activeTab === 'scrap') {
      renderProduksiScrapGudang(main, prodTabsHtml);
      bindInvMainSwitcher(main);
      return;
    }
    if (activeTab === 'transaksi') {
      const mode = state.filters.prodTrxMode === 'kembali' ? 'kembali' : 'keluar';
      const modeSelector = `
        <div class="card" style="max-width:780px;margin-bottom:12px;padding:12px 14px;">
          <div class="field-group" style="margin:0;">
            <label for="pt-mode-sel">${escapeHtml(I18N.t('jenisProsesProdLabel'))}</label>
            <select id="pt-mode-sel">
              <option value="keluar" ${mode === 'keluar' ? 'selected' : ''}>${escapeHtml(I18N.t('prodTabKeluar'))}</option>
              <option value="kembali" ${mode === 'kembali' ? 'selected' : ''}>${escapeHtml(I18N.t('prodTabKembali'))}</option>
            </select>
          </div>
        </div>
      `;
      if (mode === 'kembali') renderProduksiKembali(main, prodTabsHtml + modeSelector);
      else renderProduksiKeluar(main, prodTabsHtml + modeSelector);
      bindInvMainSwitcher(main);
      const modeSel = document.getElementById('pt-mode-sel');
      if (modeSel) {
        modeSel.addEventListener('change', () => {
          state.filters.prodTrxMode = modeSel.value;
          renderProduksi(main);
        });
      }
      return;
    }
    if (activeTab === 'riwayat') {
      renderProduksiRiwayat(main, prodTabsHtml);
      bindInvMainSwitcher(main);
      return;
    }

    const list = filteredProduksiPl().filter(pl => pl.status_pl !== 'Scrap');
    const showPrice = canSeePrices();
    main.innerHTML = `
      <div class="inv-sticky-bar">
        <div class="page-header">
          <div>
            <h1 class="page-title">${escapeHtml(I18N.t('navProduksi'))}</h1>
            <p class="page-desc">${escapeHtml(I18N.t('prodDesc'))}</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-secondary" id="btn-prod-csv">${escapeHtml(I18N.t('exportCsv'))}</button>
            <button type="button" class="btn btn-primary" id="btn-add-pl">${escapeHtml(I18N.t('tambahPl'))}</button>
          </div>
        </div>

        ${prodTabsHtml}

        <section class="card">
          <div class="form-grid ${showPrice ? 'form-grid-5' : 'form-grid-4'}">
            <div class="field-group" style="margin:0;">
              <label for="prod-q">${escapeHtml(I18N.t('cari'))}</label>
              <input id="prod-q" type="search" value="${escapeAttr(state.filters.prodQ)}" placeholder="${escapeAttr(I18N.t('prodSearchPlaceholder'))}">
            </div>
            <div class="field-group" style="margin:0;">
              <label for="prod-lok">${escapeHtml(I18N.t('lokator'))}</label>
              <select id="prod-lok">
                <option value="">${escapeHtml(I18N.t('optAllLokProd'))}</option>
                ${allProduksiLokatorNames().map(n => `<option value="${escapeAttr(n)}" ${state.filters.prodLok === n ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}
              </select>
            </div>
            <div class="field-group" style="margin:0;">
              <label for="prod-sumber">${escapeHtml(I18N.t('sumberLabel'))}</label>
              <select id="prod-sumber">
                <option value="">${escapeHtml(I18N.t('optAllSumber'))}</option>
                <option value="Import" ${state.filters.prodSumber === 'Import' ? 'selected' : ''}>${escapeHtml(I18N.t('optImport'))}</option>
                <option value="Lokal" ${state.filters.prodSumber === 'Lokal' ? 'selected' : ''}>${escapeHtml(I18N.t('optLokal'))}</option>
              </select>
            </div>
            <div class="field-group" style="margin:0;">
              <label for="prod-jenis">${escapeHtml(I18N.t('jenisInvProd'))}</label>
              <select id="prod-jenis">
                <option value="">${escapeHtml(I18N.t('optAllJenis'))}</option>
                <option value="Storable Product" ${state.filters.prodJenis === 'Storable Product' ? 'selected' : ''}>${escapeHtml(I18N.t('optStorable'))}</option>
                <option value="Consumables Product" ${state.filters.prodJenis === 'Consumables Product' ? 'selected' : ''}>${escapeHtml(I18N.t('optConsumables'))}</option>
              </select>
            </div>
            ${showPrice ? `
              <div class="field-group" style="margin:0;">
                <label for="prod-curr">${escapeHtml(I18N.t('mataUangLabel'))}</label>
                <select id="prod-curr">
                  <option value="">${escapeHtml(I18N.t('optAllCurr'))}</option>
                  <option value="IDR" ${state.filters.prodCurr === 'IDR' ? 'selected' : ''}>IDR</option>
                  <option value="USD" ${state.filters.prodCurr === 'USD' ? 'selected' : ''}>USD</option>
                  <option value="RMB" ${state.filters.prodCurr === 'RMB' ? 'selected' : ''}>RMB</option>
                </select>
              </div>` : ''}
          </div>
          <div class="filter-footer">
            <span class="filter-count tabular" id="prod-count">${escapeHtml(I18N.t('showingInvoice').replace('{n}', list.length).replace('{t}', state.produksiPl.length))}</span>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-prod-reset">${escapeHtml(I18N.t('resetFilter'))}</button>
          </div>
        </section>
      </div>

      <div id="prod-results">${renderProduksiResultsHtml(list, showPrice)}</div>
    `;

    const resultsEl = document.getElementById('prod-results');
    const countEl = document.getElementById('prod-count');

    const bindActions = () => {
      const addEmpty = document.getElementById('btn-prod-empty-add');
      if (addEmpty) addEmpty.addEventListener('click', () => openProduksiForm());
      if (!resultsEl) return;
      resultsEl.querySelectorAll('[data-pl-detail]').forEach(btn => btn.addEventListener('click', () => {
        const pl = state.produksiPl.find(x => x.id_pl === btn.dataset.plDetail);
        if (pl) openProduksiDetail(pl);
      }));
    };

    const refresh = () => {
      const next = filteredProduksiPl();
      if (countEl) countEl.textContent = I18N.t('showingInvoice').replace('{n}', next.length).replace('{t}', state.produksiPl.length);
      if (resultsEl) resultsEl.innerHTML = renderProduksiResultsHtml(next, showPrice);
      bindActions();
    };

    let _qt = null;
    document.getElementById('prod-q').addEventListener('input', e => {
      state.filters.prodQ = e.target.value;
      clearTimeout(_qt);
      _qt = setTimeout(refresh, 180);
    });
    document.getElementById('prod-lok').addEventListener('change', e => { state.filters.prodLok = e.target.value; refresh(); });
    document.getElementById('prod-sumber').addEventListener('change', e => { state.filters.prodSumber = e.target.value; refresh(); });
    document.getElementById('prod-jenis').addEventListener('change', e => { state.filters.prodJenis = e.target.value; refresh(); });
    const currEl = document.getElementById('prod-curr');
    if (currEl) currEl.addEventListener('change', e => { state.filters.prodCurr = e.target.value; refresh(); });
    document.getElementById('btn-prod-reset').addEventListener('click', () => {
      state.filters.prodQ = ''; state.filters.prodLok = ''; state.filters.prodSumber = ''; state.filters.prodJenis = ''; state.filters.prodCurr = '';
      document.getElementById('prod-q').value = '';
      document.getElementById('prod-lok').value = '';
      document.getElementById('prod-sumber').value = '';
      document.getElementById('prod-jenis').value = '';
      if (currEl) currEl.value = '';
      refresh();
    });
    main.querySelectorAll('[data-pt]').forEach(btn => btn.addEventListener('click', () => {
      state.filters.prodTab = btn.dataset.pt;
      renderProduksi(main);
    }));
    document.getElementById('btn-add-pl').addEventListener('click', () => openProduksiForm());
    document.getElementById('btn-prod-csv').addEventListener('click', exportProduksiCsv);
    bindInvMainSwitcher(main);
    bindActions();
  }

  function renderProduksiScrapGudang(main, prodTabsHtml) {
    const scrapItems = state.produksiItem.filter(it => it.status_item === 'Scrap');
    const rows = scrapItems.map((it, idx) => {
      const pl = state.produksiPl.find(p => p.id_pl === it.id_pl);
      return `
        <tr>
          <td class="tabular">${idx + 1}</td>
          <td class="tabular"><strong style="color:#2563eb;">${escapeHtml(pl ? pl.no_packing_list : '-')}</strong></td>
          <td class="tabular"><strong>${escapeHtml(it.kode_barang || '-')}</strong></td>
          <td><div><strong>${escapeHtml(it.nama_barang || '-')}</strong></div>${it.nama_barang_zh ? `<div style="font-size:11px;color:#475569;">${escapeHtml(it.nama_barang_zh)}</div>` : ''}</td>
          <td class="tabular"><strong>${escapeHtml(it.scrap_qty || it.qty || 0)}</strong></td>
          <td class="tabular">${escapeHtml(it.scrap_tanggal || '-')}</td>
          <td>${escapeHtml(it.scrap_alasan || '-')}</td>
          <td>${statusPill('Scrap')}</td>
          <td>${pl ? `<button type="button" class="btn btn-secondary btn-sm" data-sc-detail="${escapeAttr(pl.id_pl)}">${escapeHtml(I18N.t('detailBtn'))}</button>` : '-'}</td>
        </tr>
      `;
    }).join('');

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('prodTabScrap'))}</h1>
          <p class="page-desc">${escapeHtml(I18N.t('navProduksi'))} · SCRAP</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="btn-scrap-csv">${escapeHtml(I18N.t('exportCsv'))}</button>
        </div>
      </div>
      ${prodTabsHtml}
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>No</th>
              <th>${escapeHtml(I18N.t('noPl'))}</th>
              <th>${escapeHtml(I18N.t('kodeBarang'))}</th>
              <th>${escapeHtml(I18N.t('namaBarang'))}</th>
              <th>${escapeHtml(I18N.t('qtyRusak'))}</th>
              <th>${escapeHtml(I18N.t('tglPengembalian'))}</th>
              <th>${escapeHtml(I18N.t('alasanRusak'))}</th>
              <th>${escapeHtml(I18N.t('status'))}</th>
              <th>${escapeHtml(I18N.t('aksi'))}</th>
            </tr>
          </thead>
          <tbody>${rows || `<tr><td colspan="9">Belum ada barang di Gudang SCRAP.</td></tr>`}</tbody>
        </table>
      </div>
    `;
    main.querySelectorAll('[data-pt]').forEach(btn => btn.addEventListener('click', () => {
      state.filters.prodTab = btn.dataset.pt;
      renderProduksi(main);
    }));
    main.querySelectorAll('[data-sc-detail]').forEach(btn => btn.addEventListener('click', () => {
      const pl = state.produksiPl.find(x => x.id_pl === btn.dataset.scDetail);
      if (pl) openProduksiDetail(pl);
    }));
    document.getElementById('btn-scrap-csv').addEventListener('click', () => {
      if (!scrapItems.length) { toast('Belum ada data di Gudang SCRAP.', 'warning'); return; }
      const header = ['No', 'No Invoice', 'Kode Barang', 'Nama Barang', 'Nama Mandarin', 'QTY Scrap', 'Tanggal Scrap', 'Alasan'];
      const out = [header];
      scrapItems.forEach((it, i) => {
        const pl = state.produksiPl.find(p => p.id_pl === it.id_pl);
        out.push([i + 1, pl ? pl.no_packing_list : '', it.kode_barang || '', it.nama_barang || '', it.nama_barang_zh || '', it.scrap_qty || it.qty || 0, it.scrap_tanggal || '', it.scrap_alasan || '']);
      });
      const csv = '\uFEFF' + out.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `WMS_Gudang_SCRAP_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast('CSV Gudang SCRAP diunduh.', 'success');
    });
  }

  function produksiItemEntries(mode) {
    const out = [];
    state.produksiItem.forEach(it => {
      const pl = state.produksiPl.find(p => p.id_pl === it.id_pl);
      if (!pl) return;
      if (mode === 'keluar' && it.status_item === 'Scrap') return;
      if (mode === 'keluar' && pl.jenis_inventori === 'Consumables Product' && it.status_item === 'Habis Dipakai') return;
      const jenisTag = pl.jenis_inventori === 'Consumables Product' ? 'Consumables' : 'Storable';
      const statusTxt = I18N.statusLabel(it.status_item || 'Aktif');
      const label = `${pl.no_packing_list} · ${it.kode_barang} · ${it.nama_barang} [${jenisTag} · QTY: ${it.qty || 0} · ${statusTxt}]`;
      out.push({
        value: it.id_pl + '||' + it.id_item,
        idPl: it.id_pl,
        idItem: it.id_item,
        jenis: pl.jenis_inventori,
        qty: it.qty || 1,
        label,
        searchHay: label.toLowerCase() + ' ' + String(it.nama_barang_zh || '').toLowerCase()
      });
    });
    return out;
  }

  function renderProduksiKeluar(main, prodTabsHtml) {
    const entries = produksiItemEntries('keluar');
    const datalistOpts = entries.map(en => `<option value="${escapeAttr(en.label)}"></option>`).join('');
    const selectOpts = entries.map(en => `<option value="${escapeAttr(en.value)}" data-jenis="${escapeAttr(en.jenis)}" data-qty="${escapeAttr(en.qty)}">${escapeHtml(en.label)}</option>`).join('');
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navProduksi'))}</h1>
          <p class="page-desc">${escapeHtml(I18N.t('prodTabKeluar'))}</p>
        </div>
      </div>
      ${prodTabsHtml}
      <section class="card" style="max-width:780px;">
        <form id="form-prod-keluar">
          <div class="form-grid form-grid-2">
            <div class="field-group" style="grid-column:1 / -1;">
              <label for="pk-search">${escapeHtml(I18N.t('pilihInvoiceBarang'))}</label>
              <input id="pk-search" type="search" list="pk-item-list" placeholder="${escapeAttr(I18N.t('searchBarangPlaceholder'))}" autocomplete="off" style="margin-bottom:6px;">
              <datalist id="pk-item-list">${datalistOpts}</datalist>
              <select id="pk-item" required>
                <option value="">-- Pilih --</option>
                ${selectOpts}
              </select>
            </div>
            <div class="field-group">
              <label for="pk-tgl">${escapeHtml(I18N.t('trxTglLabel'))} *</label>
              <input id="pk-tgl" type="date" required value="${new Date().toISOString().slice(0, 10)}">
            </div>
            <div class="field-group">
              <label for="pk-qty">${escapeHtml(I18N.t('qty'))} *</label>
              <input id="pk-qty" type="text" inputmode="decimal" class="tabular" required value="1">
            </div>
          </div>
          <div id="pk-type-hint" class="notice-banner notice-info" hidden></div>
          <div id="pk-storable-fields" class="form-grid form-grid-3" style="margin-bottom:12px;">
            <div class="field-group" style="margin:0;">
              <label for="pk-pemakai" id="pk-pemakai-lbl">${escapeHtml(I18N.t('pemakaiLabel'))}</label>
              <input id="pk-pemakai" type="text">
            </div>
            <div class="field-group" style="margin:0;">
              <label for="pk-lane">${escapeHtml(I18N.t('laneLabel'))}</label>
              <input id="pk-lane" type="text" list="pk-lane-list">
              <datalist id="pk-lane-list">
                ${state.lokator.map(l => `<option value="${escapeAttr(l.nama_lokator)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="field-group" style="margin:0;">
              <label for="pk-mesin">${escapeHtml(I18N.t('mesinLabel'))}</label>
              <input id="pk-mesin" type="search" list="pk-mesin-list" placeholder="${escapeAttr(I18N.t('dataProduksiPlaceholder'))}" autocomplete="off">
              <datalist id="pk-mesin-list">
                ${state.produksiItem.map(it => {
                  const pl = state.produksiPl.find(p => p.id_pl === it.id_pl);
                  const val = [it.kode_barang, it.nama_barang, pl ? pl.no_packing_list : ''].filter(Boolean).join(' · ');
                  return `<option value="${escapeAttr(val)}"></option>`;
                }).join('')}
              </datalist>
            </div>
          </div>
          <div class="field-group">
            <label for="pk-ket">${escapeHtml(I18N.t('trxKetLabel'))}</label>
            <textarea id="pk-ket"></textarea>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="submit" class="btn btn-primary" id="pk-submit">${escapeHtml(I18N.t('simpan'))}</button>
          </div>
        </form>
      </section>
    `;
    main.querySelectorAll('[data-pt]').forEach(btn => btn.addEventListener('click', () => {
      state.filters.prodTab = btn.dataset.pt;
      renderProduksi(main);
    }));

    const searchInp = document.getElementById('pk-search');
    const itemSel = document.getElementById('pk-item');
    const qtyInp = document.getElementById('pk-qty');
    const hintEl = document.getElementById('pk-type-hint');
    const pemakaiInp = document.getElementById('pk-pemakai');
    const pemakaiLbl = document.getElementById('pk-pemakai-lbl');

    const syncType = () => {
      const opt = itemSel.options[itemSel.selectedIndex];
      if (!opt || !opt.value) {
        hintEl.hidden = true;
        pemakaiInp.required = false;
        pemakaiLbl.textContent = I18N.t('pemakaiLabel');
        return;
      }
      if (opt.dataset.qty) qtyInp.value = opt.dataset.qty;
      const isCons = opt.dataset.jenis === 'Consumables Product';
      hintEl.hidden = false;
      hintEl.innerHTML = `<span>${escapeHtml(isCons ? I18N.t('consumableHint') : I18N.t('storableHint'))}</span>`;
      pemakaiInp.required = !isCons;
      pemakaiLbl.textContent = I18N.t('pemakaiLabel') + (isCons ? '' : ' *');
    };

    searchInp.addEventListener('input', () => {
      const q = searchInp.value.trim().toLowerCase();
      const exact = entries.find(en => en.label.toLowerCase() === q);
      const filtered = q ? entries.filter(en => en.searchHay.includes(q)) : entries;
      itemSel.innerHTML = `<option value="">-- Pilih (${filtered.length}) --</option>` +
        filtered.map(en => `<option value="${escapeAttr(en.value)}" data-jenis="${escapeAttr(en.jenis)}" data-qty="${escapeAttr(en.qty)}">${escapeHtml(en.label)}</option>`).join('');
      if (exact) {
        itemSel.value = exact.value;
        syncType();
      } else if (filtered.length === 1) {
        itemSel.value = filtered[0].value;
        syncType();
      }
    });
    itemSel.addEventListener('change', syncType);

    document.getElementById('form-prod-keluar').addEventListener('submit', async e => {
      e.preventDefault();
      if (!itemSel.value) { toast('Pilih barang terlebih dahulu.', 'error'); return; }
      const [idPl, idItem] = itemSel.value.split('||');
      const opt = itemSel.options[itemSel.selectedIndex];
      const isCons = opt && opt.dataset.jenis === 'Consumables Product';
      const pemakai = pemakaiInp.value.trim();
      if (!isCons && !pemakai) { toast('Nama pemakai wajib diisi untuk barang Storable Product.', 'error'); return; }
      const payload = {
        jenis_proses: 'Ke Produksi',
        id_pl: idPl,
        id_item: idItem,
        tanggal: document.getElementById('pk-tgl').value,
        qty: parsePriceInput(qtyInp.value) || 1,
        pemakai,
        lane: document.getElementById('pk-lane').value.trim(),
        mesin: document.getElementById('pk-mesin').value.trim(),
        keterangan: document.getElementById('pk-ket').value.trim()
      };
      const btn = document.getElementById('pk-submit');
      btn.disabled = true;
      try {
        if (state.preview) {
          const it = state.produksiItem.find(x => x.id_item === idItem);
          const pl = state.produksiPl.find(x => x.id_pl === idPl);
          if (it) it.status_item = isCons ? 'Habis Dipakai' : 'Dipakai Produksi';
          if (pl) pl.status_pl = isCons ? 'Habis Dipakai' : 'Dipakai Produksi';
          state.produksiTrx.unshift({ id_ptrx: 'PTRX-' + Date.now(), no_invoice: pl ? pl.no_packing_list : '', kode_barang: it ? it.kode_barang : '', nama_barang: it ? it.nama_barang : '', jenis_inventori: pl ? pl.jenis_inventori : '', gudang_tujuan: 'Produksi', ...payload });
          toast('Diproses ke produksi (pratinjau).', 'success');
          renderProduksi(main);
          return;
        }
        const res = await API.call('saveProduksiTrx', payload);
        if (!res.success) { toast(res.message || 'Gagal memproses ke produksi.', 'error'); return; }
        const it = state.produksiItem.find(x => x.id_item === idItem);
        const pl = state.produksiPl.find(x => x.id_pl === idPl);
        if (it && res.data) it.status_item = res.data.status_item;
        if (pl && res.data) pl.status_pl = res.data.status_pl;
        if (res.data && res.data.trx) state.produksiTrx.unshift(res.data.trx);
        persistSwrState();
        toast(res.message || 'Berhasil diproses ke produksi.', 'success');
        renderProduksi(main);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function renderProduksiKembali(main, prodTabsHtml) {
    const entries = produksiItemEntries('kembali');
    const datalistOpts = entries.map(en => `<option value="${escapeAttr(en.label)}"></option>`).join('');
    const selectOpts = entries.map(en => `<option value="${escapeAttr(en.value)}" data-jenis="${escapeAttr(en.jenis)}" data-qty="${escapeAttr(en.qty)}">${escapeHtml(en.label)}</option>`).join('');
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navProduksi'))}</h1>
          <p class="page-desc">${escapeHtml(I18N.t('prodTabKembali'))}</p>
        </div>
      </div>
      ${prodTabsHtml}
      <section class="card" style="max-width:780px;">
        <form id="form-prod-kembali">
          <div class="form-grid form-grid-2">
            <div class="field-group" style="grid-column:1 / -1;">
              <label for="pr-search">${escapeHtml(I18N.t('pilihInvoiceBarang'))}</label>
              <input id="pr-search" type="search" list="pr-item-list" placeholder="${escapeAttr(I18N.t('searchBarangPlaceholder'))}" autocomplete="off" style="margin-bottom:6px;">
              <datalist id="pr-item-list">${datalistOpts}</datalist>
              <select id="pr-item" required>
                <option value="">-- Pilih --</option>
                ${selectOpts}
              </select>
            </div>
            <div class="field-group">
              <label for="pr-kondisi">${escapeHtml(I18N.t('kondisiKembaliLabel'))}</label>
              <select id="pr-kondisi" required>
                <option value="Rusak">${escapeHtml(I18N.t('kondisiRusak'))}</option>
                <option value="Reject">${escapeHtml(I18N.t('kondisiReject'))}</option>
                <option value="Kelebihan">${escapeHtml(I18N.t('kondisiKelebihan'))}</option>
              </select>
            </div>
            <div class="field-group">
              <label for="pr-tgl">${escapeHtml(I18N.t('tglPengembalian'))} *</label>
              <input id="pr-tgl" type="date" required value="${new Date().toISOString().slice(0, 10)}">
            </div>
            <div class="field-group">
              <label for="pr-qty">${escapeHtml(I18N.t('qty'))} *</label>
              <input id="pr-qty" type="text" inputmode="decimal" class="tabular" required value="1">
            </div>
          </div>
          <div class="form-grid form-grid-3" style="margin-bottom:12px;">
            <div class="field-group" style="margin:0;">
              <label for="pr-pemakai">${escapeHtml(I18N.t('pemakaiLabel'))}</label>
              <input id="pr-pemakai" type="text">
            </div>
            <div class="field-group" style="margin:0;">
              <label for="pr-lane">${escapeHtml(I18N.t('laneLabel'))}</label>
              <input id="pr-lane" type="text" list="pr-lane-list">
              <datalist id="pr-lane-list">
                ${state.lokator.map(l => `<option value="${escapeAttr(l.nama_lokator)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="field-group" style="margin:0;">
              <label for="pr-mesin">${escapeHtml(I18N.t('mesinLabel'))}</label>
              <input id="pr-mesin" type="search" list="pr-mesin-list" placeholder="${escapeAttr(I18N.t('dataProduksiPlaceholder'))}" autocomplete="off">
              <datalist id="pr-mesin-list">
                ${state.produksiItem.map(it => {
                  const pl = state.produksiPl.find(p => p.id_pl === it.id_pl);
                  const val = [it.kode_barang, it.nama_barang, pl ? pl.no_packing_list : ''].filter(Boolean).join(' · ');
                  return `<option value="${escapeAttr(val)}"></option>`;
                }).join('')}
              </datalist>
            </div>
          </div>
          <div class="field-group">
            <label for="pr-ket">${escapeHtml(I18N.t('alasanRusak'))}</label>
            <textarea id="pr-ket"></textarea>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="submit" class="btn btn-danger" id="pr-submit">${escapeHtml(I18N.t('simpan'))}</button>
          </div>
        </form>
      </section>
    `;
    main.querySelectorAll('[data-pt]').forEach(btn => btn.addEventListener('click', () => {
      state.filters.prodTab = btn.dataset.pt;
      renderProduksi(main);
    }));

    const searchInp = document.getElementById('pr-search');
    const itemSel = document.getElementById('pr-item');
    const qtyInp = document.getElementById('pr-qty');
    const syncPr = () => {
      const opt = itemSel.options[itemSel.selectedIndex];
      if (opt && opt.dataset.qty) qtyInp.value = opt.dataset.qty;
    };
    searchInp.addEventListener('input', () => {
      const q = searchInp.value.trim().toLowerCase();
      const exact = entries.find(en => en.label.toLowerCase() === q);
      const filtered = q ? entries.filter(en => en.searchHay.includes(q)) : entries;
      itemSel.innerHTML = `<option value="">-- Pilih (${filtered.length}) --</option>` +
        filtered.map(en => `<option value="${escapeAttr(en.value)}" data-jenis="${escapeAttr(en.jenis)}" data-qty="${escapeAttr(en.qty)}">${escapeHtml(en.label)}</option>`).join('');
      if (exact) { itemSel.value = exact.value; syncPr(); }
      else if (filtered.length === 1) { itemSel.value = filtered[0].value; syncPr(); }
    });
    itemSel.addEventListener('change', syncPr);

    document.getElementById('form-prod-kembali').addEventListener('submit', async e => {
      e.preventDefault();
      if (!itemSel.value) { toast('Pilih barang terlebih dahulu.', 'error'); return; }
      const [idPl, idItem] = itemSel.value.split('||');
      const kondisi = document.getElementById('pr-kondisi').value;
      const payload = {
        jenis_proses: 'Pengembalian',
        id_pl: idPl,
        id_item: idItem,
        kondisi_kembali: kondisi,
        tanggal: document.getElementById('pr-tgl').value,
        qty: parsePriceInput(qtyInp.value) || 1,
        pemakai: document.getElementById('pr-pemakai').value.trim(),
        lane: document.getElementById('pr-lane').value.trim(),
        mesin: document.getElementById('pr-mesin').value.trim(),
        keterangan: document.getElementById('pr-ket').value.trim()
      };
      const btn = document.getElementById('pr-submit');
      btn.disabled = true;
      try {
        if (state.preview) {
          const it = state.produksiItem.find(x => x.id_item === idItem);
          const pl = state.produksiPl.find(x => x.id_pl === idPl);
          const st = kondisi === 'Kelebihan' ? 'Aktif' : 'Scrap';
          if (it) it.status_item = st;
          if (pl) pl.status_pl = st;
          state.produksiTrx.unshift({ id_ptrx: 'PTRX-' + Date.now(), no_invoice: pl ? pl.no_packing_list : '', kode_barang: it ? it.kode_barang : '', nama_barang: it ? it.nama_barang : '', jenis_inventori: pl ? pl.jenis_inventori : '', gudang_tujuan: kondisi === 'Kelebihan' ? 'Inventori' : 'SCRAP', ...payload });
          toast('Pengembalian dicatat (pratinjau).', 'success');
          renderProduksi(main);
          return;
        }
        const res = await API.call('saveProduksiTrx', payload);
        if (!res.success) { toast(res.message || 'Gagal mencatat pengembalian.', 'error'); return; }
        const it = state.produksiItem.find(x => x.id_item === idItem);
        const pl = state.produksiPl.find(x => x.id_pl === idPl);
        if (it && res.data) it.status_item = res.data.status_item;
        if (pl && res.data) pl.status_pl = res.data.status_pl;
        if (res.data && res.data.trx) state.produksiTrx.unshift(res.data.trx);
        persistSwrState();
        toast(res.message || 'Pengembalian berhasil disimpan.', 'success');
        renderProduksi(main);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function exportProduksiTrxCsv() {
    if (!state.produksiTrx.length) { toast('Belum ada riwayat produksi untuk diunduh.', 'warning'); return; }
    const header = ['No', 'Tanggal', 'Jenis Proses', 'No Invoice', 'Kode Barang', 'Nama Barang', 'Jenis Inventori', 'QTY', 'Kondisi Kembali', 'Gudang Tujuan', 'Pemakai', 'Lane', 'Mesin', 'Keterangan', 'Dibuat Oleh'];
    const rows = [header];
    state.produksiTrx.forEach((t, i) => {
      rows.push([i + 1, t.tanggal || '', t.jenis_proses || '', t.no_invoice || '', t.kode_barang || '', t.nama_barang || '', t.jenis_inventori || '', t.qty || 0, t.kondisi_kembali || '', t.gudang_tujuan || '', t.pemakai || '', t.lane || '', t.mesin || '', t.keterangan || '', t.dibuat_oleh || '']);
    });
    const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `WMS_Report_Produksi_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Report Produksi CSV diunduh.', 'success');
  }

  function renderProduksiRiwayat(main, prodTabsHtml) {
    const rows = state.produksiTrx.map((t, i) => `
      <tr>
        <td class="tabular">${i + 1}</td>
        <td class="tabular">${escapeHtml(t.tanggal || '-')}</td>
        <td><strong>${escapeHtml(t.jenis_proses || '-')}</strong>${t.kondisi_kembali ? `<div style="font-size:11px;color:#475569;">${escapeHtml(t.kondisi_kembali)}</div>` : ''}</td>
        <td class="tabular">${escapeHtml(t.no_invoice || '-')}</td>
        <td><strong class="tabular">${escapeHtml(t.kode_barang || '')}</strong><div style="font-size:11px;color:#475569;">${escapeHtml(t.nama_barang || '')}</div></td>
        <td>${escapeHtml(t.jenis_inventori === 'Consumables Product' ? I18N.t('optConsumables') : I18N.t('optStorable'))}</td>
        <td class="tabular"><strong>${escapeHtml(t.qty || 0)}</strong></td>
        <td><span class="pill ${t.gudang_tujuan === 'SCRAP' ? 'pill-scrap' : t.gudang_tujuan === 'Inventori' ? 'pill-aktif' : 'pill-solo'}">${escapeHtml(t.gudang_tujuan || '-')}</span></td>
        <td style="font-size:12px;">${[t.pemakai, t.lane, t.mesin].filter(Boolean).map(escapeHtml).join(' · ') || '-'}</td>
        <td style="font-size:12px;">${escapeHtml(t.keterangan || '-')}</td>
      </tr>
    `).join('');

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navProduksi'))}</h1>
          <p class="page-desc">${escapeHtml(I18N.t('prodTabRiwayat'))}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="btn-prod-trx-csv">${escapeHtml(I18N.t('exportReportProd'))}</button>
        </div>
      </div>
      ${prodTabsHtml}
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>No</th>
              <th>Tanggal</th>
              <th>Proses</th>
              <th>${escapeHtml(I18N.t('noPl'))}</th>
              <th>${escapeHtml(I18N.t('barangFieldLabel'))}</th>
              <th>${escapeHtml(I18N.t('jenisInvProd'))}</th>
              <th>${escapeHtml(I18N.t('qty'))}</th>
              <th>Gudang Tujuan</th>
              <th>Pemakai / Lane / Mesin</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>${rows || `<tr><td colspan="10">Belum ada riwayat pergerakan barang produksi.</td></tr>`}</tbody>
        </table>
      </div>
    `;
    main.querySelectorAll('[data-pt]').forEach(btn => btn.addEventListener('click', () => {
      state.filters.prodTab = btn.dataset.pt;
      renderProduksi(main);
    }));
    document.getElementById('btn-prod-trx-csv').addEventListener('click', exportProduksiTrxCsv);
  }

  function exportProduksiCsv() {
    const showPrice = canSeePrices();
    const pls = filteredProduksiPl();
    if (!pls.length) { toast('Tidak ada data Packing List untuk diunduh.', 'warning'); return; }
    const header = [
      'No', 'No Invoice', 'Tanggal Invoice', 'No Container / Truck', 'Sumber', 'Supplier', 'Jenis Inventori',
      ...(showPrice ? ['Mata Uang', 'No Aju', 'Tanggal Daftar'] : []),
      'Kode Barang', 'Nama Barang', 'Nama Barang Mandarin', 'Dimensi',
      'Jumlah Kemasan', 'Satuan Kemasan', 'Qty', 'Status',
      ...(showPrice ? ['Harga Satuan', 'Harga Penyerahan', 'Total Final Invoice'] : [])
    ];
    const rows = [header];
    let n = 1;
    pls.forEach(pl => {
      const items = state.produksiItem.filter(it => it.id_pl === pl.id_pl);
      const source = items.length ? items : [{}];
      source.forEach(it => {
        rows.push([
          n++, pl.no_packing_list || '', pl.tanggal_pl || '', pl.no_container_truck || '', pl.sumber || '', pl.supplier || '', pl.jenis_inventori || '',
          ...(showPrice ? [pl.mata_uang || 'IDR', pl.no_aju || '', pl.tanggal_daftar || ''] : []),
          it.kode_barang || '', it.nama_barang || '', it.nama_barang_zh || '', it.dimensi || '',
          it.jumlah_kemasan || 0, it.satuan_kemasan || '', it.qty || 0, it.status_item || 'Aktif',
          ...(showPrice ? [it.harga_satuan || 0, it.harga_penyerahan || 0, pl.total_harga || 0] : [])
        ]);
      });
    });
    const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `WMS_Inventori_Produksi_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('File CSV Inventori Produksi diunduh.', 'success');
  }

  function openProduksiDetail(pl) {
    const showPrice = canSeePrices();
    const items = state.produksiItem.filter(it => it.id_pl === pl.id_pl).sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0));
    const curr = pl.mata_uang || 'IDR';
    openModal(`${I18N.t('detailInvoiceTitle')}: ${pl.no_packing_list}`, `
      <div>
        <div class="card" style="background:#f8fafc;margin-bottom:14px;">
          <div class="form-grid form-grid-3" style="font-size:13px;">
            <div><div style="color:#64748b;font-size:11px;">${escapeHtml(I18N.t('noPl'))}</div><strong class="tabular">${escapeHtml(pl.no_packing_list)}</strong></div>
            <div><div style="color:#64748b;font-size:11px;">${escapeHtml(I18N.t('tglPl'))}</div><strong class="tabular">${escapeHtml(pl.tanggal_pl || '-')}</strong></div>
            <div><div style="color:#64748b;font-size:11px;">${escapeHtml(I18N.t('noContainer'))}</div><strong class="tabular">${escapeHtml(pl.no_container_truck || '-')}</strong></div>
            <div><div style="color:#64748b;font-size:11px;">${escapeHtml(I18N.t('sumberLabel'))}</div><span class="pill ${pl.sumber === 'Import' ? 'pill-bc23' : 'pill-bc40'}">${escapeHtml(pl.sumber === 'Import' ? I18N.t('optImport') : I18N.t('optLokal'))}</span></div>
            <div><div style="color:#64748b;font-size:11px;">${escapeHtml(I18N.t('supplierLabel'))}</div><strong>${escapeHtml(pl.supplier || '-')}</strong></div>
            <div><div style="color:#64748b;font-size:11px;">${escapeHtml(I18N.t('lokator'))}</div><strong>${escapeHtml(pl.lokator || '-')}</strong></div>
            <div><div style="color:#64748b;font-size:11px;">${escapeHtml(I18N.t('jenisInvProd'))}</div><span class="pill ${pl.jenis_inventori === 'Storable Product' ? 'pill-aktif' : 'pill-solo'}">${escapeHtml(pl.jenis_inventori === 'Storable Product' ? I18N.t('optStorable') : I18N.t('optConsumables'))}</span></div>
            ${showPrice ? `
              <div><div style="color:#64748b;font-size:11px;">${escapeHtml(I18N.t('noAju'))}</div><strong class="tabular">${escapeHtml(pl.no_aju || '-')}</strong></div>
              <div><div style="color:#64748b;font-size:11px;">${escapeHtml(I18N.t('tglDaftar'))}</div><strong class="tabular">${escapeHtml(pl.tanggal_daftar || '-')}</strong></div>` : ''}
          </div>
        </div>

        <div class="table-wrap">
          <table class="compact-table">
            <thead>
              <tr>
                <th>No</th>
                <th>${escapeHtml(I18N.t('kodeBarang'))}</th>
                <th>${escapeHtml(I18N.t('namaBarang'))}</th>
                <th>${escapeHtml(I18N.t('dimensiLabel'))}</th>
                <th>${escapeHtml(I18N.t('kemasanLabel'))}</th>
                <th>${escapeHtml(I18N.t('qty'))}</th>
                <th>${escapeHtml(I18N.t('status'))}</th>
                ${showPrice ? `<th>${escapeHtml(I18N.t('hargaSatuan'))}</th><th>${escapeHtml(I18N.t('hargaPenyerahan'))}</th>` : ''}
              </tr>
            </thead>
            <tbody>
              ${items.map((it, idx) => `
                <tr>
                  <td class="tabular">${idx + 1}</td>
                  <td class="tabular"><strong>${escapeHtml(it.kode_barang)}</strong></td>
                  <td>
                    <div><strong>${escapeHtml(it.nama_barang)}</strong></div>
                    ${it.nama_barang_zh ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(it.nama_barang_zh)}</div>` : ''}
                    ${it.scrap_alasan ? `<div style="font-size:11px;color:#991b1b;margin-top:2px;">Scrap: ${escapeHtml(it.scrap_qty || it.qty)} (${escapeHtml(it.scrap_tanggal || '-')}) - ${escapeHtml(it.scrap_alasan)}</div>` : ''}
                  </td>
                  <td>${escapeHtml(it.dimensi || '-')}</td>
                  <td class="tabular">${escapeHtml(it.jumlah_kemasan || 0)} ${escapeHtml(it.satuan_kemasan || '')}</td>
                  <td class="tabular"><strong>${escapeHtml(it.qty || 0)}</strong></td>
                  <td>${statusPill(it.status_item || 'Aktif')}</td>
                  ${showPrice ? `<td class="tabular">${escapeHtml(formatCurrency(it.harga_satuan, curr))}</td><td class="tabular"><strong>${escapeHtml(formatCurrency(it.harga_penyerahan, curr))}</strong></td>` : ''}
                </tr>
              `).join('') || `<tr><td colspan="${showPrice ? 9 : 7}">${escapeHtml(I18N.t('noItemYet'))}</td></tr>`}
            </tbody>
          </table>
        </div>

        ${showPrice ? `
          <div class="pl-total-bar">
            <span class="pl-total-label">${escapeHtml(I18N.t('totalFinal'))} (${escapeHtml(curr)})</span>
            <span class="pl-total-value tabular">${escapeHtml(formatCurrency(pl.total_harga, curr))}</span>
          </div>` : ''}

        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-top:16px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${showPrice ? `<button type="button" class="btn btn-danger-outline btn-sm" id="pl-det-del">${escapeHtml(I18N.t('hapusBtn'))}</button>` : ''}
            ${pl.jenis_inventori === 'Storable Product' && items.length ? `<button type="button" class="btn btn-danger btn-sm" id="pl-det-scrap">${escapeHtml(I18N.t('pengembalianRusak'))}</button>` : ''}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="pl-det-dup">${escapeHtml(I18N.t('duplikatBtn'))}</button>
            <button type="button" class="btn btn-primary btn-sm" id="pl-det-edit">${escapeHtml(I18N.t('editPl'))}</button>
          </div>
        </div>
      </div>
    `, { wide: true });

    document.getElementById('pl-det-edit').addEventListener('click', () => openProduksiForm(pl));
    document.getElementById('pl-det-dup').addEventListener('click', () => openProduksiForm(pl, { isDuplicate: true }));
    const scrapBtn = document.getElementById('pl-det-scrap');
    if (scrapBtn) scrapBtn.addEventListener('click', () => openProduksiScrapForm(pl, items));
    const delBtn = document.getElementById('pl-det-del');
    if (delBtn) delBtn.addEventListener('click', () => confirmDeleteProduksiPl(pl));
  }

  function openProduksiScrapForm(pl, items) {
    openModal(I18N.t('pengembalianRusak'), `
      <form id="form-pl-scrap">
        <div class="notice-banner notice-error">
          <span>${escapeHtml(I18N.t('scrapBanner'))} <strong>${escapeHtml(I18N.t('statusScrap'))}</strong>.</span>
        </div>
        <div class="form-grid form-grid-2">
          <div class="field-group">
            <label for="sc-item">${escapeHtml(I18N.t('barangFieldLabel'))} *</label>
            <select id="sc-item" required>
              ${items.map(it => `<option value="${escapeAttr(it.id_item)}" data-qty="${escapeAttr(it.qty || 0)}">${escapeHtml(it.kode_barang)} · ${escapeHtml(it.nama_barang)} (QTY: ${escapeHtml(it.qty || 0)} · ${escapeHtml(I18N.statusLabel(it.status_item || 'Aktif'))})</option>`).join('')}
            </select>
          </div>
          <div class="field-group">
            <label for="sc-tgl">${escapeHtml(I18N.t('tglPengembalian'))} *</label>
            <input id="sc-tgl" type="date" required value="${new Date().toISOString().slice(0, 10)}">
          </div>
          <div class="field-group">
            <label for="sc-qty">${escapeHtml(I18N.t('qtyRusak'))} *</label>
            <input id="sc-qty" type="text" inputmode="decimal" class="tabular" required value="${escapeAttr(items[0] ? (items[0].qty || 1) : 1)}">
          </div>
        </div>
        <div class="field-group">
          <label for="sc-alasan">${escapeHtml(I18N.t('alasanRusak'))}</label>
          <textarea id="sc-alasan" placeholder="Tuliskan kondisi/alasan kerusakan..."></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn btn-secondary" id="sc-cancel">${escapeHtml(I18N.t('batal'))}</button>
          <button type="submit" class="btn btn-danger" id="sc-submit">${escapeHtml(I18N.t('scrapSaveBtn'))}</button>
        </div>
      </form>
    `);
    const itemSel = document.getElementById('sc-item');
    const qtyInp = document.getElementById('sc-qty');
    itemSel.addEventListener('change', () => {
      const opt = itemSel.options[itemSel.selectedIndex];
      if (opt && opt.dataset.qty) qtyInp.value = opt.dataset.qty;
    });
    document.getElementById('sc-cancel').addEventListener('click', () => openProduksiDetail(pl));
    document.getElementById('form-pl-scrap').addEventListener('submit', async e => {
      e.preventDefault();
      const idItem = itemSel.value;
      const scrapQty = parsePriceInput(qtyInp.value);
      const scrapTanggal = document.getElementById('sc-tgl').value;
      const scrapAlasan = document.getElementById('sc-alasan').value.trim();
      if (!idItem || isNaN(scrapQty) || scrapQty <= 0) {
        toast('Pilih barang dan isi QTY rusak (> 0).', 'error');
        return;
      }
      const btn = document.getElementById('sc-submit');
      btn.disabled = true;
      if (state.preview) {
        const it = state.produksiItem.find(x => x.id_item === idItem);
        if (it) { it.status_item = 'Scrap'; it.scrap_qty = scrapQty; it.scrap_tanggal = scrapTanggal; it.scrap_alasan = scrapAlasan; }
        const sibs = state.produksiItem.filter(x => x.id_pl === pl.id_pl);
        const sc = sibs.filter(x => x.status_item === 'Scrap').length;
        pl.status_pl = sc === sibs.length ? 'Scrap' : 'Scrap Sebagian';
        toast('Status barang diubah menjadi Scrap (pratinjau).', 'success');
        openProduksiDetail(pl);
        return;
      }
      const res = await API.call('saveProduksiScrap', { id_pl: pl.id_pl, id_item: idItem, scrap_qty: scrapQty, scrap_tanggal: scrapTanggal, scrap_alasan: scrapAlasan });
      btn.disabled = false;
      if (!res.success) { toast(res.message || 'Gagal menyimpan status Scrap.', 'error'); return; }
      const it = state.produksiItem.find(x => x.id_item === idItem);
      if (it) { it.status_item = 'Scrap'; it.scrap_qty = scrapQty; it.scrap_tanggal = scrapTanggal; it.scrap_alasan = scrapAlasan; }
      pl.status_pl = (res.data && res.data.status_pl) || pl.status_pl;
      persistSwrState();
      toast(res.message || 'Status barang berhasil diubah menjadi Scrap.', 'success');
      openProduksiDetail(pl);
    });
  }

  function openProduksiForm(existing, opts) {
    const isDuplicate = !!(opts && opts.isDuplicate && existing);
    const isEdit = !!existing && !isDuplicate;
    const showPrice = canSeePrices();
    const pl = existing ? { ...existing } : {
      tanggal_pl: new Date().toISOString().slice(0, 10),
      sumber: 'Import',
      jenis_inventori: 'Storable Product',
      mata_uang: 'IDR'
    };
    if (isDuplicate) {
      pl.id_pl = '';
      pl.no_packing_list = (existing.no_packing_list || '') + '-COPY';
    }
    const existingItems = existing
      ? state.produksiItem.filter(it => it.id_pl === existing.id_pl).sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0)).map(it => ({ ...it, id_item: isDuplicate ? '' : it.id_item }))
      : [];
    const draftItems = existingItems.length ? existingItems : [{
      id_item: '', kode_barang: '', nama_barang: '', dimensi: '', deskripsi: '', deskripsi_zh: '',
      jumlah_kemasan: '', satuan_kemasan: '', qty: '', harga_satuan: 0, harga_penyerahan: ''
    }];

    const modalTitle = isDuplicate ? 'Duplikat Invoice' : (isEdit ? I18N.t('editPl') : I18N.t('tambahPl'));
    const buildSupplierOptions = (sumberVal) => {
      const defaults = sumberVal === 'Lokal' ? ['Macro Fai'] : ['JIAXING TIANXI LUGGAGE CO.,LTD'];
      const fromMaster = state.supplier.map(s => String(s.nama_supplier || '').trim()).filter(Boolean);
      const fromPl = state.produksiPl.map(p => String(p.supplier || '').trim()).filter(Boolean);
      const uniq = [];
      [...defaults, 'Macro Fai', 'JIAXING TIANXI LUGGAGE CO.,LTD', ...fromMaster, ...fromPl].forEach(name => {
        if (name && !uniq.some(x => x.toLowerCase() === name.toLowerCase())) uniq.push(name);
      });
      return uniq.map(n => `<option value="${escapeAttr(n)}"></option>`).join('');
    };

    openModal(modalTitle, `
      <form id="form-pl">
        <div class="card" style="background:#f8fafc;margin-bottom:14px;">
          <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:10px;">${escapeHtml(I18N.t('infoInvoice'))}</div>
          <div class="form-grid form-grid-3">
            <div class="field-group" style="margin:0;">
              <label for="pl-no">${escapeHtml(I18N.t('noPl'))} *</label>
              <input id="pl-no" type="text" required value="${escapeAttr(pl.no_packing_list || '')}">
            </div>
            <div class="field-group" style="margin:0;">
              <label for="pl-tgl">${escapeHtml(I18N.t('tglPl'))} *</label>
              <input id="pl-tgl" type="date" required value="${escapeAttr(pl.tanggal_pl || new Date().toISOString().slice(0, 10))}">
            </div>
            <div class="field-group" style="margin:0;">
              <label for="pl-cnt">${escapeHtml(I18N.t('noContainer'))}</label>
              <input id="pl-cnt" type="text" value="${escapeAttr(pl.no_container_truck || '')}">
            </div>
            <div class="field-group" style="margin:0;">
              <label for="pl-sumber">${escapeHtml(I18N.t('sumberLabel'))} *</label>
              <select id="pl-sumber" required>
                <option value="Import" ${(pl.sumber || 'Import') === 'Import' ? 'selected' : ''}>${escapeHtml(I18N.t('optImport'))}</option>
                <option value="Lokal" ${pl.sumber === 'Lokal' ? 'selected' : ''}>${escapeHtml(I18N.t('optLokal'))}</option>
              </select>
            </div>
            <div class="field-group" style="margin:0;">
              <label for="pl-sup">${escapeHtml(I18N.t('supplierLabel'))}</label>
              <input id="pl-sup" type="text" list="pl-sup-list" value="${escapeAttr(pl.supplier || ((pl.sumber || 'Import') === 'Lokal' ? 'Macro Fai' : 'JIAXING TIANXI LUGGAGE CO.,LTD'))}">
              <datalist id="pl-sup-list">${buildSupplierOptions(pl.sumber || 'Import')}</datalist>
              <span class="pl-zh-hint">${escapeHtml(I18N.t('supplierHint'))}</span>
            </div>
            <div class="field-group" style="margin:0;">
              <label for="pl-jenis">${escapeHtml(I18N.t('jenisInvProd'))} *</label>
              <select id="pl-jenis" required>
                <option value="Storable Product" ${(pl.jenis_inventori || 'Storable Product') === 'Storable Product' ? 'selected' : ''}>${escapeHtml(I18N.t('optStorable'))}</option>
                <option value="Consumables Product" ${pl.jenis_inventori === 'Consumables Product' ? 'selected' : ''}>${escapeHtml(I18N.t('optConsumables'))}</option>
              </select>
            </div>
            <div class="field-group" style="margin:0;grid-column:1 / -1;">
              <label for="pl-lok-select">${escapeHtml(I18N.t('lokator'))}</label>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <select id="pl-lok-select" style="flex:1;min-width:180px;"></select>
                <button type="button" class="btn btn-danger-outline btn-sm" id="btn-pl-lok-del">${escapeHtml(I18N.t('delLokBtn'))}</button>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input id="pl-lok" type="text" list="pl-lok-list" style="flex:1;min-width:180px;" value="${escapeAttr(pl.lokator || '')}" placeholder="${escapeAttr(I18N.t('atauManualLok'))}">
                <button type="button" class="btn btn-secondary btn-sm" id="btn-pl-lok-save">${escapeHtml(I18N.t('saveLokBtn'))}</button>
              </div>
              <datalist id="pl-lok-list"></datalist>
              <span class="pl-zh-hint">${escapeHtml(I18N.t('prodLokHint'))}</span>
            </div>
            ${showPrice ? `
              <div class="field-group" style="margin:0;">
                <label for="pl-curr">${escapeHtml(I18N.t('mataUangLabel'))} *</label>
                <select id="pl-curr" required>
                  <option value="IDR" ${(pl.mata_uang || 'IDR') === 'IDR' ? 'selected' : ''}>IDR (Rp)</option>
                  <option value="USD" ${pl.mata_uang === 'USD' ? 'selected' : ''}>USD ($)</option>
                  <option value="RMB" ${pl.mata_uang === 'RMB' ? 'selected' : ''}>RMB (¥)</option>
                </select>
              </div>
              <div class="field-group" style="margin:0;">
                <label for="pl-aju">${escapeHtml(I18N.t('noAju'))}</label>
                <input id="pl-aju" type="text" value="${escapeAttr(pl.no_aju || '')}">
              </div>
              <div class="field-group" style="margin:0;">
                <label for="pl-tgl-daftar">${escapeHtml(I18N.t('tglDaftar'))}</label>
                <input id="pl-tgl-daftar" type="date" value="${escapeAttr(pl.tanggal_daftar || '')}">
              </div>` : ''}
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:13px;color:#0f172a;">${escapeHtml(I18N.t('daftarBarang'))} (${draftItems.length})</strong>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-pl-add-row">+ ${escapeHtml(I18N.t('tambahBaris'))}</button>
        </div>

        <div id="pl-items-wrap" class="pl-item-list"></div>

        ${showPrice ? `
          <div class="pl-total-bar">
            <span class="pl-total-label">${escapeHtml(I18N.t('totalFinal'))} (<span id="pl-total-curr">${escapeHtml(pl.mata_uang || 'IDR')}</span>)</span>
            <span class="pl-total-value tabular" id="pl-total-val">0</span>
          </div>` : ''}

        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
          <button type="button" class="btn btn-secondary" id="pl-cancel">${escapeHtml(I18N.t('batal'))}</button>
          <button type="submit" class="btn btn-primary" id="pl-submit">${escapeHtml(I18N.t('simpan'))}</button>
        </div>
      </form>
    `, { wide: true });

    const wrap = document.getElementById('pl-items-wrap');
    const currSel = document.getElementById('pl-curr');
    const totalCurrEl = document.getElementById('pl-total-curr');
    const totalValEl = document.getElementById('pl-total-val');

    const syncTotal = () => {
      const curr = currSel ? currSel.value : 'IDR';
      if (totalCurrEl) totalCurrEl.textContent = curr;
      let sum = 0;
      draftItems.forEach((it, idx) => {
        const q = parsePriceInput(it.qty);
        const hp = parsePriceInput(it.harga_penyerahan);
        const qtyNum = isNaN(q) ? 0 : q;
        const hpNum = isNaN(hp) ? 0 : hp;
        const hs = qtyNum > 0 ? (hpNum / qtyNum) : 0;
        it.harga_satuan = hs;
        sum += hpNum;
        const hsInp = wrap.querySelector(`[data-idx="${idx}"][data-field="harga_satuan"]`);
        if (hsInp) hsInp.value = hs > 0 ? formatCurrency(hs, curr) : '0';
      });
      if (totalValEl) totalValEl.textContent = formatCurrency(sum, curr);
    };

    const renderRows = () => {
      const curr = currSel ? currSel.value : 'IDR';
      wrap.innerHTML = draftItems.map((it, idx) => `
        <div class="pl-item-card" data-row="${idx}">
          <div class="pl-item-head">
            <span class="pl-item-num">${escapeHtml(I18N.t('barangLabel'))} #${idx + 1}</span>
            ${draftItems.length > 1 ? `<button type="button" class="btn btn-danger-outline btn-xs" data-del-row="${idx}">${escapeHtml(I18N.t('hapusBaris'))}</button>` : ''}
          </div>
          <div class="form-grid form-grid-2">
            <div class="field-group" style="margin:0;">
              <label>${escapeHtml(I18N.t('kodeBarang'))} *</label>
              <input type="text" required data-idx="${idx}" data-field="kode_barang" value="${escapeAttr(it.kode_barang || '')}">
            </div>
            <div class="field-group" style="margin:0;">
              <label>${escapeHtml(I18N.t('dimensiLabel'))}</label>
              <input type="text" data-idx="${idx}" data-field="dimensi" value="${escapeAttr(it.dimensi || '')}">
            </div>
          </div>
          <div class="form-grid form-grid-2" style="margin-top:10px;">
            <div class="field-group" style="margin:0;">
              <label>${escapeHtml(I18N.t('namaBarang'))} *</label>
              <input type="text" required data-idx="${idx}" data-field="nama_barang" value="${escapeAttr(it.nama_barang || '')}">
            </div>
            <div class="field-group" style="margin:0;">
              <label>${escapeHtml(I18N.t('namaBarangZh'))}</label>
              <input type="text" data-idx="${idx}" data-field="nama_barang_zh" value="${escapeAttr(it.nama_barang_zh || '')}" placeholder="${escapeAttr(I18N.t('autoZhPlaceholder'))}">
            </div>
          </div>
          <div class="form-grid ${showPrice ? 'form-grid-5' : 'form-grid-3'}" style="margin-top:10px;">
            <div class="field-group" style="margin:0;">
              <label>${escapeHtml(I18N.t('jmlKemasan'))} *</label>
              <input type="text" inputmode="decimal" class="tabular" required data-idx="${idx}" data-field="jumlah_kemasan" value="${escapeAttr(it.jumlah_kemasan !== '' && it.jumlah_kemasan !== undefined ? formatPriceInput(it.jumlah_kemasan) : '')}">
            </div>
            <div class="field-group" style="margin:0;">
              <label>${escapeHtml(I18N.t('satKemasan'))} *</label>
              <input type="text" required data-idx="${idx}" data-field="satuan_kemasan" value="${escapeAttr(it.satuan_kemasan || '')}">
            </div>
            <div class="field-group" style="margin:0;">
              <label>${escapeHtml(I18N.t('qty'))}</label>
              <input type="text" inputmode="decimal" class="tabular" data-idx="${idx}" data-field="qty" value="${escapeAttr(it.qty !== '' && it.qty !== undefined ? formatPriceInput(it.qty) : '')}">
            </div>
            ${showPrice ? `
              <div class="field-group" style="margin:0;">
                <label>${escapeHtml(I18N.t('hargaPenyerahan'))} *</label>
                <input type="text" inputmode="decimal" class="tabular" required data-idx="${idx}" data-field="harga_penyerahan" value="${escapeAttr(it.harga_penyerahan !== '' && it.harga_penyerahan !== undefined ? formatPriceInput(it.harga_penyerahan) : '')}">
              </div>
              <div class="field-group" style="margin:0;">
                <label for="pl-hs-${idx}">${escapeHtml(I18N.t('hargaSatuan'))}</label>
                <input id="pl-hs-${idx}" type="text" readonly disabled tabindex="-1" aria-readonly="true" class="tabular pl-auto-field" data-idx="${idx}" data-field="harga_satuan" value="${escapeAttr((Number(it.harga_satuan) || 0) > 0 ? formatCurrency(it.harga_satuan, curr) : '0')}">
                <span class="pl-zh-hint">${escapeHtml(I18N.t('autoFormulaHint'))}</span>
              </div>` : ''}
          </div>
        </div>
      `).join('');

      wrap.querySelectorAll('input[data-field]').forEach(inp => {
        const idx = Number(inp.dataset.idx);
        const field = inp.dataset.field;
        if (field === 'harga_satuan') return;
        inp.addEventListener('input', () => {
          draftItems[idx][field] = inp.value;
          if (field === 'qty' || field === 'harga_penyerahan') syncTotal();
        });
        if (field === 'nama_barang' && !state.preview) {
          inp.addEventListener('blur', async () => {
            const val = inp.value.trim();
            if (!val) return;
            const zhInp = wrap.querySelector(`[data-idx="${idx}"][data-field="nama_barang_zh"]`);
            if (!zhInp || zhInp.value.trim()) return;
            try {
              const res = await API.call('translateZh', { text: val });
              if (res && res.success && res.data && res.data.zh && !zhInp.value.trim()) {
                draftItems[idx].nama_barang_zh = res.data.zh;
                zhInp.value = res.data.zh;
              }
            } catch (e) {}
          });
        }
      });

      wrap.querySelectorAll('[data-del-row]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.delRow);
        if (draftItems.length <= 1) return;
        draftItems.splice(idx, 1);
        renderRows();
        syncTotal();
      }));
      syncTotal();
    };

    document.getElementById('btn-pl-add-row').addEventListener('click', () => {
      draftItems.push({
        id_item: '', kode_barang: '', nama_barang: '', nama_barang_zh: '', dimensi: '', deskripsi: '', deskripsi_zh: '',
        jumlah_kemasan: '', satuan_kemasan: '', qty: '', harga_satuan: 0, harga_penyerahan: ''
      });
      renderRows();
    });
    document.getElementById('pl-sumber').addEventListener('change', e => {
      const sVal = e.target.value;
      const dl = document.getElementById('pl-sup-list');
      if (dl) dl.innerHTML = buildSupplierOptions(sVal);
      const supInp = document.getElementById('pl-sup');
      if (supInp && (!supInp.value.trim() || supInp.value === 'Macro Fai' || supInp.value === 'JIAXING TIANXI LUGGAGE CO.,LTD')) {
        supInp.value = sVal === 'Lokal' ? 'Macro Fai' : 'JIAXING TIANXI LUGGAGE CO.,LTD';
      }
    });
    const plLokInp = document.getElementById('pl-lok');
    const plLokSel = document.getElementById('pl-lok-select');
    const plLokList = document.getElementById('pl-lok-list');
    const refreshLokDatalist = () => {
      const names = allProduksiLokatorNames();
      const curVal = plLokInp.value.trim();
      if (plLokList) plLokList.innerHTML = names.map(n => `<option value="${escapeAttr(n)}"></option>`).join('');
      if (plLokSel) {
        plLokSel.innerHTML = `<option value="">${escapeHtml(I18N.t('pilihLokatorDrop'))}</option>` +
          names.map(n => `<option value="${escapeAttr(n)}" ${curVal.toLowerCase() === n.toLowerCase() ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('');
      }
    };
    refreshLokDatalist();
    if (plLokSel) {
      plLokSel.addEventListener('change', () => {
        if (plLokSel.value) plLokInp.value = plLokSel.value;
      });
    }

    document.getElementById('btn-pl-lok-save').addEventListener('click', async () => {
      const nama = plLokInp.value.trim();
      if (!nama) { toast('Ketik nama lokator terlebih dahulu.', 'warning'); return; }
      if (state.produksiLokator.some(x => String(x.nama_lokator || '').trim().toLowerCase() === nama.toLowerCase())) {
        toast('Lokator sudah ada di daftar dropdown.', 'info');
        return;
      }
      if (state.preview) {
        state.produksiLokator.push({ id_lok: 'PLOK-' + Date.now(), nama_lokator: nama });
        refreshLokDatalist();
        toast('Lokator disimpan ke dropdown (pratinjau).', 'success');
        return;
      }
      const res = await API.call('saveProduksiLokator', { nama_lokator: nama });
      if (!res.success) { toast(res.message || 'Gagal menyimpan lokator.', 'error'); return; }
      if (res.data && res.data.lokator && !res.data.exists) {
        state.produksiLokator.push(res.data.lokator);
        persistSwrState();
      }
      refreshLokDatalist();
      toast(res.message || 'Lokator disimpan ke dropdown.', 'success');
    });

    document.getElementById('btn-pl-lok-del').addEventListener('click', async () => {
      const nama = plLokInp.value.trim();
      if (!nama) { toast('Pilih atau ketik nama lokator yang ingin dihapus.', 'warning'); return; }
      if (state.preview) {
        state.produksiLokator = state.produksiLokator.filter(x => String(x.nama_lokator || '').trim().toLowerCase() !== nama.toLowerCase());
        plLokInp.value = '';
        refreshLokDatalist();
        toast('Lokator dihapus dari dropdown (pratinjau).', 'success');
        return;
      }
      const res = await API.call('deleteProduksiLokator', { nama_lokator: nama });
      if (!res.success) { toast(res.message || 'Gagal menghapus lokator.', 'error'); return; }
      state.produksiLokator = state.produksiLokator.filter(x => String(x.nama_lokator || '').trim().toLowerCase() !== nama.toLowerCase());
      persistSwrState();
      plLokInp.value = '';
      refreshLokDatalist();
      toast(res.message || 'Lokator dihapus dari dropdown.', 'success');
    });

    if (currSel) currSel.addEventListener('change', syncTotal);
    document.getElementById('pl-cancel').addEventListener('click', closeModal);

    renderRows();

    document.getElementById('form-pl').addEventListener('submit', async e => {
      e.preventDefault();
      const submitBtn = document.getElementById('pl-submit');
      if (submitBtn && submitBtn.disabled) return;
      const origTxt = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Menyimpan...'; }

      try {
        const payloadItems = [];
        for (let i = 0; i < draftItems.length; i++) {
          const it = draftItems[i];
          const jmlK = parsePriceInput(it.jumlah_kemasan);
          const qtyN = parsePriceInput(it.qty);
          const hpN = showPrice ? parsePriceInput(it.harga_penyerahan) : 0;
          if (!String(it.kode_barang || '').trim() || !String(it.nama_barang || '').trim() || isNaN(jmlK) || jmlK <= 0 || !String(it.satuan_kemasan || '').trim()) {
            toast(`Baris #${i + 1}: Kode Barang, Nama Barang, Jumlah Kemasan, dan Satuan Kemasan wajib diisi.`, 'error');
            return;
          }
          if (showPrice && (isNaN(hpN) || hpN <= 0)) {
            toast(`Baris #${i + 1}: Harga Penyerahan wajib diisi (> 0).`, 'error');
            return;
          }
          payloadItems.push({
            id_item: it.id_item || '',
            kode_barang: String(it.kode_barang).trim().toUpperCase(),
            nama_barang: String(it.nama_barang).trim(),
            nama_barang_zh: String(it.nama_barang_zh || '').trim(),
            dimensi: String(it.dimensi || '').trim(),
            deskripsi: String(it.deskripsi || '').trim(),
            deskripsi_zh: String(it.deskripsi_zh || '').trim(),
            jumlah_kemasan: jmlK,
            satuan_kemasan: String(it.satuan_kemasan).trim(),
            qty: isNaN(qtyN) ? 0 : qtyN,
            harga_penyerahan: isNaN(hpN) ? 0 : hpN
          });
        }

        const payload = {
          id_pl: isEdit ? pl.id_pl : '',
          no_packing_list: document.getElementById('pl-no').value.trim(),
          tanggal_pl: document.getElementById('pl-tgl').value,
          no_container_truck: document.getElementById('pl-cnt').value.trim(),
          sumber: document.getElementById('pl-sumber').value,
          supplier: document.getElementById('pl-sup').value.trim(),
          jenis_inventori: document.getElementById('pl-jenis').value,
          lokator: document.getElementById('pl-lok') ? document.getElementById('pl-lok').value.trim() : '',
          mata_uang: currSel ? currSel.value : 'IDR',
          no_aju: document.getElementById('pl-aju') ? document.getElementById('pl-aju').value.trim() : '',
          tanggal_daftar: document.getElementById('pl-tgl-daftar') ? document.getElementById('pl-tgl-daftar').value : '',
          items: payloadItems
        };

        if (state.preview) {
          const idPl = isEdit ? pl.id_pl : ('PL-' + Date.now());
          const totalHarga = payloadItems.reduce((a, x) => a + (Number(x.harga_penyerahan) || 0), 0);
          const totalQty = payloadItems.reduce((a, x) => a + (Number(x.qty) || 0), 0);
          const plObj = {
            ...payload, id_pl: idPl, total_harga: totalHarga, total_qty: totalQty, jumlah_item: payloadItems.length
          };
          const cleanItems = payloadItems.map((x, idx) => ({
            ...x,
            id_item: x.id_item || ('PLI-' + Date.now() + '-' + idx),
            id_pl: idPl,
            harga_satuan: x.qty > 0 ? Math.round((x.harga_penyerahan / x.qty) * 10000) / 10000 : 0,
            urutan: idx + 1
          }));
          if (isEdit) {
            const pIdx = state.produksiPl.findIndex(x => x.id_pl === idPl);
            if (pIdx >= 0) state.produksiPl[pIdx] = plObj;
            state.produksiItem = state.produksiItem.filter(x => x.id_pl !== idPl).concat(cleanItems);
          } else {
            state.produksiPl.push(plObj);
            state.produksiItem = state.produksiItem.concat(cleanItems);
          }
          toast('Packing List tersimpan (pratinjau).', 'success');
          closeModal();
          renderCurrentRoutePreserveScroll();
          return;
        }

        const res = await API.call('saveProduksiPl', payload);
        if (!res.success) {
          toast(res.message || 'Gagal menyimpan Packing List.', 'error');
          return;
        }
        const savedPl = res.data.pl;
        const savedItems = res.data.items || [];
        if (isEdit) {
          const pIdx = state.produksiPl.findIndex(x => x.id_pl === savedPl.id_pl);
          if (pIdx >= 0) state.produksiPl[pIdx] = savedPl;
          state.produksiItem = state.produksiItem.filter(x => x.id_pl !== savedPl.id_pl).concat(savedItems);
        } else {
          state.produksiPl.push(savedPl);
          state.produksiItem = state.produksiItem.concat(savedItems);
        }
        if (payload.lokator && !state.produksiLokator.some(x => String(x.nama_lokator || '').trim().toLowerCase() === payload.lokator.toLowerCase())) {
          state.produksiLokator.push({ id_lok: 'PLOK-' + Date.now(), nama_lokator: payload.lokator });
        }
        persistSwrState();
        toast(res.message || 'Packing List tersimpan.', 'success');
        closeModal();
        renderCurrentRoutePreserveScroll();
      } catch (err) {
        toast('Terjadi kendala saat menyimpan Packing List.', 'error');
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origTxt; }
      }
    });
  }

  function confirmDeleteProduksiPl(pl) {
    if (!canSeePrices()) {
      toast('Hanya Owner atau Manajer yang dapat menghapus Packing List.', 'warning');
      return;
    }
    openModal('Konfirmasi Hapus Packing List', `
      <div>
        <div class="notice-banner notice-error">
          <span>Packing List <strong>${escapeHtml(pl.no_packing_list)}</strong> beserta seluruh item barang di dalamnya akan dihapus permanen.</span>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-secondary" id="del-pl-cancel">${escapeHtml(I18N.t('batal'))}</button>
          <button type="button" class="btn btn-danger" id="del-pl-confirm">Hapus Permanen</button>
        </div>
      </div>
    `);
    document.getElementById('del-pl-cancel').addEventListener('click', () => openProduksiDetail(pl));
    document.getElementById('del-pl-confirm').addEventListener('click', async e => {
      const btn = e.currentTarget;
      btn.disabled = true;
      if (state.preview) {
        state.produksiPl = state.produksiPl.filter(x => x.id_pl !== pl.id_pl);
        state.produksiItem = state.produksiItem.filter(x => x.id_pl !== pl.id_pl);
        toast('Packing List dihapus (pratinjau).', 'success');
        closeModal();
        renderCurrentRoutePreserveScroll();
        return;
      }
      const prevPl = state.produksiPl.slice();
      const prevIt = state.produksiItem.slice();
      state.produksiPl = state.produksiPl.filter(x => x.id_pl !== pl.id_pl);
      state.produksiItem = state.produksiItem.filter(x => x.id_pl !== pl.id_pl);
      persistSwrState();
      closeModal();
      renderCurrentRoutePreserveScroll();
      toast('Menghapus Packing List...', 'info');
      try {
        const res = await API.call('deleteProduksiPl', { id_pl: pl.id_pl });
        if (!res.success) {
          state.produksiPl = prevPl;
          state.produksiItem = prevIt;
          persistSwrState();
          if (document.getElementById('modal-root').hidden) renderCurrentRoutePreserveScroll();
          toast(res.message || 'Gagal menghapus Packing List.', 'error');
          return;
        }
        toast(res.message || 'Packing List berhasil dihapus.', 'success');
      } catch (err) {
        state.produksiPl = prevPl;
        state.produksiItem = prevIt;
        persistSwrState();
        if (document.getElementById('modal-root').hidden) renderCurrentRoutePreserveScroll();
        toast('Gagal menghapus Packing List. Periksa koneksi internet.', 'error');
      }
    });
  }

  function renderTransaksi(main) {
    const tabs = [
      { id: 'Pengeluaran', label: I18N.t('pengeluaran'), cls: '' },
      { id: 'Mutasi', label: I18N.t('mutasiTab'), cls: 'tab-amber' }
    ];
    const mutasiList = ['Pindah Lokasi', 'Ke Solo', 'Pindah ke Bengkel', 'Pindah ke Rusak', 'Pindah ke Tidak Dipakai'];
    let tabActive = state.filters.trxTab;
    if (mutasiList.includes(tabActive)) {
      state.filters.mutasiJenis = tabActive;
      tabActive = 'Mutasi';
      state.filters.trxTab = 'Mutasi';
    }
    if (!['Pengeluaran', 'Mutasi'].includes(tabActive)) {
      tabActive = 'Pengeluaran';
      state.filters.trxTab = 'Pengeluaran';
    }
    const mutasiJenis = mutasiList.includes(state.filters.mutasiJenis) ? state.filters.mutasiJenis : 'Pindah Lokasi';
    const active = tabActive === 'Mutasi' ? mutasiJenis : tabActive;
    const isRusak = active === 'Pindah ke Rusak';
    const isSolo = active === 'Ke Solo';
    const isTidakDipakai = active === 'Pindah ke Tidak Dipakai';
    const isBengkel = active === 'Pindah ke Bengkel';

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navTransaksi'))}</h1>
          <p class="page-desc">${escapeHtml(I18N.t('mutasiDesc'))}</p>
        </div>
      </div>

      <div class="tabs" role="tablist">
        ${tabs.map(t => `<button type="button" role="tab" class="tab-btn ${t.cls} ${tabActive === t.id ? 'active' : ''}" data-tt="${t.id}">${escapeHtml(t.label)}</button>`).join('')}
      </div>

      <section class="card" style="max-width:760px;">
        <form id="form-trx">
          <div class="form-grid form-grid-2">
            ${tabActive === 'Mutasi' ? `
              <div class="field-group" style="grid-column:1 / -1;">
                <label for="trx-mutasi-jenis">${escapeHtml(I18N.t('jenisMutasiLabel'))}</label>
                <select id="trx-mutasi-jenis" required>
                  <option value="Pindah Lokasi" ${mutasiJenis === 'Pindah Lokasi' ? 'selected' : ''}>${escapeHtml(I18N.t('pindahLokasi'))}</option>
                  <option value="Ke Solo" ${mutasiJenis === 'Ke Solo' ? 'selected' : ''}>${escapeHtml(I18N.t('keSolo'))}</option>
                  <option value="Pindah ke Bengkel" ${mutasiJenis === 'Pindah ke Bengkel' ? 'selected' : ''}>${escapeHtml(I18N.t('keBengkel'))}</option>
                  <option value="Pindah ke Rusak" ${mutasiJenis === 'Pindah ke Rusak' ? 'selected' : ''}>${escapeHtml(I18N.t('keRusak'))}</option>
                  <option value="Pindah ke Tidak Dipakai" ${mutasiJenis === 'Pindah ke Tidak Dipakai' ? 'selected' : ''}>${escapeHtml(I18N.t('keTidakDipakai'))}</option>
                </select>
              </div>` : ''}
            <div class="field-group">
              <label for="trx-mesin">${escapeHtml(I18N.t('trxPilihMesinLabel'))} *</label>
              <select id="trx-mesin" required>
                <option value="">${escapeHtml(I18N.t('pilihMesin'))}</option>
                ${state.mesin.map(m => `<option value="${escapeAttr(m.id_mesin)}">${escapeHtml(m.kode_barang)} · ${escapeHtml(m.sn_internal)} (Stok: ${m.qty} · ${escapeHtml(lokLabel(m.lokator_id))})</option>`).join('')}
              </select>
            </div>
            <div class="field-group">
              <label for="trx-tgl">${escapeHtml(I18N.t('trxTglLabel'))} *</label>
              <input id="trx-tgl" type="date" required value="${new Date().toISOString().slice(0, 10)}">
            </div>
            <div class="field-group">
              <label for="trx-qty">${escapeHtml(I18N.t('qty'))} *</label>
              <input id="trx-qty" type="number" min="1" value="1" required>
            </div>
            ${active === 'Pengeluaran' ? `
              <div class="field-group">
                <label for="trx-out-opsi">${escapeHtml(I18N.t('opsiPengeluaranLabel'))}</label>
                <select id="trx-out-opsi">
                  <option value="">-- ${escapeHtml(I18N.t('opsiPengeluaranLabel'))} --</option>
                  <option value="Dijual">${escapeHtml(I18N.t('opsiDijual'))}</option>
                  <option value="Dipinjamkan">${escapeHtml(I18N.t('opsiDipinjamkan'))}</option>
                  <option value="Perbaikan">${escapeHtml(I18N.t('opsiPerbaikan'))}</option>
                </select>
              </div>
              <div class="field-group">
                <label for="trx-out-sup">${escapeHtml(I18N.t('namaSupplierLabel'))}</label>
                <input id="trx-out-sup" type="text" list="trx-sup-list" placeholder="Macro Fai / JIAXING...">
                <datalist id="trx-sup-list">
                  <option value="Macro Fai"></option>
                  <option value="JIAXING TIANXI LUGGAGE CO.,LTD"></option>
                  ${state.supplier.map(s => `<option value="${escapeAttr(s.nama_supplier || '')}"></option>`).join('')}
                </datalist>
              </div>
              <div class="field-group">
                <label for="trx-bc">${escapeHtml(I18N.t('noAjuBcLabel'))}</label>
                <input id="trx-bc" type="search" list="trx-bc-list" value="" autocomplete="off">
                <datalist id="trx-bc-list">
                  ${state.dokumenBc.map(b => `<option value="${escapeAttr(b.no_aju || b.id_dokumen_bc || '')}"></option>`).join('')}
                </datalist>
              </div>` : ''}
            ${active === 'Pindah Lokasi' ? `
              <div class="field-group">
                <label for="trx-tujuan">Lokator Tujuan *</label>
                <select id="trx-tujuan" required>${state.lokator.map(l => `<option value="${escapeAttr(l.lokator_id)}">${escapeHtml(I18N.lokatorName(l))}</option>`).join('')}</select>
              </div>` : isSolo ? `<div class="field-group"><label>Lokator Tujuan</label><input type="text" value="Solo (Eksternal)" disabled></div>`
              : isRusak ? `<div class="field-group"><label>Status Tujuan</label><input type="text" value="${escapeAttr(I18N.t('statusRusak') + ' (' + I18N.t('lokatorTetap') + ')')}" disabled></div>`
              : isTidakDipakai ? `<div class="field-group"><label>Status Tujuan</label><input type="text" value="${escapeAttr(I18N.t('statusTidakDipakai') + ' (' + I18N.t('lokatorTetap') + ')')}" disabled></div>`
              : isBengkel ? `
                <div class="field-group">
                  <label for="trx-bengkel-opsi">${escapeHtml(I18N.t('bengkelOpsiLabel'))}</label>
                  <select id="trx-bengkel-opsi" required>
                    <option value="rusak">${escapeHtml(I18N.t('bengkelRusak'))}</option>
                    <option value="kembali">${escapeHtml(I18N.t('bengkelKembali'))}</option>
                  </select>
                </div>` : ''}
            ${isBengkel ? `
              <div class="field-group" id="trx-bengkel-jual-wrap" style="grid-column:1 / -1;">
                <label style="display:inline-flex;align-items:center;gap:8px;font-weight:600;">
                  <input id="trx-jual-sup" type="checkbox">
                  <span>${escapeHtml(I18N.t('jualKeSupplier'))}</span>
                </label>
                <div id="trx-pembeli-wrap" style="margin-top:8px;" hidden>
                  <label for="trx-pembeli">${escapeHtml(I18N.t('namaPembeli'))}</label>
                  <input id="trx-pembeli" type="text" placeholder="Contoh: Macro Fai / Nama Supplier">
                </div>
              </div>
              <div class="field-group" id="trx-bengkel-lok-wrap" hidden>
                <label for="trx-tujuan">Lokator Tujuan *</label>
                <select id="trx-tujuan">${state.lokator.map(l => `<option value="${escapeAttr(l.lokator_id)}">${escapeHtml(I18N.lokatorName(l))}</option>`).join('')}</select>
              </div>` : ''}
            <div class="field-group">
              <label for="trx-foto">${escapeHtml(I18N.t('trxFotoLabel'))}</label>
              <input id="trx-foto" type="file" accept="image/*" capture="environment">
            </div>
          </div>
          <div class="field-group">
            <label for="trx-ket">${escapeHtml(I18N.t('trxKetLabel'))}</label>
            <textarea id="trx-ket" placeholder="Tulis keterangan transaksi..."></textarea>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="submit" class="btn ${isRusak ? 'btn-danger' : isTidakDipakai ? 'btn-dark' : 'btn-primary'}">${escapeHtml(I18N.t('simpan'))}</button>
          </div>
        </form>
      </section>
    `;

    main.querySelectorAll('[data-tt]').forEach(btn => btn.addEventListener('click', () => {
      state.filters.trxTab = btn.dataset.tt;
      renderTransaksi(main);
    }));
    const mutasiSel = document.getElementById('trx-mutasi-jenis');
    if (mutasiSel) {
      mutasiSel.addEventListener('change', () => {
        state.filters.mutasiJenis = mutasiSel.value;
        renderTransaksi(main);
      });
    }

    if (isBengkel) {
      const opsiEl = document.getElementById('trx-bengkel-opsi');
      const jualWrap = document.getElementById('trx-bengkel-jual-wrap');
      const lokWrap = document.getElementById('trx-bengkel-lok-wrap');
      const jualChk = document.getElementById('trx-jual-sup');
      const pembeliWrap = document.getElementById('trx-pembeli-wrap');
      opsiEl.addEventListener('change', () => {
        const isKembali = opsiEl.value === 'kembali';
        jualWrap.hidden = isKembali;
        lokWrap.hidden = !isKembali;
        if (isKembali) { jualChk.checked = false; pembeliWrap.hidden = true; }
      });
      jualChk.addEventListener('change', () => {
        pembeliWrap.hidden = !jualChk.checked;
      });
    }

    document.getElementById('form-trx').addEventListener('submit', async e => {
      e.preventDefault();
      const idMesin = document.getElementById('trx-mesin').value;
      const qty = Number(document.getElementById('trx-qty').value) || 0;
      const target = state.mesin.find(m => m.id_mesin === idMesin);
      if (!target) { toast('Pilih mesin terlebih dahulu.', 'error'); return; }
      if (active === 'Pengeluaran' && qty > Number(target.qty)) {
        toast(`Stok tidak mencukupi. Stok tersedia: ${target.qty}`, 'error');
        return;
      }

      const opsiBengkel = document.getElementById('trx-bengkel-opsi') ? document.getElementById('trx-bengkel-opsi').value : 'rusak';
      const jualKeSup = document.getElementById('trx-jual-sup') ? document.getElementById('trx-jual-sup').checked : false;
      const pembeliNama = document.getElementById('trx-pembeli') ? document.getElementById('trx-pembeli').value.trim() : '';
      const opsiPengeluaran = document.getElementById('trx-out-opsi') ? document.getElementById('trx-out-opsi').value : '';
      const namaSupplierOut = document.getElementById('trx-out-sup') ? document.getElementById('trx-out-sup').value.trim() : '';
      let ketText = document.getElementById('trx-ket').value.trim();
      if (isBengkel && jualKeSup && pembeliNama) {
        ketText = (ketText ? ketText + ' | ' : '') + 'Dijual ke: ' + pembeliNama;
      }
      if (active === 'Pengeluaran') {
        const extra = [];
        if (opsiPengeluaran) extra.push('Jenis: ' + opsiPengeluaran);
        if (namaSupplierOut) extra.push('Supplier: ' + namaSupplierOut);
        if (extra.length) ketText = (ketText ? ketText + ' | ' : '') + extra.join(' · ');
      }

      const payload = {
        jenis_transaksi: active,
        id_mesin: idMesin,
        tanggal: document.getElementById('trx-tgl').value,
        qty,
        lokator_tujuan: document.getElementById('trx-tujuan') ? document.getElementById('trx-tujuan').value : (isSolo ? 'LOK-SLO' : target.lokator_id),
        opsi_bengkel: opsiBengkel,
        jual_ke_supplier: jualKeSup,
        opsi_pengeluaran: opsiPengeluaran,
        nama_supplier: namaSupplierOut,
        id_dokumen_bc: document.getElementById('trx-bc') ? document.getElementById('trx-bc').value.trim() : '',
        keterangan: ketText
      };

      const fileInp = document.getElementById('trx-foto');
      if (fileInp.files && fileInp.files[0]) {
        const compressed = await compressImage(fileInp.files[0]);
        if (!state.preview) {
          const up = await API.call('uploadFoto', { base64: compressed, kategori: 'Lampiran_Transaksi', filename: fileInp.files[0].name });
          if (up.success) payload.foto_bukti_url = up.data.url;
        }
      }

      if (state.preview) {
        const asal = target.lokator_id;
        if (active === 'Pemasukan') { target.qty += qty; target.lokator_id = payload.lokator_tujuan; target.status_kondisi = 'Aktif'; }
        else if (active === 'Pengeluaran') { target.qty -= qty; }
        else if (isRusak) { target.status_kondisi = 'Rusak'; }
        else if (isTidakDipakai) { target.status_kondisi = 'Tidak Dipakai'; }
        else if (isBengkel) {
          if (opsiBengkel === 'kembali') { target.lokator_id = payload.lokator_tujuan; target.status_kondisi = 'Aktif'; }
          else if (jualKeSup) { target.qty = Math.max(0, target.qty - qty); target.status_kondisi = 'Dijual ke Supplier'; }
          else { target.status_kondisi = 'Rusak'; }
        }
        else { target.lokator_id = payload.lokator_tujuan; target.status_kondisi = isSolo ? 'Di Solo' : 'Aktif'; }
        state.transaksi.unshift({
          id_transaksi: 'TRX-' + Date.now().toString().slice(-5),
          tanggal: payload.tanggal,
          jenis_transaksi: active,
          id_mesin: target.id_mesin,
          kode_barang: target.kode_barang,
          sn_internal: target.sn_internal,
          qty,
          lokator_asal: asal,
          lokator_tujuan: target.lokator_id,
          keterangan: payload.keterangan,
          dibuat_oleh: state.user.username
        });
        toast('Transaksi dicatat (pratinjau).', 'success');
        if (active === 'Pengeluaran' && opsiPengeluaran) target.status_kondisi = opsiPengeluaran;
        renderTransaksi(main);
        return;
      }

      const res = await API.call('saveTransaksi', payload);
      if (!res.success) { toast(res.message, 'error'); return; }
      if (res.data) {
        if (res.data.stokBaru !== undefined) target.qty = res.data.stokBaru;
        if (res.data.lokatorBaru) target.lokator_id = res.data.lokatorBaru;
        if (res.data.statusBaru) target.status_kondisi = res.data.statusBaru;
      }
      state.transaksi.unshift({
        id_transaksi: (res.data && res.data.id_transaksi) || ('TRX-' + Date.now()),
        tanggal: payload.tanggal,
        jenis_transaksi: active,
        id_mesin: target.id_mesin,
        kode_barang: target.kode_barang,
        sn_internal: target.sn_internal,
        qty,
        lokator_asal: target.lokator_id,
        lokator_tujuan: (res.data && res.data.lokatorBaru) || payload.lokator_tujuan,
        keterangan: payload.keterangan,
        dibuat_oleh: (state.user && state.user.username) || ''
      });
      persistSwrState();
      toast(res.message, 'success');
      renderTransaksi(main);
      bootFromServer({ silent: true, skipRender: true });
    });
  }

  function renderSto(main) {
    const canApprove = canSeePrices();
    const total = state.sto.length;
    const draft = state.sto.filter(s => s.status_approval === 'Draft').length;
    const selisih = state.sto.filter(s => Number(s.selisih) !== 0).length;

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navSto'))}</h1>
          <p class="page-desc">Verifikasi stok fisik dengan foto mesin dan validasi selisih oleh Manajer/Owner.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="btn-add-sto">Input Hasil STO</button>
        </div>
      </div>

      <section class="kpi-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">
        <div class="kpi-card"><span class="kpi-label">Total Baris STO</span><span class="kpi-value">${total}</span></div>
        <div class="kpi-card kpi-amber"><span class="kpi-label">Menunggu Approval</span><span class="kpi-value">${draft}</span></div>
        <div class="kpi-card kpi-danger"><span class="kpi-label">Ada Selisih</span><span class="kpi-value">${selisih}</span></div>
      </section>

      ${state.sto.length ? `
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>ID STO</th><th>Tanggal</th><th>Kode / SN</th><th>Lokator</th><th>Sistem</th><th>Fisik</th><th>Selisih</th><th>Kondisi</th><th>Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${state.sto.map(s => `
                <tr>
                  <td class="tabular"><strong>${escapeHtml(s.id_sto)}</strong></td>
                  <td class="tabular">${escapeHtml(s.tanggal_sto)}</td>
                  <td class="tabular">${escapeHtml(s.kode_barang)} / ${escapeHtml(s.sn_internal)}</td>
                  <td>${escapeHtml(lokLabel(s.lokator_id))}</td>
                  <td class="tabular">${s.stok_sistem}</td>
                  <td class="tabular"><strong>${s.stok_fisik}</strong></td>
                  <td><span class="pill ${Number(s.selisih) === 0 ? 'pill-aktif' : 'pill-rusak'} tabular">${Number(s.selisih) > 0 ? '+' : ''}${s.selisih}</span></td>
                  <td>${statusPill(s.kondisi_fisik)}</td>
                  <td><span class="pill ${s.status_approval === 'Disetujui' ? 'pill-aktif' : s.status_approval === 'Ditolak' ? 'pill-rusak' : 'pill-solo'}">${escapeHtml(s.status_approval)}</span></td>
                  <td>${canApprove && s.status_approval === 'Draft' ? `<button type="button" class="btn btn-primary btn-sm" data-review-sto="${escapeAttr(s.id_sto)}">Review</button>` : '-'}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="empty-state"><h3>Belum ada data STO</h3><p>Mulai pencatatan Stock Opname pertama untuk verifikasi fisik.</p></div>`}
    `;

    document.getElementById('btn-add-sto').addEventListener('click', openStoForm);
    main.querySelectorAll('[data-review-sto]').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = state.sto.find(x => x.id_sto === btn.dataset.reviewSto);
        if (s) openStoReview(s);
      });
    });
  }

  function openStoForm() {
    openModal('Input Stock Opname (STO)', `
      <form id="form-sto">
        <div class="field-group">
          <label for="sto-mesin">Mesin *</label>
          <select id="sto-mesin" required>
            <option value="">-- Pilih mesin --</option>
            ${state.mesin.map(m => `<option value="${escapeAttr(m.id_mesin)}" data-sys="${m.qty}">${escapeHtml(m.kode_barang)} · ${escapeHtml(m.sn_internal)} (Sistem: ${m.qty})</option>`).join('')}
          </select>
        </div>
        <div class="form-grid form-grid-2">
          <div class="field-group"><label for="sto-fisik">${escapeHtml(I18N.t('stokFisik'))} *</label><input id="sto-fisik" type="number" min="0" value="0" required></div>
          <div class="field-group">
            <label for="sto-kondisi">Kondisi Fisik</label>
            <select id="sto-kondisi">
              <option value="Aktif">${escapeHtml(I18N.t('statusAktif'))}</option>
              <option value="Rusak">${escapeHtml(I18N.t('statusRusak'))}</option>
              <option value="Tidak Dipakai">${escapeHtml(I18N.t('statusTidakDipakai'))}</option>
            </select>
          </div>
        </div>
        <div class="field-group"><label for="sto-foto">Foto Fisik STO (Kamera HP)</label><input id="sto-foto" type="file" accept="image/*" capture="environment"></div>
        <div class="field-group"><label for="sto-catatan">Catatan Pemeriksaan</label><textarea id="sto-catatan"></textarea></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn btn-secondary" id="sto-cancel">${escapeHtml(I18N.t('batal'))}</button>
          <button type="submit" class="btn btn-primary">Simpan Draft STO</button>
        </div>
      </form>
    `);
    document.getElementById('sto-cancel').addEventListener('click', closeModal);
    document.getElementById('form-sto').addEventListener('submit', async e => {
      e.preventDefault();
      const m = state.mesin.find(x => x.id_mesin === document.getElementById('sto-mesin').value);
      if (!m) return;
      const fisik = Number(document.getElementById('sto-fisik').value);
      let fotoUrl = '';
      const f = document.getElementById('sto-foto').files[0];
      if (f) {
        const compressed = await compressImage(f);
        if (state.preview) fotoUrl = compressed;
        else {
          const up = await API.call('uploadFoto', { base64: compressed, kategori: 'Foto_STO', filename: f.name });
          if (up.success) fotoUrl = up.data.url;
        }
      }
      const payload = {
        id_mesin: m.id_mesin,
        kode_barang: m.kode_barang,
        sn_internal: m.sn_internal,
        lokator_id: m.lokator_id,
        stok_sistem: Number(m.qty) || 0,
        stok_fisik: fisik,
        kondisi_fisik: document.getElementById('sto-kondisi').value,
        foto_sto_url: fotoUrl,
        catatan: document.getElementById('sto-catatan').value.trim()
      };
      if (state.preview) {
        state.sto.unshift({ ...payload, id_sto: 'STO-' + Date.now().toString().slice(-5), tanggal_sto: new Date().toISOString().slice(0, 10), selisih: fisik - payload.stok_sistem, petugas: state.user.username, status_approval: 'Draft' });
        toast('Draft STO tersimpan (pratinjau).', 'success');
        closeModal();
        renderCurrentRoute();
        return;
      }
      const res = await API.call('saveSto', payload);
      if (!res.success) { toast(res.message, 'error'); return; }
      toast(res.message, 'success');
      closeModal();
      await bootFromServer();
    });
  }

  function openStoReview(s) {
    const m = state.mesin.find(x => x.id_mesin === s.id_mesin);
    openModal(`Review Approval STO: ${s.id_sto}`, `
      <div class="two-col">
        <div>
          <div class="form-grid form-grid-2">
            <div class="card" style="padding:10px;text-align:center;">
              <div style="font-size:11px;font-weight:600;margin-bottom:6px;">Foto Master Sistem</div>
              ${m && m.foto_url ? `<img src="${escapeAttr(m.foto_url)}" alt="Foto master" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;">` : `<div style="padding:28px 8px;background:#f1f5f9;border-radius:6px;font-size:12px;color:#64748b;">Tidak ada foto</div>`}
            </div>
            <div class="card" style="padding:10px;text-align:center;">
              <div style="font-size:11px;font-weight:600;margin-bottom:6px;">Foto Fisik STO</div>
              ${s.foto_sto_url ? `<img src="${escapeAttr(s.foto_sto_url)}" alt="Foto STO" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;">` : `<div style="padding:28px 8px;background:#f1f5f9;border-radius:6px;font-size:12px;color:#64748b;">Belum diunggah</div>`}
            </div>
          </div>
          <p style="font-size:12px;color:#475569;margin-top:10px;"><strong>Catatan Operator:</strong> ${escapeHtml(s.catatan || '-')}</p>
        </div>
        <div>
          <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px;">
            <div class="kpi-card"><span class="kpi-label">Sistem</span><span class="kpi-value">${s.stok_sistem}</span></div>
            <div class="kpi-card"><span class="kpi-label">Fisik</span><span class="kpi-value">${s.stok_fisik}</span></div>
            <div class="kpi-card kpi-danger"><span class="kpi-label">Selisih</span><span class="kpi-value">${s.selisih}</span></div>
          </div>
          <div class="field-group">
            <label for="sto-rev-note">Catatan Reviewer (wajib jika menolak)</label>
            <textarea id="sto-rev-note" placeholder="Tulis hasil verifikasi atau alasan penolakan..."></textarea>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button type="button" class="btn btn-danger-outline" id="btn-sto-reject">${escapeHtml(I18N.t('tolak'))}</button>
            <button type="button" class="btn btn-success" id="btn-sto-approve">${escapeHtml(I18N.t('setujui'))}</button>
          </div>
        </div>
      </div>
    `);

    const decide = async decision => {
      const note = document.getElementById('sto-rev-note').value.trim();
      if (decision === 'Ditolak' && !note) { toast('Alasan penolakan wajib diisi.', 'error'); return; }
      if (state.preview) {
        s.status_approval = decision;
        if (decision === 'Disetujui' && m) {
          m.qty = s.stok_fisik;
          m.status_kondisi = s.kondisi_fisik === 'Rusak' ? 'Rusak' : s.kondisi_fisik === 'Tidak Dipakai' ? 'Tidak Dipakai' : 'Aktif';
        }
        toast('STO ' + decision.toLowerCase() + ' (pratinjau).', 'success');
        closeModal();
        renderCurrentRoute();
        return;
      }
      const res = await API.call('approveSto', { id_sto: s.id_sto, decision, catatan: note });
      if (!res.success) { toast(res.message, 'error'); return; }
      toast(res.message, 'success');
      closeModal();
      await bootFromServer();
    };

    document.getElementById('btn-sto-reject').addEventListener('click', () => decide('Ditolak'));
    document.getElementById('btn-sto-approve').addEventListener('click', () => decide('Disetujui'));
  }

  function renderMaster(main) {
    const tab = state.filters.masterTab;
    const isOwner = state.user && state.user.role === 'Owner';
    const showPrice = canSeePrices();

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navMaster'))}</h1>
          <p class="page-desc">Kelola Lokator, Supplier, Dokumen Aju / BC, dan utilitas Migrasi Database.</p>
        </div>
      </div>

      <div class="tabs" role="tablist">
        <button type="button" role="tab" class="tab-btn ${tab === 'bc' ? 'active' : ''}" data-mt="bc">Dokumen Aju / BC</button>
        <button type="button" role="tab" class="tab-btn ${tab === 'lokator' ? 'active' : ''}" data-mt="lokator">Lokator (${state.lokator.length})</button>
        <button type="button" role="tab" class="tab-btn ${tab === 'supplier' ? 'active' : ''}" data-mt="supplier">Supplier (${state.supplier.length})</button>
        ${isOwner ? `<button type="button" role="tab" class="tab-btn ${tab === 'migrasi' ? 'active' : ''}" data-mt="migrasi">Migrasi Database</button>` : ''}
      </div>

      <div id="master-body"></div>
    `;

    main.querySelectorAll('[data-mt]').forEach(btn => btn.addEventListener('click', () => { state.filters.masterTab = btn.dataset.mt; renderMaster(main); }));
    const body = document.getElementById('master-body');

    if (tab === 'lokator') {
      body.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;margin-bottom:10px;gap:8px;">
          <button type="button" class="btn btn-secondary" data-go="barcode">Cetak Barcode Semua Lokator</button>
          <button type="button" class="btn btn-primary" id="btn-add-lok">${escapeHtml(I18N.t('tambahLokator'))}</button>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Kode</th><th>Nama Indonesia</th><th>Nama Mandarin (中文)</th><th>Kategori</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>${state.lokator.map(l => {
            const isAktif = String(l.aktif).toUpperCase() !== 'FALSE';
            return `
            <tr>
              <td class="tabular"><strong>${escapeHtml(l.kode_lokator)}</strong></td>
              <td>${escapeHtml(l.nama_lokator)}</td>
              <td>${escapeHtml(l.nama_lokator_zh)}</td>
              <td><span class="pill ${l.kategori === 'Rusak' ? 'pill-rusak' : l.kategori === 'Eksternal' ? 'pill-solo' : 'pill-bc40'}">${escapeHtml(l.kategori)}</span></td>
              <td><span class="pill ${isAktif ? 'pill-aktif' : 'pill-rusak'}">${escapeHtml(isAktif ? I18N.t('aktifLabel') : I18N.t('nonaktifLabel'))}</span></td>
              <td>
                <div class="row-actions">
                  <button type="button" class="btn btn-secondary btn-sm" data-edit-lok="${escapeAttr(l.lokator_id)}">Edit</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-bc-lok="${escapeAttr(l.lokator_id)}">Cetak Barcode</button>
                </div>
              </td>
            </tr>`;
          }).join('')}
          </tbody>
        </table></div>
      `;
      body.querySelector('[data-go="barcode"]').addEventListener('click', () => { state.filters.barcodeTab = 'lokator'; navigate('barcode'); });
      body.querySelectorAll('[data-edit-lok]').forEach(btn => btn.addEventListener('click', () => {
        const lok = state.lokator.find(l => l.lokator_id === btn.dataset.editLok);
        if (lok) openLokatorForm(lok);
      }));
      body.querySelectorAll('[data-bc-lok]').forEach(btn => btn.addEventListener('click', () => printLokatorBarcode(btn.dataset.bcLok)));
      document.getElementById('btn-add-lok').addEventListener('click', () => openLokatorForm());
    } else if (tab === 'supplier') {
      body.innerHTML = `
        <div style="display:flex;justify-content:flex-end;margin-bottom:10px;">
          <button type="button" class="btn btn-primary" id="btn-add-sup">Tambah Supplier</button>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Nama Supplier</th><th>Asal</th><th>Negara</th><th>Kontak</th><th>Alamat</th></tr></thead>
          <tbody>${state.supplier.map(s => `
            <tr><td><strong>${escapeHtml(s.nama_supplier)}</strong></td><td>${escapeHtml(s.asal_supplier)}</td><td>${escapeHtml(s.negara)}</td><td class="tabular">${escapeHtml(s.kontak)}</td><td>${escapeHtml(s.alamat)}</td></tr>`).join('') || '<tr><td colspan="5">Belum ada data supplier.</td></tr>'}
          </tbody>
        </table></div>
      `;
      document.getElementById('btn-add-sup').addEventListener('click', openSupplierForm);
    } else if (tab === 'migrasi' && isOwner) {
      body.innerHTML = `
        <section class="card" style="max-width:720px;">
          <h2 class="card-title">Migrasi &amp; Delta-Sync Spreadsheet Lama</h2>
          <p class="card-sub" style="margin-bottom:12px;">Spreadsheet sumber hanya dibaca, tidak pernah diubah. Jalankan Dry-Run (Pindai) terlebih dahulu sebelum sinkronisasi.</p>
          <div class="field-group">
            <label for="mig-src">ID atau URL Spreadsheet LAMA</label>
            <input id="mig-src" type="text" placeholder="https://docs.google.com/spreadsheets/d/...">
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <button type="button" class="btn btn-secondary" id="btn-mig-dry">Pindai (Dry-Run)</button>
            <button type="button" class="btn btn-primary" id="btn-mig-run">Jalankan Migrasi</button>
          </div>
          <div id="mig-result"></div>
        </section>
      `;
      const runMig = async dryRun => {
        const src = document.getElementById('mig-src').value.trim();
        if (!src) { toast('Masukkan ID atau URL spreadsheet lama.', 'error'); return; }
        if (state.preview) {
          toast('Migrasi memerlukan koneksi backend GAS aktif.', 'warning');
          return;
        }
        const res = await API.call('migrasi.run', { sourceIdOrUrl: src, dryRun });
        if (!res.success) { toast(res.message, 'error'); return; }
        document.getElementById('mig-result').innerHTML = `
          <div class="table-wrap"><table class="compact-table">
            <thead><tr><th>Sheet</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead>
            <tbody>${(res.data.results || []).map(r => `<tr><td>${escapeHtml(r.target)}</td><td class="tabular">${r.inserted}</td><td class="tabular">${r.updated}</td><td class="tabular">${r.skipped}</td></tr>`).join('')}</tbody>
          </table></div>
        `;
        toast(dryRun ? 'Dry-run selesai.' : 'Migrasi selesai.', 'success');
      };
      document.getElementById('btn-mig-dry').addEventListener('click', () => runMig(true));
      document.getElementById('btn-mig-run').addEventListener('click', () => runMig(false));
    } else {
      body.innerHTML = `
        <div style="display:flex;justify-content:flex-end;margin-bottom:10px;">
          <button type="button" class="btn btn-primary" id="btn-add-bc">Tambah Dokumen BC</button>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Jenis BC</th><th>No. Aju</th><th>Tgl Aju</th><th>No. Pendaftaran</th><th>Tgl BC</th><th>ATA</th><th>Supplier</th>${showPrice ? '<th>Harga Total (Owner/Manajer)</th>' : ''}<th>Aksi</th></tr></thead>
          <tbody>${state.dokumenBc.map(b => `
            <tr>
              <td>${bcPill(b.jenis_bc)}</td>
              <td class="tabular"><strong>${escapeHtml(b.no_aju)}</strong></td>
              <td class="tabular">${escapeHtml(b.tgl_aju)}</td>
              <td class="tabular">${escapeHtml(b.no_pendaftaran)}</td>
              <td class="tabular">${escapeHtml(b.tgl_bc)}</td>
              <td class="tabular">${escapeHtml(b.ata)}</td>
              <td>${escapeHtml(supplierTextLabel(b.id_supplier))}</td>
              ${showPrice ? `<td class="tabular"><strong>${escapeHtml(formatMoney(b.harga_total_usd, b.harga_total_idr))}</strong></td>` : ''}
              <td><button type="button" class="btn btn-secondary btn-sm" data-edit-bc="${escapeAttr(b.id_dokumen_bc)}">Edit</button></td>
            </tr>`).join('') || `<tr><td colspan="${showPrice ? 9 : 8}">Belum ada dokumen BC.</td></tr>`}
          </tbody>
        </table></div>
      `;
      document.getElementById('btn-add-bc').addEventListener('click', () => openBcForm());
      body.querySelectorAll('[data-edit-bc]').forEach(btn => btn.addEventListener('click', () => {
        const b = state.dokumenBc.find(x => x.id_dokumen_bc === btn.dataset.editBc);
        if (b) openBcForm(b);
      }));
    }
  }

  function openLokatorForm(existing) {
    const isEdit = !!(existing && existing.lokator_id);
    const l = isEdit ? existing : {};
    const aktifVal = String(l.aktif).toUpperCase() !== 'FALSE';
    openModal(isEdit ? `${I18N.t('editLokator')}: ${l.nama_lokator}` : I18N.t('tambahLokator'), `
      <form id="form-lok">
        <div class="form-grid form-grid-2">
          <div class="field-group"><label for="fl-kode">Kode Lokator *</label><input id="fl-kode" type="text" required placeholder="Contoh: PR4" value="${escapeAttr(l.kode_lokator || '')}"></div>
          <div class="field-group">
            <label for="fl-kat">Kategori</label>
            <select id="fl-kat">
              ${['Produksi', 'Gudang', 'Rusak', 'Eksternal'].map(k => `<option value="${k}" ${(l.kategori || 'Produksi') === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
          <div class="field-group"><label for="fl-nama">Nama Indonesia *</label><input id="fl-nama" type="text" required placeholder="Perakitan 4" value="${escapeAttr(l.nama_lokator || '')}"></div>
          <div class="field-group"><label for="fl-zh">Nama Mandarin (中文)</label><input id="fl-zh" type="text" placeholder="装配四线" value="${escapeAttr(l.nama_lokator_zh || '')}"></div>
          ${isEdit ? `
            <div class="field-group">
              <label for="fl-aktif">Status Lokator</label>
              <select id="fl-aktif">
                <option value="TRUE" ${aktifVal ? 'selected' : ''}>${escapeHtml(I18N.t('aktifLabel'))}</option>
                <option value="FALSE" ${!aktifVal ? 'selected' : ''}>${escapeHtml(I18N.t('nonaktifLabel'))}</option>
              </select>
            </div>` : ''}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap;">
          <div>
            ${isEdit && canSeePrices() ? `<button type="button" class="btn btn-danger-outline" id="fl-delete">Hapus Lokator</button>` : ''}
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-secondary" id="fl-cancel">${escapeHtml(I18N.t('batal'))}</button>
            <button type="submit" class="btn btn-primary">${escapeHtml(I18N.t('simpan'))}</button>
          </div>
        </div>
      </form>
    `);
    document.getElementById('fl-cancel').addEventListener('click', closeModal);
    const delLokBtn = document.getElementById('fl-delete');
    if (delLokBtn) delLokBtn.addEventListener('click', () => confirmDeleteLokator(l));
    document.getElementById('form-lok').addEventListener('submit', async e => {
      e.preventDefault();
      const kode = document.getElementById('fl-kode').value.trim().toUpperCase();
      const nama = document.getElementById('fl-nama').value.trim();
      const namaZh = document.getElementById('fl-zh').value.trim() || nama;
      const kat = document.getElementById('fl-kat').value;
      const isAktif = isEdit ? document.getElementById('fl-aktif').value === 'TRUE' : true;
      const payload = {
        lokator_id: isEdit ? l.lokator_id : ('LOK-' + kode),
        kode_lokator: kode,
        nama_lokator: nama,
        nama_lokator_zh: namaZh,
        kategori: kat,
        aktif: isAktif
      };
      if (state.preview) {
        if (isEdit) {
          Object.assign(existing, { ...payload, aktif: isAktif ? 'TRUE' : 'FALSE' });
          toast('Lokator diperbarui (pratinjau).', 'success');
        } else {
          state.lokator.push({ ...payload, aktif: 'TRUE' });
          toast('Lokator ditambahkan (pratinjau).', 'success');
        }
        closeModal();
        renderCurrentRoute();
        return;
      }
      const res = await API.call('saveLokator', payload);
      if (!res.success) { toast(res.message, 'error'); return; }
      toast(res.message || (isEdit ? 'Lokator diperbarui.' : 'Lokator ditambahkan.'), 'success');
      closeModal();
      await bootFromServer();
    });
  }

  function confirmDeleteLokator(l) {
    if (!canSeePrices()) {
      toast('Hanya Owner atau Manajer yang dapat menghapus lokator.', 'warning');
      return;
    }
    const usedCount = state.mesin.filter(m => String(m.lokator_id || '') === String(l.lokator_id || '')).length;
    openModal('Konfirmasi Hapus Lokator', `
      <div>
        ${usedCount > 0 ? `
          <div class="notice-banner notice-error">
            <span>Lokator <strong>${escapeHtml(l.nama_lokator)}</strong> tidak dapat dihapus karena masih digunakan oleh <strong>${usedCount} data mesin</strong>. Pindahkan mesin terlebih dahulu atau ubah Status Lokator menjadi Nonaktif.</span>
          </div>` : `
          <div class="notice-banner notice-error">
            <span>Lokator berikut akan dihapus permanen dari Master Data. Tindakan ini khusus Owner dan Manajer.</span>
          </div>`}
        <div class="card" style="background:#f8fafc;margin-bottom:14px;">
          <div><strong>${escapeHtml(l.kode_lokator || '')}</strong> : ${escapeHtml(l.nama_lokator || '')}</div>
          <div style="font-size:12px;color:#475569;margin-top:4px;">
            Mandarin: ${escapeHtml(l.nama_lokator_zh || '-')} | Kategori: ${escapeHtml(l.kategori || '-')} | Mesin: ${usedCount}
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn btn-secondary" id="del-l-cancel">${escapeHtml(I18N.t('batal'))}</button>
          <button type="button" class="btn btn-danger" id="del-l-confirm" ${usedCount > 0 ? 'disabled' : ''}>Hapus Permanen</button>
        </div>
      </div>
    `);
    document.getElementById('del-l-cancel').addEventListener('click', () => openLokatorForm(l));
    document.getElementById('del-l-confirm').addEventListener('click', async e => {
      if (usedCount > 0) return;
      const btn = e.currentTarget;
      btn.disabled = true;
      if (state.preview) {
        state.lokator = state.lokator.filter(x => x.lokator_id !== l.lokator_id);
        toast('Lokator dihapus (pratinjau).', 'success');
        closeModal();
        renderCurrentRoutePreserveScroll();
        return;
      }
      const prevIdx = state.lokator.findIndex(x => x.lokator_id === l.lokator_id);
      const prevRow = prevIdx >= 0 ? { ...state.lokator[prevIdx] } : null;
      if (prevIdx >= 0) state.lokator.splice(prevIdx, 1);
      persistSwrState();
      closeModal();
      renderCurrentRoutePreserveScroll();
      toast('Menghapus lokator...', 'info');
      try {
        const res = await API.call('deleteLokator', { lokator_id: l.lokator_id });
        if (!res.success) {
          if (prevRow) state.lokator.splice(prevIdx, 0, prevRow);
          persistSwrState();
          if (document.getElementById('modal-root').hidden) renderCurrentRoutePreserveScroll();
          toast(res.message || 'Gagal menghapus lokator.', 'error');
          return;
        }
        toast(res.message || 'Lokator berhasil dihapus.', 'success');
      } catch (err) {
        if (prevRow) state.lokator.splice(prevIdx, 0, prevRow);
        persistSwrState();
        if (document.getElementById('modal-root').hidden) renderCurrentRoutePreserveScroll();
        toast('Gagal menghapus lokator. Periksa koneksi internet.', 'error');
      }
    });
  }

  function openSupplierForm() {
    openModal('Tambah Supplier', `
      <form id="form-sup">
        <div class="form-grid form-grid-2">
          <div class="field-group"><label for="fs-nama">Nama Supplier *</label><input id="fs-nama" type="text" required></div>
          <div class="field-group"><label for="fs-asal">Asal</label><select id="fs-asal"><option value="Lokal">Lokal</option><option value="Import">Import</option></select></div>
          <div class="field-group"><label for="fs-neg">Negara</label><input id="fs-neg" type="text" value="Indonesia"></div>
          <div class="field-group"><label for="fs-kon">Kontak</label><input id="fs-kon" type="text"></div>
        </div>
        <div class="field-group"><label for="fs-alm">Alamat</label><textarea id="fs-alm"></textarea></div>
        <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">${escapeHtml(I18N.t('simpan'))}</button></div>
      </form>
    `);
    document.getElementById('form-sup').addEventListener('submit', async e => {
      e.preventDefault();
      const payload = {
        nama_supplier: document.getElementById('fs-nama').value.trim(),
        asal_supplier: document.getElementById('fs-asal').value,
        negara: document.getElementById('fs-neg').value.trim(),
        kontak: document.getElementById('fs-kon').value.trim(),
        alamat: document.getElementById('fs-alm').value.trim()
      };
      if (state.preview) {
        state.supplier.push({ ...payload, id_supplier: 'SUP-' + Date.now(), aktif: 'TRUE' });
        toast('Supplier ditambahkan (pratinjau).', 'success');
        closeModal();
        renderCurrentRoute();
        return;
      }
      const res = await API.call('saveSupplier', payload);
      if (!res.success) { toast(res.message, 'error'); return; }
      toast(res.message, 'success');
      closeModal();
      await bootFromServer();
    });
  }

  function openBcForm(existing) {
    const isEdit = !!(existing && existing.id_dokumen_bc);
    const b = isEdit ? existing : {};
    const showPrice = canSeePrices();
    const curJenis = b.jenis_bc === 'BC 4.0' ? 'BC 4.0' : 'BC 2.3';
    openModal(isEdit ? `Edit Dokumen Aju / BC: ${b.no_aju || ''}` : 'Tambah Dokumen Aju / BC', `
      <form id="form-bc">
        <div class="form-grid form-grid-2">
          <div class="field-group"><label for="fb-jenis">Jenis BC</label><select id="fb-jenis"><option value="BC 2.3" ${curJenis === 'BC 2.3' ? 'selected' : ''}>BC 2.3 (Import - USD)</option><option value="BC 4.0" ${curJenis === 'BC 4.0' ? 'selected' : ''}>BC 4.0 (Lokal - IDR)</option></select></div>
          <div class="field-group"><label for="fb-aju">No. Aju *</label><input id="fb-aju" type="text" required value="${escapeAttr(b.no_aju || '')}"></div>
          <div class="field-group"><label for="fb-tgl-aju">Tgl Aju</label><input id="fb-tgl-aju" type="date" value="${escapeAttr(b.tgl_aju || '')}"></div>
          <div class="field-group"><label for="fb-daftar">No. Pendaftaran</label><input id="fb-daftar" type="text" value="${escapeAttr(b.no_pendaftaran || '')}"></div>
          <div class="field-group"><label for="fb-tgl-bc">Tgl BC</label><input id="fb-tgl-bc" type="date" value="${escapeAttr(b.tgl_bc || '')}"></div>
          <div class="field-group"><label for="fb-ata">ATA (Kedatangan Aktual)</label><input id="fb-ata" type="date" value="${escapeAttr(b.ata || '')}"></div>
          <div class="field-group">
            <label for="fb-sup">Supplier</label>
            <input id="fb-sup" type="text" value="${escapeAttr(b.id_supplier || '')}">
          </div>
        </div>
        ${showPrice ? `
          <div class="price-gate-box">
            <div class="price-gate-head"><span>Nilai Total Dokumen</span><span class="pill pill-lock">${escapeHtml(I18N.t('ownerManagerOnly'))}</span></div>
            <div id="fb-price-bc23" class="form-grid form-grid-2" ${curJenis === 'BC 2.3' ? '' : 'hidden'}>
              <div class="field-group" style="margin:0;"><label for="fb-usd">Total USD (BC 2.3 Import)</label><input id="fb-usd" type="text" inputmode="decimal" class="tabular" placeholder="Contoh: 50245,75" value="${escapeAttr(curJenis === 'BC 2.3' ? formatPriceInput(b.harga_total_usd) : '0')}"></div>
              <div class="field-group" style="margin:0;"><label for="fb-idr-23">Total IDR (BC 2.3 Import)</label><input id="fb-idr-23" type="text" inputmode="decimal" class="tabular" placeholder="Contoh: 829494705,50" value="${escapeAttr(curJenis === 'BC 2.3' ? formatPriceInput(b.harga_total_idr) : '0')}"></div>
            </div>
            <div id="fb-price-bc40" class="form-grid" ${curJenis === 'BC 4.0' ? '' : 'hidden'}>
              <div class="field-group" style="margin:0;max-width:340px;"><label for="fb-idr-40">Total IDR (BC 4.0 Lokal)</label><input id="fb-idr-40" type="text" inputmode="decimal" class="tabular" placeholder="Contoh: 15000000,50" value="${escapeAttr(curJenis === 'BC 4.0' ? formatPriceInput(b.harga_total_idr) : '0')}"></div>
            </div>
            <p style="margin:8px 0 0;font-size:12px;color:#475569;">Bisa memakai tanda koma (,) atau titik (.) untuk angka desimal.</p>
          </div>` : ''}
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-secondary" id="fb-cancel">${escapeHtml(I18N.t('batal'))}</button>
          <button type="submit" class="btn btn-primary">${escapeHtml(I18N.t('simpan'))}</button>
        </div>
      </form>
    `);
    document.getElementById('fb-cancel').addEventListener('click', closeModal);
    const fbJenisEl = document.getElementById('fb-jenis');
    if (showPrice && fbJenisEl) {
      fbJenisEl.addEventListener('change', () => {
        const is23 = fbJenisEl.value === 'BC 2.3';
        document.getElementById('fb-price-bc23').hidden = !is23;
        document.getElementById('fb-price-bc40').hidden = is23;
      });
    }
    document.getElementById('form-bc').addEventListener('submit', async e => {
      e.preventDefault();
      const jenis = document.getElementById('fb-jenis').value;
      const payload = {
        id_dokumen_bc: isEdit ? b.id_dokumen_bc : '',
        jenis_bc: jenis,
        no_aju: document.getElementById('fb-aju').value.trim(),
        tgl_aju: document.getElementById('fb-tgl-aju').value,
        no_pendaftaran: document.getElementById('fb-daftar').value.trim(),
        tgl_bc: document.getElementById('fb-tgl-bc').value,
        ata: document.getElementById('fb-ata').value,
        id_supplier: document.getElementById('fb-sup').value.trim()
      };
      if (showPrice) {
        if (jenis === 'BC 2.3') {
          const usdVal = parsePriceInput(document.getElementById('fb-usd').value);
          const idrVal = parsePriceInput(document.getElementById('fb-idr-23').value);
          if (isNaN(usdVal) || isNaN(idrVal)) {
            toast('Format total USD/IDR tidak valid. Gunakan angka dan koma/titik desimal.', 'error');
            return;
          }
          payload.harga_total_usd = usdVal;
          payload.harga_total_idr = idrVal;
        } else {
          const idrVal = parsePriceInput(document.getElementById('fb-idr-40').value);
          if (isNaN(idrVal)) {
            toast('Format total IDR tidak valid. Gunakan angka dan koma/titik desimal.', 'error');
            return;
          }
          payload.harga_total_usd = 0;
          payload.harga_total_idr = idrVal;
        }
      }
      if (state.preview) {
        if (isEdit) {
          Object.assign(existing, { ...payload, mata_uang: jenis === 'BC 2.3' ? 'USD' : 'IDR' });
          toast('Dokumen BC diperbarui (pratinjau).', 'success');
        } else {
          state.dokumenBc.push({ ...payload, id_dokumen_bc: 'BC-' + Date.now(), mata_uang: jenis === 'BC 2.3' ? 'USD' : 'IDR' });
          toast('Dokumen BC ditambahkan (pratinjau).', 'success');
        }
        closeModal();
        renderCurrentRoutePreserveScroll();
        return;
      }
      const res = await API.call('saveDokumenBc', payload);
      if (!res.success) { toast(res.message, 'error'); return; }
      toast(res.message || (isEdit ? 'Dokumen BC diperbarui.' : 'Dokumen BC ditambahkan.'), 'success');
      closeModal();
      await bootFromServer();
    });
  }

  function printLokatorBarcode(lokatorId) {
    const lok = lokById(lokatorId);
    if (!lok) return;
    const jumlah = state.mesin.filter(m => m.lokator_id === lok.lokator_id).reduce((a, b) => a + (Number(b.qty) || 0), 0);
    window.StrukUI.pratinjau({
      kodeTemplate: 'LOKATOR_BARCODE',
      judul: 'Cetak Barcode Lokator: ' + lok.nama_lokator,
      data: {
        KODE_LOKATOR: lok.kode_lokator,
        NAMA_LOKATOR: lok.nama_lokator,
        NAMA_LOKATOR_ZH: lok.nama_lokator_zh || '',
        KATEGORI: lok.kategori,
        JUMLAH_MESIN: jumlah,
        BARCODE_VALUE: 'LOK-' + lok.kode_lokator,
        QR_VALUE: 'LOK:' + lok.kode_lokator
      }
    });
  }

  function renderBarcode(main) {
    const activeTab = 'sn';
    const isOwner = state.user && state.user.role === 'Owner';

    main.innerHTML = `
      <div class="page-header no-print">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navBarcode'))}</h1>
          <p class="page-desc">Buat dan cetak label barcode Code128 untuk kode SN Internal barang (58/80mm atau A4).</p>
        </div>
        <div class="page-actions">
          ${isOwner ? `<button type="button" class="btn btn-secondary" id="btn-edit-tpl">Editor Template Label</button>` : ''}
          <button type="button" class="btn btn-primary" id="btn-print-all-bar">Cetak Semua di Halaman</button>
        </div>
      </div>

      <div id="barcode-body"></div>
    `;

    document.getElementById('btn-print-all-bar').addEventListener('click', () => window.print());
    const editBtn = document.getElementById('btn-edit-tpl');
    if (editBtn) editBtn.addEventListener('click', openTemplateEditor);

    const body = document.getElementById('barcode-body');

    if (activeTab === 'sn') {
      const q = (state.filters.barcodeSnQ || '').trim().toLowerCase();
      const machines = state.mesin.filter(m => {
        if (!q) return true;
        return [m.kode_barang, m.nama_barang, m.nama_indonesia, m.sn_internal, lokLabel(m.lokator_id)].join(' ').toLowerCase().includes(q);
      });
      const genVal = (state.filters.barcodeGenSn || '').trim().toUpperCase();
      const genLbl = (state.filters.barcodeGenLabel || '').trim();

      body.innerHTML = `
        <section class="card no-print" style="margin-bottom:16px;">
          <div class="card-header">
            <div>
              <h2 class="card-title">${escapeHtml(I18N.t('generatorSn'))}</h2>
              <p class="card-sub">Ketik angka atau kode SN Internal untuk langsung diubah menjadi barcode barang Code128 siap scan.</p>
            </div>
          </div>
          <div class="two-col" style="align-items:center;">
            <div>
              <div class="field-group">
                <label for="gen-sn-input">Kode / Angka SN Internal *</label>
                <input id="gen-sn-input" type="text" value="${escapeAttr(state.filters.barcodeGenSn)}" placeholder="Contoh: 2026120001 atau INT-2026-001">
              </div>
              <div class="field-group">
                <label for="gen-sn-label">Nama Barang (opsional)</label>
                <input id="gen-sn-label" type="text" value="${escapeAttr(state.filters.barcodeGenLabel)}" placeholder="Contoh: Mesin Jahit Industri">
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm" id="btn-gen-svg">${escapeHtml(I18N.t('unduhSvg'))}</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-gen-png">${escapeHtml(I18N.t('unduhPng'))}</button>
                <button type="button" class="btn btn-primary btn-sm" id="btn-gen-print">${escapeHtml(I18N.t('cetakBarcode'))}</button>
              </div>
            </div>
            <div id="gen-sn-stage" class="sn-barcode-preview">
              ${genVal
                ? `${genLbl ? `<div style="font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(genLbl)}</div>` : ''}${window.StrukEngine.code128Svg(genVal, 64, { showText: true, barWidth: 2 })}`
                : `<span style="font-size:13px;color:#64748b;">Masukkan angka/kode SN Internal di kiri untuk menghasilkan barcode.</span>`}
            </div>
          </div>
        </section>

        <section class="card no-print" style="margin-bottom:16px;">
          <div class="field-group" style="margin:0;max-width:420px;">
            <label for="bar-sn-search">Cari Mesin Terdaftar</label>
            <input id="bar-sn-search" type="search" value="${escapeAttr(state.filters.barcodeSnQ)}" placeholder="Kode barang, nama, SN Internal, lokator...">
          </div>
        </section>

        ${machines.length ? `
          <div class="barcode-grid">
            ${machines.map(m => {
              const code = String(m.sn_internal || m.kode_barang || '').trim();
              return `
                <div class="label-tag">
                  <div style="width:100%;display:flex;justify-content:space-between;font-size:10px;font-weight:600;color:#475569;">
                    <span>${escapeHtml(m.kode_barang)}</span><span>${escapeHtml(lokLabel(m.lokator_id))}</span>
                  </div>
                  <div class="label-tag-name">${escapeHtml(m.nama_indonesia || m.nama_barang)}</div>
                  ${window.StrukEngine.code128Svg(code, 48, { showText: true, barWidth: 2 })}
                  <div style="width:100%;display:flex;gap:6px;" class="no-print">
                    <button type="button" class="btn btn-secondary btn-sm" style="flex:1;" data-dl-sn="${escapeAttr(m.id_mesin)}">PNG</button>
                    <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-print-sn="${escapeAttr(m.id_mesin)}">Cetak</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        ` : `<div class="empty-state"><h3>Belum ada data mesin</h3><p>Tambahkan mesin di menu Inventori atau gunakan Generator Barcode SN Internal di atas.</p></div>`}
      `;

      const updateGenStage = () => {
        const v = (document.getElementById('gen-sn-input').value || '').trim().toUpperCase();
        const l = (document.getElementById('gen-sn-label').value || '').trim();
        state.filters.barcodeGenSn = v;
        state.filters.barcodeGenLabel = l;
        const st = document.getElementById('gen-sn-stage');
        st.innerHTML = v
          ? `${l ? `<div style="font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(l)}</div>` : ''}${window.StrukEngine.code128Svg(v, 64, { showText: true, barWidth: 2 })}`
          : `<span style="font-size:13px;color:#64748b;">Masukkan angka/kode SN Internal di kiri untuk menghasilkan barcode.</span>`;
      };
      document.getElementById('gen-sn-input').addEventListener('input', updateGenStage);
      document.getElementById('gen-sn-label').addEventListener('input', updateGenStage);
      document.getElementById('btn-gen-svg').addEventListener('click', () => {
        const v = state.filters.barcodeGenSn.trim().toUpperCase();
        if (!v) { toast('Masukkan kode SN Internal dulu.', 'warning'); return; }
        window.StrukEngine.downloadBarcodeSvg(v, 'Barcode_SN_' + v);
      });
      document.getElementById('btn-gen-png').addEventListener('click', () => {
        const v = state.filters.barcodeGenSn.trim().toUpperCase();
        if (!v) { toast('Masukkan kode SN Internal dulu.', 'warning'); return; }
        window.StrukEngine.downloadBarcodePng(v, 'Barcode_SN_' + v, state.filters.barcodeGenLabel);
      });
      document.getElementById('btn-gen-print').addEventListener('click', () => {
        const v = state.filters.barcodeGenSn.trim().toUpperCase();
        if (!v) { toast('Masukkan kode SN Internal dulu.', 'warning'); return; }
        printSnBarcode({ sn_internal: v, kode_barang: '-', nama_indonesia: state.filters.barcodeGenLabel || 'BARANG WMS', lokator_id: '-' });
      });
      document.getElementById('bar-sn-search').addEventListener('input', e => {
        state.filters.barcodeSnQ = e.target.value;
        renderBarcode(main);
        const inp = document.getElementById('bar-sn-search');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      });
      body.querySelectorAll('[data-dl-sn]').forEach(btn => btn.addEventListener('click', () => {
        const m = state.mesin.find(x => x.id_mesin === btn.dataset.dlSn);
        if (!m) return;
        const code = String(m.sn_internal || m.kode_barang || '').trim();
        window.StrukEngine.downloadBarcodePng(code, 'Barcode_SN_' + code, m.nama_indonesia || m.kode_barang);
      }));
      body.querySelectorAll('[data-print-sn]').forEach(btn => btn.addEventListener('click', () => {
        const m = state.mesin.find(x => x.id_mesin === btn.dataset.printSn);
        if (m) printSnBarcode(m);
      }));
      return;
    }

    const cat = state.filters.barcodeCat;
    const list = state.lokator.filter(l => !cat || l.kategori === cat);
    body.innerHTML = `
      <div class="field-group no-print" style="max-width:280px;">
        <label for="bar-lok-cat">Filter Kategori Lokator</label>
        <select id="bar-lok-cat">
          <option value="">Semua Kategori (${state.lokator.length})</option>
          ${['Produksi', 'Gudang', 'Rusak', 'Eksternal'].map(c => `<option value="${c}" ${cat === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="barcode-grid">
        ${list.map(l => {
          const qty = state.mesin.filter(m => m.lokator_id === l.lokator_id).reduce((a, b) => a + (Number(b.qty) || 0), 0);
          return `
            <div class="label-tag">
              <div style="width:100%;display:flex;justify-content:space-between;font-size:10px;font-weight:600;color:#475569;">
                <span>WMS MESIN</span><span>${escapeHtml(l.kategori)}</span>
              </div>
              <div class="label-tag-code">${escapeHtml(l.kode_lokator)}</div>
              <div class="label-tag-name">${escapeHtml(l.nama_lokator)}</div>
              <div class="label-tag-zh">${escapeHtml(l.nama_lokator_zh)}</div>
              ${window.StrukEngine.code128Svg('LOK-' + l.kode_lokator, 44, { showText: true })}
              <div class="tabular" style="font-size:11px;color:#475569;">${qty} unit</div>
              <div style="width:100%;display:flex;gap:6px;" class="no-print">
                <button type="button" class="btn btn-secondary btn-sm" style="flex:1;" data-dl-lok="${escapeAttr(l.lokator_id)}">PNG</button>
                <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-print-lok="${escapeAttr(l.lokator_id)}">Cetak</button>
              </div>
            </div>`;
        }).join('')}
      </div>
    `;
    document.getElementById('bar-lok-cat').addEventListener('change', e => { state.filters.barcodeCat = e.target.value; renderBarcode(main); });
    body.querySelectorAll('[data-dl-lok]').forEach(btn => btn.addEventListener('click', () => {
      const lok = lokById(btn.dataset.dlLok);
      if (lok) window.StrukEngine.downloadBarcodePng('LOK-' + lok.kode_lokator, 'Barcode_Lokator_' + lok.kode_lokator, lok.nama_lokator);
    }));
    body.querySelectorAll('[data-print-lok]').forEach(btn => btn.addEventListener('click', () => printLokatorBarcode(btn.dataset.printLok)));
  }

  function openTemplateEditor() {
    const tpl = window.StrukPrinter.getTemplate('LOKATOR_BARCODE');
    openModal('Editor Template Barcode Lokator (Owner)', `
      <form id="form-tpl-edit">
        <p style="font-size:12px;color:#475569;margin-top:0;">Direktif: [C], [L], [R], [B], [2], [LR]kiri||kanan, [-], [=], [BAR]isi, [QR]isi, [FEED], [CUT].</p>
        <div class="field-group">
          <label for="tpl-isi">Isi Template (${escapeHtml(tpl.kode)})</label>
          <textarea id="tpl-isi" rows="12" style="font-family:monospace;font-size:12px;">${escapeHtml(tpl.isi)}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn btn-secondary" id="tpl-cancel">Tutup</button>
          <button type="submit" class="btn btn-primary">Simpan Template</button>
        </div>
      </form>
    `);
    document.getElementById('tpl-cancel').addEventListener('click', closeModal);
    document.getElementById('form-tpl-edit').addEventListener('submit', async e => {
      e.preventDefault();
      const isi = document.getElementById('tpl-isi').value;
      if (state.preview) {
        window.StrukPrinter.pasang({ templates: [{ ...tpl, isi }] });
        toast('Template diperbarui (pratinjau).', 'success');
        closeModal();
        return;
      }
      const res = await API.call('struk.simpan', { kode: tpl.kode, nama: tpl.nama, jenis: tpl.jenis, isi });
      if (!res.success) { toast(res.message, 'error'); return; }
      window.StrukPrinter.pasang({ templates: [{ ...tpl, isi }] });
      toast(res.message, 'success');
      closeModal();
    });
  }

  function renderTransfer(main) {
    const showPrice = canSeePrices();
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navTransfer'))}</h1>
          <p class="page-desc">Upload/unduh data Excel &amp; CSV serta pemindaian template laporan resmi (Doc Engine).</p>
        </div>
      </div>

      <div class="notice-banner ${showPrice ? 'notice-info' : 'notice-warn'}">
        <span>${showPrice ? 'Role Anda memiliki akses penuh kolom harga USD/IDR pada file Excel/CSV.' : 'Role Admin: kolom harga USD/IDR otomatis tidak disertakan pada template/unduhan dan diabaikan server saat upload.'}</span>
      </div>

      <div class="two-col">
        <section class="card">
          <h2 class="card-title" style="margin-bottom:10px;">Unduh Data &amp; Template</h2>
          <div class="field-group">
            <label for="dl-target">Sumber Data</label>
            <select id="dl-target">
              <option value="inventori">Master Inventori Mesin</option>
              <option value="bc">Master Dokumen Aju / BC</option>
              <option value="lokator">Master Lokator (16 Produksi + Rusak + Solo)</option>
              <option value="transaksi">Riwayat Transaksi &amp; Mutasi</option>
            </select>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-secondary" id="btn-dl-tpl">Unduh Template CSV</button>
            <button type="button" class="btn btn-secondary" id="btn-dl-csv">${escapeHtml(I18N.t('exportCsv'))}</button>
            <button type="button" class="btn btn-primary" id="btn-dl-xls">${escapeHtml(I18N.t('exportExcel'))}</button>
          </div>
        </section>

        <section class="card">
          <h2 class="card-title" style="margin-bottom:10px;">Upload Batch CSV</h2>
          <div class="field-group">
            <label for="up-target">Tujuan Import</label>
            <select id="up-target">
              <option value="MASTER_MESIN">MASTER_MESIN</option>
              <option value="MASTER_DOKUMEN_BC">MASTER_DOKUMEN_BC</option>
            </select>
          </div>
          <div class="dropzone">
            <label for="up-file" class="btn btn-secondary btn-sm">Pilih File .csv</label>
            <input id="up-file" type="file" accept=".csv,text/csv" hidden>
            <span style="font-size:12px;">Mendukung UTF-8 &amp; karakter Mandarin (中文). Maks 200 baris per batch.</span>
          </div>
          <div id="up-preview" style="margin-top:12px;"></div>
        </section>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Doc Engine: Template Laporan Ber-QR</h2>
            <p class="card-sub">Pindai placeholder {{...}} dari Google Docs/Sheets/Slides atau terbitkan laporan resmi ber-nomor.</p>
          </div>
        </div>
        <div class="form-grid form-grid-2">
          <div class="field-group">
            <label for="de-tpl-sel">Pilih Template</label>
            <select id="de-tpl-sel">
              ${(state.docTemplates || []).map(t => `<option value="${escapeAttr(t.id)}">${escapeHtml(t.nama)} (${escapeHtml(t.kode)})</option>`).join('')}
            </select>
          </div>
          <div class="field-group">
            <label for="de-drive-id">ID File Template Google Docs/Sheets (Opsional)</label>
            <input id="de-drive-id" type="text" placeholder="Masukkan File ID untuk scan {{placeholder}}">
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${showPrice ? `<button type="button" class="btn btn-secondary" id="btn-de-scan">Pindai Placeholder Template</button>` : ''}
          <button type="button" class="btn btn-primary" id="btn-de-publish">Terbitkan Dokumen Ber-QR</button>
        </div>
        <div id="de-output" style="margin-top:12px;"></div>
      </section>
    `;

    document.getElementById('btn-dl-tpl').addEventListener('click', () => exportTable(document.getElementById('dl-target').value, 'csv', true));
    document.getElementById('btn-dl-csv').addEventListener('click', () => exportTable(document.getElementById('dl-target').value, 'csv', false));
    document.getElementById('btn-dl-xls').addEventListener('click', () => exportTable(document.getElementById('dl-target').value, 'xls', false));

    document.getElementById('up-file').addEventListener('change', async e => {
      const file = e.target.files[0];
      if (!file) return;
      const text = await file.text();
      const parsed = parseCsvText(text);
      const target = document.getElementById('up-target').value;
      const existingSn = new Set(state.mesin.map(m => String(m.sn_internal).toUpperCase()));
      let errors = 0;
      const validated = parsed.map((row, idx) => {
        const sn = String(row.sn_internal || '').toUpperCase();
        const dup = target === 'MASTER_MESIN' && sn && existingSn.has(sn);
        if (dup || (target === 'MASTER_MESIN' && !row.kode_barang)) errors++;
        return { idx: idx + 1, row, err: dup ? 'SN Duplikat' : (target === 'MASTER_MESIN' && !row.kode_barang ? 'Kode kosong' : '') };
      });
      const validRows = validated.filter(v => !v.err).map(v => v.row);
      state.importBuffer = { target, rows: validRows, errors };
      document.getElementById('up-preview').innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
          <span class="pill pill-bc40">Total: ${validated.length}</span>
          <span class="pill pill-aktif">Valid: ${validRows.length}</span>
          <span class="pill pill-rusak">Error: ${errors}</span>
        </div>
        ${validRows.length ? `<button type="button" class="btn btn-primary btn-sm" id="btn-commit-import">Simpan ${validRows.length} Baris Valid</button>` : ''}
      `;
      const btnCommit = document.getElementById('btn-commit-import');
      if (btnCommit) {
        btnCommit.addEventListener('click', async () => {
          if (state.preview) {
            toast(`${validRows.length} baris lolos validasi (pratinjau).`, 'success');
            return;
          }
          const res = await API.call('importBatch', { target, rows: validRows });
          if (!res.success) { toast(res.message, 'error'); return; }
          toast(res.message, 'success');
          await bootFromServer();
        });
      }
    });

    const btnScan = document.getElementById('btn-de-scan');
    if (btnScan) {
      btnScan.addEventListener('click', async () => {
        const fid = document.getElementById('de-drive-id').value.trim();
        if (!fid) { toast('Masukkan File ID template Drive.', 'warning'); return; }
        if (state.preview) { toast('Scan Drive memerlukan koneksi backend GAS.', 'warning'); return; }
        const res = await API.call('doc.scan', { fileId: fid, engine: 'docs' });
        if (!res.success) { toast(res.message, 'error'); return; }
        document.getElementById('de-output').innerHTML = `<div class="notice-banner notice-info"><span>Ditemukan ${(res.data.bidang || []).length} field &amp; ${(res.data.slotTtd || []).length} slot tanda tangan.</span></div>`;
      });
    }

    document.getElementById('btn-de-publish').addEventListener('click', async () => {
      const tplId = document.getElementById('de-tpl-sel').value;
      if (state.preview) {
        toast('Penerbitan dokumen resmi memerlukan koneksi GAS. Gunakan tab Laporan & PDF untuk cetak A4.', 'info');
        return;
      }
      const res = await API.call('doc.terbitkan', { templateId: tplId, dataIsian: { JUDUL_LAPORAN: 'Laporan WMS MESIN', PERIODE_AWAL: new Date().toISOString().slice(0, 10) } });
      if (!res.success) { toast(res.message, 'error'); return; }
      document.getElementById('de-output').innerHTML = `<div class="notice-banner notice-info"><span>Terbit: <strong>${escapeHtml(res.data.nomor)}</strong> · Kode Verifikasi: <span class="tabular">${escapeHtml(res.data.kodeVerifikasi)}</span></span></div>`;
      toast('Dokumen resmi ber-QR diterbitkan.', 'success');
    });
  }

  function renderLaporan(main) {
    const tab = state.filters.reportTab;
    const tabs = ['Stok Inventori Mesin', 'Pemasukan', 'Pengeluaran', 'Stok per Lokator', 'Ke Solo', 'Rusak', 'Tidak Dipakai', 'STO'];
    const showPrice = canSeePrices();
    let cols = [];
    let rows = [];
    let rawRows = [];

    if (tab === 'Stok Inventori Mesin') {
      cols = ['Kode', 'Nama Mesin', 'SN Internal', 'SN Original', 'Tipe', 'Merek', 'Lokator', 'QTY', 'Satuan', 'Status', 'Dokumen BC'];
      if (showPrice) cols.push('Harga USD', 'Harga IDR');
      state.mesin.forEach(m => {
        const bc = bcById(m.id_dokumen_bc);
        const bcLabel = bc ? `${bc.jenis_bc} · ${bc.no_aju}` : (m.id_dokumen_bc || '-');
        const base = [m.kode_barang, m.nama_indonesia || m.nama_barang, m.sn_internal || '-', m.sn_original || '-', m.tipe || '-', m.merek || '-', lokLabel(m.lokator_id), Number(m.qty) || 0, m.satuan || '', I18N.statusLabel(m.status_kondisi), bcLabel];
        if (showPrice) {
          const usdNum = Number(m.harga_usd) || 0;
          const idrNum = Number(m.harga_idr) || 0;
          rows.push([...base, usdNum > 0 ? '$' + formatUsdNumber(usdNum) : '0', idrNum > 0 ? 'Rp ' + formatIdrNumber(idrNum) : '0']);
          rawRows.push([...base, usdNum, idrNum]);
        } else {
          rows.push(base);
          rawRows.push(base);
        }
      });
    } else if (tab === 'Stok per Lokator') {
      cols = ['Kode', 'Nama Mesin', 'SN Internal', 'Lokator', 'QTY', 'Status'];
      if (showPrice) cols.push('Harga USD', 'Harga IDR');
      state.mesin.forEach(m => {
        const base = [m.kode_barang, m.nama_indonesia || m.nama_barang, m.sn_internal, lokLabel(m.lokator_id), Number(m.qty) || 0, I18N.statusLabel(m.status_kondisi)];
        if (showPrice) {
          const usdNum = Number(m.harga_usd) || 0;
          const idrNum = Number(m.harga_idr) || 0;
          rows.push([...base, usdNum > 0 ? '$' + formatUsdNumber(usdNum) : '0', idrNum > 0 ? 'Rp ' + formatIdrNumber(idrNum) : '0']);
          rawRows.push([...base, usdNum, idrNum]);
        } else {
          rows.push(base);
          rawRows.push(base);
        }
      });
    } else if (tab === 'Rusak') {
      cols = ['Kode', 'Nama Mesin', 'SN Internal', 'Lokator', 'QTY'];
      if (showPrice) cols.push('Harga USD', 'Harga IDR');
      state.mesin.filter(m => m.status_kondisi === 'Rusak' || m.lokator_id === 'LOK-RSK').forEach(m => {
        const base = [m.kode_barang, m.nama_indonesia || m.nama_barang, m.sn_internal, lokLabel(m.lokator_id), Number(m.qty) || 0];
        if (showPrice) {
          const usdNum = Number(m.harga_usd) || 0;
          const idrNum = Number(m.harga_idr) || 0;
          rows.push([...base, usdNum > 0 ? '$' + formatUsdNumber(usdNum) : '0', idrNum > 0 ? 'Rp ' + formatIdrNumber(idrNum) : '0']);
          rawRows.push([...base, usdNum, idrNum]);
        } else {
          rows.push(base);
          rawRows.push(base);
        }
      });
    } else if (tab === 'Tidak Dipakai') {
      cols = ['Kode', 'Nama Mesin', 'SN Internal', 'Lokator', 'QTY'];
      if (showPrice) cols.push('Harga USD', 'Harga IDR');
      state.mesin.filter(m => m.status_kondisi === 'Tidak Dipakai').forEach(m => {
        const base = [m.kode_barang, m.nama_indonesia || m.nama_barang, m.sn_internal, lokLabel(m.lokator_id), Number(m.qty) || 0];
        if (showPrice) {
          const usdNum = Number(m.harga_usd) || 0;
          const idrNum = Number(m.harga_idr) || 0;
          rows.push([...base, usdNum > 0 ? '$' + formatUsdNumber(usdNum) : '0', idrNum > 0 ? 'Rp ' + formatIdrNumber(idrNum) : '0']);
          rawRows.push([...base, usdNum, idrNum]);
        } else {
          rows.push(base);
          rawRows.push(base);
        }
      });
    } else if (tab === 'STO') {
      cols = ['ID STO', 'Tanggal', 'Kode', 'SN Internal', 'Lokator', 'Sistem', 'Fisik', 'Selisih', 'Status'];
      rows = state.sto.map(s => [s.id_sto, s.tanggal_sto, s.kode_barang, s.sn_internal, lokLabel(s.lokator_id), s.stok_sistem, s.stok_fisik, s.selisih, s.status_approval]);
      rawRows = rows;
    } else {
      cols = ['ID Transaksi', 'Tanggal', 'Jenis', 'Kode', 'SN Internal', 'Asal', 'Tujuan', 'QTY', 'Keterangan'];
      rows = state.transaksi
        .filter(t => tab === 'Ke Solo' ? (t.jenis_transaksi === 'Ke Solo' || t.lokator_tujuan === 'LOK-SLO') : t.jenis_transaksi === tab)
        .map(t => [t.id_transaksi, t.tanggal, t.jenis_transaksi, t.kode_barang, t.sn_internal, lokLabel(t.lokator_asal), lokLabel(t.lokator_tujuan), t.qty, t.keterangan || '-']);
      rawRows = rows;
    }

    cols = ['No', ...cols];
    rows = rows.map((r, idx) => [idx + 1, ...r]);
    rawRows = rawRows.map((r, idx) => [idx + 1, ...r]);

    const usdIdx = cols.indexOf('Harga USD');
    const idrIdx = cols.indexOf('Harga IDR');
    const hasPriceTotals = showPrice && (usdIdx > -1 || idrIdx > -1);
    let totalUsd = 0;
    let totalIdr = 0;
    if (hasPriceTotals) {
      rawRows.forEach(r => {
        if (usdIdx > -1) totalUsd += Number(r[usdIdx]) || 0;
        if (idrIdx > -1) totalIdr += Number(r[idrIdx]) || 0;
      });
      const totalDisplayRow = cols.map((_, ci) => {
        if (ci === 1) return 'TOTAL';
        if (ci === usdIdx) return '$' + formatUsdNumber(totalUsd);
        if (ci === idrIdx) return 'Rp ' + formatIdrNumber(totalIdr);
        return '';
      });
      const totalRawRow = cols.map((_, ci) => {
        if (ci === 1) return 'TOTAL';
        if (ci === usdIdx) return Math.round(totalUsd * 10000) / 10000;
        if (ci === idrIdx) return Math.round(totalIdr * 10000) / 10000;
        return '';
      });
      rawRows = [...rawRows, totalRawRow];
      var footerHtml = `<tfoot><tr style="background:#eff6ff;font-weight:700;color:#1e3a8a;">${totalDisplayRow.map(v => `<td class="tabular">${escapeHtml(v)}</td>`).join('')}</tr></tfoot>`;
    } else {
      var footerHtml = '';
    }

    main.innerHTML = `
      <div class="page-header no-print">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navLaporan'))}</h1>
          <p class="page-desc">Laporan pemasukan, pengeluaran, mutasi ke Solo, mesin Rusak, stok lokator, dan STO.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="btn-rpt-csv">${escapeHtml(I18N.t('exportCsv'))}</button>
          <button type="button" class="btn btn-secondary" id="btn-rpt-xls">${escapeHtml(I18N.t('exportExcel'))}</button>
          <button type="button" class="btn btn-primary" id="btn-rpt-pdf">${escapeHtml(I18N.t('printPdf'))}</button>
        </div>
      </div>

      <div class="tabs no-print" role="tablist">
        ${tabs.map(t => `<button type="button" role="tab" class="tab-btn ${tab === t ? 'active' : ''}" data-rt="${t}">${t}</button>`).join('')}
      </div>

      <section class="a4-preview">
        <div class="a4-head">
          <div>
            <h2 style="margin:0;font-size:18px;color:#0f172a;">WMS MESIN : LAPORAN ${escapeHtml(tab.toUpperCase())}</h2>
            <div style="font-size:12px;color:#475569;">Dicetak: ${new Date().toLocaleDateString('id-ID')} · Role: ${escapeHtml(state.user ? state.user.role : '')}</div>
          </div>
          <div style="font-size:12px;text-align:right;color:#475569;">
            <div>机械库存管理系统报表</div>
            <div>${showPrice ? 'Akses harga aktif' : 'Tanpa kolom harga (Admin)'}</div>
          </div>
        </div>
        <div class="table-wrap" style="border:0;">
          <table class="compact-table">
            <thead><tr>${cols.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
            <tbody>${rows.length ? rows.map(r => `<tr>${r.map(v => `<td class="tabular">${escapeHtml(v)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" style="text-align:center;color:#64748b;padding:24px;">Tidak ada data untuk laporan ${escapeHtml(tab)}.</td></tr>`}</tbody>
            ${footerHtml}
          </table>
        </div>
        ${hasPriceTotals ? `
          <div class="pl-total-bar" style="margin:12px 0 0;">
            <span class="pl-total-label">Total Akhir ${escapeHtml(tab)}</span>
            <span class="pl-total-value tabular" style="font-size:16px;">USD: $${formatUsdNumber(totalUsd)} &nbsp;|&nbsp; IDR: Rp ${formatIdrNumber(totalIdr)}</span>
          </div>` : ''}
        <div class="a4-sign-grid">
          <div><div>Dibuat Oleh (Admin)</div><div class="sign-line">Nama &amp; Tanggal</div></div>
          <div><div>Diperiksa Oleh (Manajer)</div><div class="sign-line">Nama &amp; Tanggal</div></div>
          <div><div>Disetujui Oleh (Owner)</div><div class="sign-line">Nama &amp; Tanggal</div></div>
        </div>
      </section>
    `;

    main.querySelectorAll('[data-rt]').forEach(btn => btn.addEventListener('click', () => { state.filters.reportTab = btn.dataset.rt; renderLaporan(main); }));
    document.getElementById('btn-rpt-pdf').addEventListener('click', () => window.print());
    document.getElementById('btn-rpt-csv').addEventListener('click', () => downloadDelimited(`Laporan_${tab.replace(/\s+/g, '_')}.csv`, cols, rawRows, 'csv'));
    document.getElementById('btn-rpt-xls').addEventListener('click', () => downloadDelimited(`Laporan_${tab.replace(/\s+/g, '_')}.xls`, cols, rawRows, 'xls'));
  }

  function renderAdmin(main) {
    const isOwner = state.user && state.user.role === 'Owner';
    const tab = state.filters.adminTab;
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(I18N.t('navAdmin'))}</h1>
          <p class="page-desc">Kelola akun pengguna, log audit ter-redaksi, dan status Script Properties.</p>
        </div>
      </div>

      <div class="tabs" role="tablist">
        ${isOwner ? `<button type="button" role="tab" class="tab-btn ${tab === 'users' ? 'active' : ''}" data-at="users">Akun Pengguna</button>` : ''}
        <button type="button" role="tab" class="tab-btn ${tab === 'audit' ? 'active' : ''}" data-at="audit">Log Audit</button>
        ${isOwner ? `<button type="button" role="tab" class="tab-btn ${tab === 'rahasia' ? 'active' : ''}" data-at="rahasia">Script Properties</button>` : ''}
      </div>

      <div id="admin-body"></div>
    `;
    main.querySelectorAll('[data-at]').forEach(btn => btn.addEventListener('click', () => { state.filters.adminTab = btn.dataset.at; renderAdmin(main); }));
    const body = document.getElementById('admin-body');

    if (tab === 'audit' || !isOwner) {
      if (!state.preview && !state._auditLoaded) {
        state._auditLoaded = true;
        body.innerHTML = '<p style="color:#64748b;">Memuat log audit...</p>';
        API.call('getAuditLog').then(res => {
          if (res.success) state.auditLog = res.data || [];
          else toast(res.message || 'Gagal memuat log audit.', 'error');
          if (state.route === 'admin') renderAdmin(main);
        });
        return;
      }
      body.innerHTML = `
        <div class="table-wrap"><table class="compact-table">
          <thead><tr><th>Waktu</th><th>User</th><th>Role</th><th>Aksi</th><th>Modul</th><th>Ringkasan</th></tr></thead>
          <tbody>${state.auditLog.map(l => `
            <tr><td class="tabular">${escapeHtml(String(l.timestamp).slice(0, 19).replace('T', ' '))}</td><td>${escapeHtml(l.user_id)}</td><td>${escapeHtml(l.role)}</td><td>${escapeHtml(l.aksi)}</td><td>${escapeHtml(l.modul)}</td><td>${escapeHtml(l.ringkasan)}</td></tr>`).join('') || '<tr><td colspan="6">Belum ada catatan audit.</td></tr>'}
          </tbody>
        </table></div>
      `;
    } else if (tab === 'rahasia') {
      if (!state.preview && !state.rahasiaStatus) {
        body.innerHTML = '<p style="color:#64748b;">Memuat status Script Properties...</p>';
        API.call('getRahasiaStatus').then(res => {
          if (res.success) state.rahasiaStatus = res.data || {};
          else state.rahasiaStatus = {};
          if (state.route === 'admin') renderAdmin(main);
        });
        return;
      }
      const statusRows = Object.keys(state.rahasiaStatus || {}).map(k => `
        <tr><td class="tabular"><strong>${escapeHtml(k)}</strong></td><td>${state.rahasiaStatus[k].ada ? escapeHtml(state.rahasiaStatus[k].tersamar) : '<em>Belum diatur</em>'}</td></tr>
      `).join('');
      body.innerHTML = `
        <section class="card" style="max-width:640px;">
          <h2 class="card-title">Status Rahasia (Script Properties)</h2>
          <p class="card-sub" style="margin-bottom:12px;">Nilai rahasia disimpan eksklusif di Script Properties backend dan tidak pernah dikirim dalam teks mentah ke browser.</p>
          <div class="notice-banner notice-info"><span>Session Secret, Hash Sandi Darurat, dan HMAC Verifikasi dikelola otomatis di server via setupAppEnvironment().</span></div>
          ${statusRows ? `<div class="table-wrap"><table class="compact-table"><thead><tr><th>Kunci</th><th>Status (Tersamar)</th></tr></thead><tbody>${statusRows}</tbody></table></div>` : ''}
        </section>
      `;
    } else {
      if (!state.preview && !state._usersLoaded) {
        state._usersLoaded = true;
        body.innerHTML = '<p style="color:#64748b;">Memuat daftar pengguna...</p>';
        API.call('getUsers').then(res => {
          if (res.success) state.users = res.data || [];
          else toast(res.message || 'Gagal memuat daftar pengguna.', 'error');
          if (state.route === 'admin') renderAdmin(main);
        });
        return;
      }
      body.innerHTML = `
        <div style="display:flex;justify-content:flex-end;margin-bottom:10px;">
          <button type="button" class="btn btn-primary" id="btn-add-user">Tambah Akun</button>
        </div>
        <div class="table-wrap"><table class="compact-table">
          <thead><tr><th>Nama Lengkap</th><th>Username</th><th>Role</th><th>Bahasa</th><th>Status</th></tr></thead>
          <tbody>${state.users.map(u => `
            <tr><td><strong>${escapeHtml(u.nama_lengkap)}</strong></td><td class="tabular">${escapeHtml(u.username)}</td><td><span class="pill ${u.role === 'Owner' ? 'pill-owner' : u.role === 'Manajer' ? 'pill-bc23' : 'pill-bc40'}">${escapeHtml(u.role)}</span></td><td>${escapeHtml(u.bahasa_default)}</td><td><span class="pill pill-aktif">Aktif</span></td></tr>`).join('') || '<tr><td colspan="5">Belum ada akun pengguna tambahan.</td></tr>'}
          </tbody>
        </table></div>
      `;
      document.getElementById('btn-add-user').addEventListener('click', openUserForm);
    }
  }

  function openUserForm() {
    openModal('Tambah Akun Pengguna', `
      <form id="form-usr">
        <div class="form-grid form-grid-2">
          <div class="field-group"><label for="fu-nama">Nama Lengkap *</label><input id="fu-nama" type="text" required></div>
          <div class="field-group"><label for="fu-user">Username *</label><input id="fu-user" type="text" required></div>
          <div class="field-group"><label for="fu-role">Role</label><select id="fu-role"><option value="Admin">Admin (Tanpa Harga)</option><option value="Manajer">Manajer (Lihat Harga + Approve STO)</option><option value="Owner">Owner (Penuh)</option></select></div>
          <div class="field-group"><label for="fu-lang">Bahasa Default</label><select id="fu-lang"><option value="id">Indonesia</option><option value="zh">中文 (Mandarin)</option></select></div>
        </div>
        <div class="field-group"><label for="fu-pw">Password (min 6 karakter) *</label><input id="fu-pw" type="password" minlength="6" required></div>
        <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary">${escapeHtml(I18N.t('simpan'))}</button></div>
      </form>
    `);
    document.getElementById('form-usr').addEventListener('submit', async e => {
      e.preventDefault();
      const payload = {
        nama_lengkap: document.getElementById('fu-nama').value.trim(),
        username: document.getElementById('fu-user').value.trim().toLowerCase(),
        role: document.getElementById('fu-role').value,
        bahasa_default: document.getElementById('fu-lang').value,
        password: document.getElementById('fu-pw').value
      };
      if (state.preview) {
        state.users.push({ ...payload, user_id: 'USR-' + Date.now(), aktif: 'TRUE' });
        toast('Akun ditambahkan (pratinjau).', 'success');
        closeModal();
        renderCurrentRoute();
        return;
      }
      const res = await API.call('saveUser', payload);
      if (!res.success) { toast(res.message, 'error'); return; }
      toast(res.message, 'success');
      closeModal();
      const listRes = await API.call('getUsers');
      if (listRes.success) state.users = listRes.data;
      renderCurrentRoute();
    });
  }

  function exportTable(kind, fmt, templateOnly) {
    const showPrice = canSeePrices();
    let cols = [];
    let rows = [];
    if (kind === 'inventori') {
      cols = ['kode_barang', 'nama_barang', 'nama_indonesia', 'satuan', 'sn_internal', 'sn_original', 'tipe', 'merek', 'lokator_id', 'qty', 'status_kondisi', 'id_dokumen_bc'];
      if (showPrice) cols.push('mata_uang', 'harga_usd', 'harga_idr');
      rows = templateOnly ? [] : state.mesin.map(m => cols.map(c => m[c] !== undefined ? m[c] : ''));
    } else if (kind === 'bc') {
      cols = ['jenis_bc', 'no_aju', 'tgl_aju', 'no_pendaftaran', 'tgl_bc', 'ata', 'id_supplier'];
      if (showPrice) cols.push('mata_uang', 'harga_total_usd', 'harga_total_idr');
      rows = templateOnly ? [] : state.dokumenBc.map(b => cols.map(c => b[c] !== undefined ? b[c] : ''));
    } else if (kind === 'lokator') {
      cols = ['lokator_id', 'kode_lokator', 'nama_lokator', 'nama_lokator_zh', 'kategori', 'aktif'];
      rows = templateOnly ? [] : state.lokator.map(l => cols.map(c => l[c] !== undefined ? l[c] : ''));
    } else {
      cols = ['id_transaksi', 'tanggal', 'jenis_transaksi', 'kode_barang', 'sn_internal', 'qty', 'lokator_asal', 'lokator_tujuan', 'keterangan'];
      rows = templateOnly ? [] : state.transaksi.map(t => cols.map(c => t[c] !== undefined ? t[c] : ''));
    }
    const name = `${templateOnly ? 'Template_' : ''}${kind}.${fmt}`;
    downloadDelimited(name, cols, rows, fmt);
  }

  function downloadDelimited(filename, cols, rows, fmt) {
    if (fmt === 'xls') {
      const trs = [cols, ...rows].map(r => '<tr>' + r.map(v => `<td>${escapeHtml(v)}</td>`).join('') + '</tr>').join('');
      const html = `<html><head><meta charset="utf-8"></head><body><table border="1">${trs}</table></body></html>`;
      triggerDownload(filename, '\ufeff' + html, 'application/vnd.ms-excel;charset=utf-8');
    } else {
      const csv = [cols, ...rows].map(r => r.map(v => `"${String(v === undefined || v === null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
      triggerDownload(filename, '\ufeff' + csv, 'text/csv;charset=utf-8');
    }
    toast('File ' + filename + ' siap diunduh.', 'success');
  }

  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  function parseCsvText(text) {
    const lines = text.replace(/^\ufeff/, '').split(/\r?\n/).filter(l => l.trim() !== '');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim());
    return lines.slice(1).map(line => {
      const cols = line.split(',').map(c => c.replace(/^"|"$/g, '').trim());
      const obj = {};
      headers.forEach((h, i) => { if (h) obj[h] = cols[i] || ''; });
      return obj;
    });
  }

  // Kompresi foto ringan di sisi HP memakai ObjectURL agar hemat RAM dan tidak memicu tab restart.
  function compressImage(file) {
    return new Promise((resolve, reject) => {
      if (!file) { reject(new Error('File foto kosong.')); return; }
      const objUrl = URL.createObjectURL(file);
      const cleanup = () => { try { URL.revokeObjectURL(objUrl); } catch (e) {} };
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1024;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) { cleanup(); reject(new Error('Dimensi foto tidak terbaca.')); return; }
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          canvas.width = 0;
          canvas.height = 0;
          cleanup();
          resolve(dataUrl);
        } catch (err) {
          cleanup();
          reject(err);
        }
      };
      img.onerror = () => {
        cleanup();
        reject(new Error('Gagal membaca file foto. Gunakan format JPG/PNG.'));
      };
      img.src = objUrl;
    });
  }

  function init() {
    I18N.setLang(I18N.lang);

    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        I18N.setLang(btn.dataset.lang);
        if (!document.getElementById('app-shell').hidden) renderCurrentRoute();
      });
    });

    document.getElementById('toggle-login-pw').addEventListener('click', e => {
      const inp = document.getElementById('login-password');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      e.currentTarget.setAttribute('aria-pressed', String(show));
    });

    document.getElementById('login-api-banner').hidden = API.isConfigured();
    document.getElementById('btn-open-preview').addEventListener('click', () => loadPreviewData('Owner'));

    document.getElementById('preview-role-select').addEventListener('change', e => {
      if (!state.preview || !state.user) return;
      state.user.role = e.target.value;
      toast('Simulasi role diubah ke ' + e.target.value, 'info');
      renderCurrentRoute();
    });

    document.getElementById('login-form').addEventListener('submit', async e => {
      e.preventDefault();
      const u = document.getElementById('login-username').value.trim();
      const p = document.getElementById('login-password').value;
      const errBox = document.getElementById('login-form-err');
      errBox.textContent = '';
      if (!u || !p) { errBox.textContent = 'Username dan password wajib diisi.'; return; }
      if (!API.isConfigured()) {
        errBox.textContent = 'GAS_URL belum diatur di js/config.js. Gunakan tombol Lihat Pratinjau UI untuk mencoba tampilan.';
        return;
      }
      const btn = document.getElementById('login-submit');
      btn.disabled = true;
      const res = await API.call('auth.login', { username: u, password: p });
      btn.disabled = false;
      if (!res.success) { errBox.textContent = res.message || 'Login gagal.'; return; }
      API.setToken(res.data.token);
      toast('Login berhasil.', 'success');
      await bootFromServer();
    });

    document.getElementById('btn-logout').addEventListener('click', async () => {
      if (!state.preview && API.isConfigured()) {
        API.call('auth.logout').catch(() => {});
      }
      API.setToken('');
      API.clearSwr();
      state.user = null;
      state.preview = false;
      document.getElementById('app-shell').hidden = true;
      document.getElementById('login-view').hidden = false;
      toast('Anda telah keluar.', 'info');
    });

    document.querySelectorAll('[data-route]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        navigate(el.dataset.route);
      });
    });

    document.getElementById('btn-open-sidebar').addEventListener('click', () => toggleSidebar(true));
    document.getElementById('btn-bnav-more').addEventListener('click', () => toggleSidebar(true));
    document.getElementById('btn-close-sidebar').addEventListener('click', () => toggleSidebar(false));
    document.getElementById('sidebar-backdrop').addEventListener('click', () => toggleSidebar(false));
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-root').addEventListener('click', e => { if (e.target.id === 'modal-root') closeModal(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (!document.getElementById('modal-root').hidden) closeModal();
        else toggleSidebar(false);
      }
    });

    document.getElementById('global-search').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        state.filters.invQ = e.target.value;
        navigate('inventori');
      }
    });

    document.getElementById('btn-sync').addEventListener('click', async () => {
      if (state.preview) { toast('Mode pratinjau: data contoh lokal disegarkan.', 'info'); renderCurrentRoute(); return; }
      toast('Menyinkronkan data...', 'info');
      await bootFromServer();
    });

    if (API.isConfigured() && API.getToken()) {
      bootFromServer();
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return { openModal, closeModal, toast, navigate };
})();
