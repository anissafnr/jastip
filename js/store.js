// ============================================================================
// APP STORE — INSTANT UX (LOCALSTORAGE SWR + OPTIMISTIC UI + FEE ENGINE)
// ============================================================================
window.Store = (function () {
  const DEFAULT_TEMPLATE_WA = [
    'Hai sis! 💗 Berikut rekap pesanan jastipnya yaa 😊',
    '',
    '*Nota Jastip — {Nama Event}*',
    'Atas nama: {Nama Member}',
    '',
    '{Daftar Pesanan}',
    '━━━━━━━━━━',
    '*Total Pembayaran: Rp{Total}*',
    '',
    '*Pembayaran via transfer* 💗',
    '{Info Pembayaran}',
    '',
    'Kalau sudah transfer, boleh kirim bukti pembayarannya ya, sis. ♡ Terima kasih sudah jastip lewat aku! ✨ Happy Shopping!'
  ].join('\n');

  const SEED_STATE = {
    currentAdmin: { email: 'anissa@jastip.id', nama: 'Admin Anissa', role: 'Owner' },
    selectedEventId: 'EVT-JXB26',
    events: [
      { ID_Event: 'EVT-JXB26', Nama_Event: 'Jakarta X Beauty (JxB) 2026', Lokasi: 'Jakarta Convention Center (JCC) Senayan', Tanggal: '3 – 6 Desember 2026', Status: 'Aktif', Tutup_PO: '2 Des 2026 22:00 WIB', Kuota_Bagasi: 50, Target_Omzet: 60000000, Created_At: '2026-12-01T10:00:00Z' },
      { ID_Event: 'EVT-SXB26', Nama_Event: 'Surabaya X Beauty (SXB) 2026', Lokasi: 'Grand City Convex, Surabaya', Tanggal: '20 – 23 November 2026', Status: 'Selesai', Tutup_PO: '19 Nov 2026', Kuota_Bagasi: 45, Target_Omzet: 50000000, Created_At: '2026-11-01T10:00:00Z' }
    ],
    items: [
      { ID_Item: 'ITM-006', ID_Event: 'EVT-JXB26', Kode: 'JXB-006', Nama: 'Rare Beauty Soft Pinch Liquid Blush - Hope', Kategori: 'Exclusive', Harga_Satuan: 410000, Berat_gram: 110, Tipe_AddOn: '', Status: 'Tidak Available', URL_Gambar: '', Keterangan: 'Sold Out di Venue. Jika restock hari terakhir akan diinfokan di grup WA jastiper.', Created_At: '2026-12-01T09:06:00Z' },
      { ID_Item: 'ITM-005', ID_Event: 'EVT-JXB26', Kode: 'JXB-005', Nama: 'ESQA Flawless Liquid Concealer - Custard', Kategori: 'Makeup', Harga_Satuan: 95000, Berat_gram: 80, Tipe_AddOn: 'Flash Sale', Status: 'Available', URL_Gambar: '', Keterangan: 'Shade Best Seller Custard, full coverage lembut untuk under-eye dan spot concealing.', Created_At: '2026-12-01T09:05:00Z' },
      { ID_Item: 'ITM-004', ID_Event: 'EVT-JXB26', Kode: 'JXB-004', Nama: 'Studio Tropik DreamSetter Glowy Setting Spray 130ml', Kategori: 'Makeup', Harga_Satuan: 145000, Berat_gram: 450, Tipe_AddOn: '', Status: 'Available', URL_Gambar: '', Keterangan: 'Botol kaca berat >400gr dengan proteksi bubblewrap ekstra 4 lapis.', Created_At: '2026-12-01T09:04:00Z' },
      { ID_Item: 'ITM-003', ID_Event: 'EVT-JXB26', Kode: 'JXB-003', Nama: 'Mother of Pearl (MOP) Microblur Translucent Powder', Kategori: 'Makeup', Harga_Satuan: 140000, Berat_gram: 90, Tipe_AddOn: '', Status: 'Available', URL_Gambar: '', Keterangan: 'Shade Translucent — bebas flashback dan sangat halus untuk kulit berminyak.', Created_At: '2026-12-01T09:03:00Z' },
      { ID_Item: 'ITM-002', ID_Event: 'EVT-JXB26', Kode: 'JXB-002', Nama: 'Bundling Best Seller Parfum 30ml', Kategori: 'Fragrance', Harga_Satuan: 85000, Berat_gram: 250, Tipe_AddOn: 'Bundling', Status: 'Available', URL_Gambar: '', Keterangan: 'Varian 30ml Bundling', Created_At: '2026-12-01T09:02:00Z' },
      { ID_Item: 'ITM-001', ID_Event: 'EVT-JXB26', Kode: 'JXB-001', Nama: 'Somethinc Calm Down Skinpair Barrier Serum 50ml', Kategori: 'Skincare', Harga_Satuan: 120000, Berat_gram: 120, Tipe_AddOn: 'Flash Sale', Status: 'Available', URL_Gambar: '', Keterangan: 'Booth Hall A #42. Serum penenang kulit sensitif & kemerahan dengan formula barrier repair harian.', Created_At: '2026-12-01T09:01:00Z' }
    ],
    members: [
      { ID_Member: 'MBR-003', Nama: 'Fathia Amanda', No_WhatsApp: '081145678910', Instagram: '@fathia.mnd', Alamat: 'Jl. Hegarmanah No. 42, Cidadap, Bandung', Catatan: 'Minta bubblewrap ekstra', Status_Aktif: 'Aktif', Created_At: '2026-12-01T08:03:00Z' },
      { ID_Member: 'MBR-002', Nama: 'Nadira Putri', No_WhatsApp: '081322119080', Instagram: '@nadiraptr', Alamat: 'Jl. Dharmawangsa No. 18, Surabaya', Catatan: 'Ambil COD Booth Hall B-12', Status_Aktif: 'Aktif', Created_At: '2026-12-01T08:02:00Z' },
      { ID_Member: 'MBR-001', Nama: 'Clarissa Aurelia', No_WhatsApp: '081288997711', Instagram: '@clarissaa', Alamat: 'Apartemen Senopati Suites Tower 2, Kebayoran Baru, Jakarta Selatan', Catatan: 'Prefer Paxel Sameday', Status_Aktif: 'Aktif', Created_At: '2026-12-01T08:01:00Z' }
    ],
    orders: [
      { ID_Order: 'ORD-JXB-002', ID_Event: 'EVT-JXB26', ID_Member: 'MBR-002', Total_Harga: 290000, Total_Fee: 30000, Total_Bayar: 320000, Status_Bayar: 'Belum', Tgl_Bayar: '', Link_Bukti: '', Metode_Kirim: 'COD', Ekspedisi: '', No_Resi: '', Status_Kirim: 'Belum dikirim', Catatan: 'COD Booth Hall B-12', Created_At: '2026-12-01T08:15:00Z', QR_Code_URL: '' },
      { ID_Order: 'ORD-JXB-001', ID_Event: 'EVT-JXB26', ID_Member: 'MBR-001', Total_Harga: 205000, Total_Fee: 30000, Total_Bayar: 235000, Status_Bayar: 'Lunas', Tgl_Bayar: '2026-12-01 14:30', Link_Bukti: '', Metode_Kirim: 'Ekspedisi', Ekspedisi: 'Paxel Sameday', No_Resi: 'PXL-99281047-ID', Status_Kirim: 'Dikirim', Catatan: 'Minta sample sachet', Created_At: '2026-12-01T07:00:00Z', QR_Code_URL: '' }
    ],
    orderItems: [
      { ID_OrderItem: 'OI-001', ID_Order: 'ORD-JXB-001', ID_Item: 'ITM-002', Nama_Snapshot: 'Bundling Best Seller Parfum 30ml', Qty: 1, Harga_Satuan: 85000, Fee_Hitung: 13000, Fee_Final: 13000, Fee_Diskon: 'Tidak', Subtotal: 98000, AddOn_Snapshot: 'Bundling', Berat_Snapshot: 250 },
      { ID_OrderItem: 'OI-002', ID_Order: 'ORD-JXB-001', ID_Item: 'ITM-001', Nama_Snapshot: 'Somethinc Calm Down Skinpair Barrier Serum 50ml', Qty: 1, Harga_Satuan: 120000, Fee_Hitung: 17000, Fee_Final: 17000, Fee_Diskon: 'Tidak', Subtotal: 137000, AddOn_Snapshot: 'Flash Sale', Berat_Snapshot: 120 },
      { ID_OrderItem: 'OI-003', ID_Order: 'ORD-JXB-002', ID_Item: 'ITM-004', Nama_Snapshot: 'Studio Tropik DreamSetter Glowy Setting Spray 130ml', Qty: 2, Harga_Satuan: 145000, Fee_Hitung: 30000, Fee_Final: 30000, Fee_Diskon: 'Tidak', Subtotal: 320000, AddOn_Snapshot: '', Berat_Snapshot: 450 }
    ],
    feeRules: [
      { ID_Rule: 'TIER-1', Jenis: 'Tier',  Label: '< Rp30.000',          Min_Harga: 0,      Max_Harga: 30000,  Tipe_Fee: 'Nominal', Nilai: 5000,  Aktif: 'Ya', Keterangan: 'Sheet mask, mini swatch, cotton puff' },
      { ID_Rule: 'TIER-2', Jenis: 'Tier',  Label: 'Rp30.001 – Rp90.000', Min_Harga: 30001,  Max_Harga: 90000,  Tipe_Fee: 'Nominal', Nilai: 10000, Aktif: 'Ya', Keterangan: 'Toner, lip velvet, sunscreen' },
      { ID_Rule: 'TIER-3', Jenis: 'Tier',  Label: 'Rp90.001 – Rp150.000',Min_Harga: 90001,  Max_Harga: 150000, Tipe_Fee: 'Nominal', Nilai: 12000, Aktif: 'Ya', Keterangan: 'Serum, cushion refill' },
      { ID_Rule: 'TIER-4', Jenis: 'Tier',  Label: 'Rp150.001 – Rp250.000',Min_Harga: 150001,Max_Harga: 250000, Tipe_Fee: 'Nominal', Nilai: 15000, Aktif: 'Ya', Keterangan: 'Foundation, moisturizer jar' },
      { ID_Rule: 'TIER-5', Jenis: 'Tier',  Label: '> Rp250.000',         Min_Harga: 250001, Max_Harga: 0,      Tipe_Fee: 'Persen',  Nilai: 10,    Aktif: 'Ya', Keterangan: 'Parfum luxury, bundle holiday kit (10%)' },
      { ID_Rule: 'ADD-1',  Jenis: 'AddOn', Label: 'Bundling / Big1',     Min_Harga: 0,      Max_Harga: 0,      Tipe_Fee: 'Nominal', Nilai: 3000,  Aktif: 'Ya', Keterangan: 'Penanganan antrean ganda & volume bundling' },
      { ID_Rule: 'ADD-2',  Jenis: 'AddOn', Label: 'Flash Sale',          Min_Harga: 0,      Max_Harga: 0,      Tipe_Fee: 'Nominal', Nilai: 5000,  Aktif: 'Ya', Keterangan: 'Antrean khusus booth padat / time-limited' },
      { ID_Rule: 'ADD-3',  Jenis: 'AddOn', Label: 'Berat > 400 gr',      Min_Harga: 0,      Max_Harga: 0,      Tipe_Fee: 'Nominal', Nilai: 3000,  Aktif: 'Ya', Keterangan: 'Otomatis aktif jika berat barang > 400 gram' }
    ],
    settings: {
      Nama_Toko: 'Jastip by @anissafnr',
      Tagline: 'Boutique Personal Shopper & Event Concierge',
      Instagram: '@anissafnr',
      WhatsApp: '081293848450',
      Alamat: 'Jakarta Selatan, DKI Jakarta',
      Rekening_Info: '• Mandiri 1570006773957 a.n. Anissa Fajaryana\n• BSI 7189479168 a.n. Anissa Fajaryana\n• GoPay / ShopeePay 081293848450\n• QRIS: Jastip by @anissafnr',
      QRIS_URL: '',
      Favicon_URL: '',
      Teks_Sambutan: 'Hai sis! 💗 Berikut rekap pesanan jastipnya yaa 😊',
      Teks_Penutup: 'Kalau sudah transfer, boleh kirim bukti pembayarannya ya, sis. ♡ Terima kasih sudah jastip lewat aku! ✨ Happy Shopping!',
      Template_WA: DEFAULT_TEMPLATE_WA
    },
    admins: [
      { Email: 'anissa@jastip.id', Nama: 'Admin Anissa', Status_Aktif: 'Aktif', Role: 'Owner' }
    ]
  };

  const LEGACY_STORAGE_KEYS = ['jastip_adm_cache_v1', 'jastip_adm_cache_v2', 'jastip_pub_cache_v1', 'jastip_pub_cache_v2', 'jastip_pub_cache_v6'];

  function purgeLegacyPlaintextCaches() {
    try { LEGACY_STORAGE_KEYS.forEach(k => localStorage.removeItem(k)); } catch (e) {}
  }

  function buildPublicSnapshot(st) {
    const pubSettings = st.settings || SEED_STATE.settings;
    return {
      selectedEventId: st.selectedEventId || '',
      events: (st.events || []).filter(e => String(e.Status || '').toLowerCase() !== 'draft').map(e => ({
        ID_Event: e.ID_Event, Nama_Event: e.Nama_Event, Lokasi: e.Lokasi,
        Tanggal: e.Tanggal, Status: e.Status, Tutup_PO: e.Tutup_PO, Created_At: e.Created_At || ''
      })),
      items: (st.items || []).map(it => ({
        ID_Item: it.ID_Item, ID_Event: it.ID_Event, Kode: it.Kode, Nama: it.Nama,
        Kategori: it.Kategori, Harga_Satuan: Number(it.Harga_Satuan) || 0,
        Berat_gram: Number(it.Berat_gram) || 0, Tipe_AddOn: it.Tipe_AddOn || '',
        Status: it.Status || 'Available', URL_Gambar: it.URL_Gambar || '',
        Keterangan: it.Keterangan || '', Created_At: it.Created_At || ''
      })),
      settings: {
        Nama_Toko: pubSettings.Nama_Toko,
        Tagline: pubSettings.Tagline,
        Instagram: pubSettings.Instagram,
        WhatsApp: pubSettings.WhatsApp,
        Alamat: pubSettings.Alamat,
        Favicon_URL: pubSettings.Favicon_URL || ''
      },
      authConfig: st.authConfig || { turnstileSiteKey: '', turnstileEnabled: false }
    };
  }

  function loadInitialState() {
    purgeLegacyPlaintextCaches();
    const isDemo = window.API && window.API.isDemoMode();
    const base = isDemo
      ? JSON.parse(JSON.stringify(SEED_STATE))
      : {
          currentAdmin: null,
          selectedEventId: '',
          events: [],
          items: [],
          members: [],
          orders: [],
          orderItems: [],
          feeRules: JSON.parse(JSON.stringify(SEED_STATE.feeRules)),
          settings: Object.assign({}, SEED_STATE.settings),
          admins: [],
          authConfig: { turnstileSiteKey: '', turnstileEnabled: false },
          securityConfig: { turnstileSiteKey: '', turnstileSecretSet: false, turnstileSecretMasked: '', sessionTtlMinutes: 120 }
        };

    // 1. Hydrate katalog publik dari localStorage (tanpa PII / transaksi)
    try {
      const pubSaved = JSON.parse(localStorage.getItem(window.APP_CONFIG.CACHE_KEYS.PUBLIC) || 'null');
      if (pubSaved && Array.isArray(pubSaved.events)) {
        base.events = pubSaved.events;
        base.items = pubSaved.items || [];
        base.selectedEventId = pubSaved.selectedEventId || base.selectedEventId;
        base.settings = Object.assign({}, base.settings, pubSaved.settings || {});
        if (pubSaved.authConfig) base.authConfig = pubSaved.authConfig;
      }
    } catch (e) {}

    // 2. Hydrate data sensitif Admin HANYA dari sessionStorage bila token sesi aktif (F-03 & F-04)
    try {
      const hasToken = window.API && (window.API.getToken() || window.API.isDemoMode());
      if (hasToken) {
        const admSaved = JSON.parse(sessionStorage.getItem(window.APP_CONFIG.CACHE_KEYS.ADMIN_STATE) || 'null');
        if (admSaved && admSaved.events) {
          Object.assign(base, admSaved);
        }
      } else {
        sessionStorage.removeItem(window.APP_CONFIG.CACHE_KEYS.ADMIN_STATE);
      }
    } catch (e) {}

    return base;
  }

  window.appState = loadInitialState();

  function persistLocal() {
    purgeLegacyPlaintextCaches();
    // 1. localStorage: HANYA data katalog publik (ZERO PII pelanggan / transaksi pembayaran)
    try {
      localStorage.setItem(
        window.APP_CONFIG.CACHE_KEYS.PUBLIC,
        JSON.stringify(buildPublicSnapshot(window.appState))
      );
    } catch (e) {}

    // 2. sessionStorage: data Admin (members, orders, orderItems, Link_Bukti, admins) hanya saat sesi aktif
    try {
      const hasToken = window.API && (window.API.getToken() || window.API.isDemoMode());
      if (hasToken) {
        sessionStorage.setItem(window.APP_CONFIG.CACHE_KEYS.ADMIN_STATE, JSON.stringify(window.appState));
      } else {
        sessionStorage.removeItem(window.APP_CONFIG.CACHE_KEYS.ADMIN_STATE);
      }
    } catch (e) {}
  }

  function clearAdminSensitiveState() {
    try { sessionStorage.removeItem(window.APP_CONFIG.CACHE_KEYS.ADMIN_STATE); } catch (e) {}
    purgeLegacyPlaintextCaches();
    window.appState.currentAdmin = null;
    window.appState.members = [];
    window.appState.orders = [];
    window.appState.orderItems = [];
    window.appState.admins = [];
    window.appState.securityConfig = { turnstileSiteKey: '', turnstileSecretSet: false, turnstileSecretMasked: '', sessionTtlMinutes: 120 };
    if (window.appState.settings) {
      window.appState.settings = {
        Nama_Toko: window.appState.settings.Nama_Toko || SEED_STATE.settings.Nama_Toko,
        Tagline: window.appState.settings.Tagline || SEED_STATE.settings.Tagline,
        Instagram: window.appState.settings.Instagram || SEED_STATE.settings.Instagram,
        WhatsApp: window.appState.settings.WhatsApp || SEED_STATE.settings.WhatsApp,
        Alamat: window.appState.settings.Alamat || SEED_STATE.settings.Alamat,
        Favicon_URL: window.appState.settings.Favicon_URL || ''
      };
    }
  }

  function getCart() {
    try { return JSON.parse(localStorage.getItem(window.APP_CONFIG.CACHE_KEYS.CART) || '[]'); } catch { return []; }
  }
  function saveCart(cart) {
    localStorage.setItem(window.APP_CONFIG.CACHE_KEYS.CART, JSON.stringify(cart));
    window.dispatchEvent(new CustomEvent('cart:updated'));
  }
  function addToCart(item) {
    const cart = getCart();
    const ex = cart.find(c => c.ID_Item === item.ID_Item);
    if (ex) ex.qty += 1;
    else cart.push({ ID_Item: item.ID_Item, Kode: item.Kode, Nama: item.Nama, Harga_Satuan: Number(item.Harga_Satuan) || 0, qty: 1 });
    saveCart(cart);
  }
  function updateCartQty(idItem, delta) {
    let cart = getCart();
    const ex = cart.find(c => c.ID_Item === idItem);
    if (!ex) return;
    ex.qty += delta;
    if (ex.qty <= 0) cart = cart.filter(c => c.ID_Item !== idItem);
    saveCart(cart);
  }
  function clearCart() { saveCart([]); }

  function computeUnitFee(hargaSatuan, beratGram, tipeAddOn) {
    const harga = Math.max(0, Number(hargaSatuan) || 0);
    const berat = Math.max(0, Number(beratGram) || 0);
    const rules = (window.appState.feeRules || []).filter(r => r.Aktif !== 'Tidak' && r.Aktif !== false);

    let baseFee = 0;
    const tiers = rules.filter(r => String(r.Jenis).toLowerCase() === 'tier')
      .sort((a, b) => (Number(a.Min_Harga) || 0) - (Number(b.Min_Harga) || 0));

    for (const t of tiers) {
      const min = Number(t.Min_Harga) || 0;
      const max = (!t.Max_Harga || Number(t.Max_Harga) === 0) ? Infinity : Number(t.Max_Harga);
      if (harga >= min && harga <= max) {
        baseFee = String(t.Tipe_Fee).toLowerCase() === 'persen'
          ? Math.round(harga * (Number(t.Nilai) || 0) / 100)
          : (Number(t.Nilai) || 0);
        break;
      }
    }

    let addOnFee = 0;
    const addons = rules.filter(r => String(r.Jenis).toLowerCase() === 'addon');
    const sel = String(tipeAddOn || '').toLowerCase();
    addons.forEach(a => {
      const lbl = String(a.Label || '').toLowerCase();
      if (lbl.includes('400') || lbl.includes('berat')) {
        if (berat > 400 || sel.includes('berat')) addOnFee += Number(a.Nilai) || 0;
      } else if (lbl.includes('bundling') || lbl.includes('big1') || lbl.includes('b1g1')) {
        if (sel.includes('bundling') || sel.includes('big1') || sel.includes('b1g1')) addOnFee += Number(a.Nilai) || 0;
      } else if (lbl.includes('flash')) {
        if (sel.includes('flash')) addOnFee += Number(a.Nilai) || 0;
      } else if (sel && sel.includes(lbl)) {
        addOnFee += Number(a.Nilai) || 0;
      }
    });
    return { baseFee, addOnFee, totalUnitFee: baseFee + addOnFee };
  }

  function renderWhatsAppInvoice(orderId, customTemplate) {
    const order = window.appState.orders.find(o => o.ID_Order === orderId);
    if (!order) return '';
    const items = window.appState.orderItems.filter(oi => oi.ID_Order === orderId);
    const member = window.appState.members.find(m => m.ID_Member === order.ID_Member) || { Nama: '-' };
    const event = window.appState.events.find(e => e.ID_Event === order.ID_Event) || { Nama_Event: '-' };
    const st = window.appState.settings || SEED_STATE.settings;
    const tpl = customTemplate !== undefined ? customTemplate : (st.Template_WA || DEFAULT_TEMPLATE_WA);

    const fmt = n => Number(n || 0).toLocaleString('id-ID');
    const daftar = items.map((it, idx) => {
      const lineHarga = (Number(it.Harga_Satuan) || 0) * (Number(it.Qty) || 1);
      let row = `${idx + 1}. ${it.Nama_Snapshot} (${it.Qty}x)\nHarga: Rp${fmt(lineHarga)} | Fee: Rp${fmt(it.Fee_Final)} | Subtotal: *Rp${fmt(it.Subtotal)}*`;
      if (it.Fee_Diskon === 'Ya') row += `\n_Fee jastip diskon dari Rp${fmt(it.Fee_Hitung)}_`;
      return row;
    }).join('\n\n');

    return tpl
      .replace(/\{Nama Event\}/g, event.Nama_Event)
      .replace(/\{Nama Member\}/g, member.Nama)
      .replace(/\{Daftar Pesanan\}/g, daftar)
      .replace(/\{Total\}/g, fmt(order.Total_Bayar))
      .replace(/\{Info Pembayaran\}/g, st.Rekening_Info || '');
  }

  async function refreshPublic() {
    if (window.API.isDemoMode()) return window.appState;
    const res = await window.API.get('getPublicBootstrap');
    if (res && res.data) {
      if (res.data.events) window.appState.events = res.data.events;
      if (res.data.items) window.appState.items = res.data.items;
      if (res.data.settings) window.appState.settings = Object.assign({}, window.appState.settings, res.data.settings);
      if (res.data.authConfig) window.appState.authConfig = res.data.authConfig;
      if (res.data.activeEvent) window.appState.selectedEventId = res.data.activeEvent.ID_Event;
      persistLocal();
    }
    return window.appState;
  }

  async function refreshAdmin() {
    if (window.API.isDemoMode()) return window.appState;
    const res = await window.API.post('getAdminBootstrap', {});
    if (res && res.data) {
      Object.assign(window.appState, res.data);
      const act = window.appState.events.find(e => e.Status === 'Aktif') || window.appState.events[0];
      if (act && !window.appState.events.find(e => e.ID_Event === window.appState.selectedEventId)) {
        window.appState.selectedEventId = act.ID_Event;
      }
      persistLocal();
    }
    return window.appState;
  }

  return {
    DEFAULT_TEMPLATE_WA, persistLocal, clearAdminSensitiveState,
    getCart, addToCart, updateCartQty, clearCart,
    computeUnitFee, renderWhatsAppInvoice, refreshPublic, refreshAdmin
  };
})();
