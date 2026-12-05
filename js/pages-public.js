// ============================================================================
// PUBLIC PAGES: KATALOG PUBLIK (PAGINATION + MORE MODAL + w_02 MOBILE) & LOGIN
// ============================================================================
window.PublicPages = (function () {
  let pubFilter = { q: '', kategori: 'Semua', status: 'Semua', sort: 'default', page: 1 };
  const PAGE_SIZE = 12;

  function renderCatalog() {
    const main = document.getElementById('publicMain');
    const st = window.appState;
    const activeEvent = st.events.find(e => e.Status === 'Aktif') || st.events[0] || {
      Nama_Event: 'Event Jastip Aktif', Lokasi: 'Venue Event', Tanggal: '-', Tutup_PO: ''
    };
    const eventItems = window.UI.sortDesc(
      (st.items || []).filter(it => !activeEvent.ID_Event || it.ID_Event === activeEvent.ID_Event)
    );
    const categories = ['Semua', ...new Set(eventItems.map(i => i.Kategori).filter(Boolean))];

    window.App.applyBranding();
    const brandName = (st.settings && st.settings.Nama_Toko) || 'Jastip by @anissafnr';
    const waPhone = (st.settings && st.settings.WhatsApp) || '081293848450';
    const waHref = window.UI.waLink(waPhone, `Hai kak ${brandName}! Aku mau tanya jadwal & titip barang di ${activeEvent.Nama_Event} dong 💗`);
    document.getElementById('footerWaBtn').href = waHref;

    main.innerHTML = `
      <section class="hero-card">
        <div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="badge badge-act">Event Aktif</span>
            ${activeEvent.Tutup_PO ? `<span class="badge badge-warn">Tutup PO: ${window.UI.esc(activeEvent.Tutup_PO)}</span>` : ''}
          </div>
          <div class="hero-script">Yuk, belanja tanpa ribet!</div>
          <h1 class="hero-title">${window.UI.esc(activeEvent.Nama_Event)}</h1>
          <div class="hero-meta">
            <span><strong>Lokasi:</strong> ${window.UI.esc(activeEvent.Lokasi || '-')}</span>
            <span><strong>Tanggal:</strong> ${window.UI.esc(activeEvent.Tanggal || '-')}</span>
          </div>
          <p class="text-sec" style="margin:0;font-size:13.5px;">
            Layanan jastip resmi terpercaya belanja skincare, makeup, bundle promo pameran, dan produk eksklusif langsung dari venue tanpa antre panjang.
          </p>
        </div>
        <div class="hero-cta-box">
          <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em;font-weight:700;margin-bottom:8px;">Pesan &amp; Konsultasi</div>
          <a href="${waHref}" target="_blank" rel="noopener" class="btn btn-hero" style="width:100%;">Order via WhatsApp</a>
          <p class="field-hint" style="margin-top:8px;">Fast response &bull; Pilih barang dari katalog lalu kirim list langsung via WhatsApp.</p>
        </div>
      </section>

      <section class="filter-bar" aria-label="Pencarian dan Filter Katalog">
        <div class="search-wrap">
          <input id="pubSearchInput" name="pubSearchInput" class="input" type="search" placeholder="Cari nama barang, brand, kode..." value="${window.UI.esc(pubFilter.q)}" aria-label="Cari barang" />
        </div>
        <select id="pubCatSelect" name="pubCatSelect" class="select" aria-label="Filter Kategori">
          ${categories.map(c => `<option value="${window.UI.esc(c)}" ${pubFilter.kategori === c ? 'selected' : ''}>Kategori: ${window.UI.esc(c)}</option>`).join('')}
        </select>
        <select id="pubStatusSelect" name="pubStatusSelect" class="select" aria-label="Filter Status">
          <option value="Semua" ${pubFilter.status === 'Semua' ? 'selected' : ''}>Status: Semua</option>
          <option value="Available" ${pubFilter.status === 'Available' ? 'selected' : ''}>Available</option>
          <option value="Tidak Available" ${pubFilter.status === 'Tidak Available' ? 'selected' : ''}>Tidak Available</option>
        </select>
        <select id="pubSortSelect" name="pubSortSelect" class="select" aria-label="Urutkan">
          <option value="default" ${pubFilter.sort === 'default' ? 'selected' : ''}>Urutkan: Terbaru</option>
          <option value="low" ${pubFilter.sort === 'low' ? 'selected' : ''}>Harga Terendah</option>
          <option value="high" ${pubFilter.sort === 'high' ? 'selected' : ''}>Harga Tertinggi</option>
        </select>
      </section>

      <div class="cat-chips-strip" id="pubCatChips" role="tablist" aria-label="Kategori Cepat">
        ${categories.map(c => `<button type="button" class="cat-chip ${pubFilter.kategori === c ? 'active' : ''}" data-cat="${window.UI.esc(c)}">${window.UI.esc(c)}</button>`).join('')}
      </div>

      <div id="pubCatalogTop" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:6px;">
        <div style="font-size:12px;font-weight:700;letter-spacing:0.05em;color:var(--text-secondary);text-transform:uppercase;" id="pubResultCount">
          Katalog Produk
        </div>
        <div style="font-size:12px;color:var(--text-muted);">Harga tertera adalah harga barang (belum termasuk fee jastip)</div>
      </div>

      <div id="pubCatalogGrid" class="catalog-grid"></div>
      <div id="pubCatalogPagination"></div>

      <section id="keunggulan" class="benefits-box">
        <div class="brand-script" style="font-size:32px;">Kenapa Titip di Sini?</div>
        <h2 class="h-serif" style="font-size:21px;margin-top:2px;">Keunggulan Jastip @anissafnr</h2>
        <div class="benefits-grid">
          <div class="benefit-item">
            <div class="benefit-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <strong>100% Original</strong>
            <p class="field-hint" style="margin:0;">Dibeli langsung dari official booth resmi pameran.</p>
          </div>
          <div class="benefit-item">
            <div class="benefit-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
            </div>
            <strong>Pengiriman Cepat</strong>
            <p class="field-hint" style="margin:0;">Pilihan COD venue maupun pengiriman ekspedisi H+1.</p>
          </div>
          <div class="benefit-item">
            <div class="benefit-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10h.01"/><path d="M12 10h.01"/><path d="M16 10h.01"/></svg>
            </div>
            <strong>Transparan &amp; Ramah</strong>
            <p class="field-hint" style="margin:0;">Nota rincian jelas dalam teks WhatsApp, gambar &amp; faktur cetak resmi.</p>
          </div>
        </div>
      </section>
    `;

    renderGridOnly(eventItems);

    const onSearch = window.UI.debounce((val) => { pubFilter.q = val; pubFilter.page = 1; renderGridOnly(eventItems); }, 150);
    document.getElementById('pubSearchInput').oninput = (e) => onSearch(e.target.value);
    document.getElementById('pubCatSelect').onchange = (e) => {
      pubFilter.kategori = e.target.value; pubFilter.page = 1;
      syncCategoryChips(); renderGridOnly(eventItems);
    };
    document.getElementById('pubStatusSelect').onchange = (e) => { pubFilter.status = e.target.value; pubFilter.page = 1; renderGridOnly(eventItems); };
    document.getElementById('pubSortSelect').onchange = (e) => { pubFilter.sort = e.target.value; pubFilter.page = 1; renderGridOnly(eventItems); };

    document.querySelectorAll('#pubCatChips .cat-chip').forEach(ch => {
      ch.onclick = () => {
        pubFilter.kategori = ch.dataset.cat; pubFilter.page = 1;
        document.getElementById('pubCatSelect').value = pubFilter.kategori;
        syncCategoryChips(); renderGridOnly(eventItems);
      };
    });

    function syncCategoryChips() {
      document.querySelectorAll('#pubCatChips .cat-chip').forEach(ch => {
        ch.classList.toggle('active', ch.dataset.cat === pubFilter.kategori);
      });
    }

    updateCartBars();
  }

  function openProductDetailModal(item) {
    const avail = item.Status === 'Available';
    const resolvedDetailImg = item.URL_Gambar ? window.UI.imgUrl(item.URL_Gambar) : '';
    const imgBlock = resolvedDetailImg
      ? `<div style="background:var(--surface-ivory);border:1px solid var(--border);border-radius:16px;padding:12px;margin-bottom:16px;display:flex;align-items:center;justify-content:center;max-height:360px;">
           <img src="${window.UI.esc(resolvedDetailImg)}" alt="${window.UI.esc(item.Nama)}" referrerpolicy="no-referrer" class="js-img-fallback" style="max-height:330px;width:auto;max-width:100%;object-fit:contain;border-radius:10px;" />
           <div class="prod-placeholder" style="display:none;min-height:140px;"><span style="font-family:var(--font-script);font-size:26px;">Jastip</span><small>${window.UI.esc(item.Kategori || 'Produk')}</small></div>
         </div>`
      : '';

    window.UI.openModal(
      'Detail Barang Katalog',
      `${imgBlock}
       <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
         ${window.UI.statusBadge(item.Status)}
         ${item.Kategori ? `<span class="badge badge-act">${window.UI.esc(item.Kategori)}</span>` : ''}
         ${item.Tipe_AddOn ? `<span class="badge badge-warn">${window.UI.esc(item.Tipe_AddOn)}</span>` : ''}
       </div>
       <div class="field-hint" style="margin-bottom:4px;">Kode: <strong>${window.UI.esc(item.Kode || '-')}</strong>${Number(item.Berat_gram) ? ` &bull; Berat: ${Number(item.Berat_gram)} gr` : ''}</div>
       <h3 class="h-serif" style="font-size:21px;margin-bottom:8px;">${window.UI.esc(item.Nama)}</h3>
       <div class="h-serif tabular" style="font-size:24px;color:var(--primary-dark);margin-bottom:14px;">${window.UI.rp(item.Harga_Satuan)}</div>
       <div class="card-ivory" style="padding:14px;border-radius:14px;border:1px solid var(--border);">
         <div class="field-label" style="margin-bottom:4px;">Keterangan Produk</div>
         <p style="margin:0;white-space:pre-wrap;font-size:14px;color:var(--text-secondary);">${window.UI.esc(item.Keterangan || 'Tidak ada keterangan tambahan.')}</p>
       </div>
       <p class="field-hint" style="margin-top:10px;">Harga di atas adalah harga barang (belum termasuk fee jastip).</p>`,
      `<button type="button" class="btn btn-ghost btn-sm" data-close-modal="1">Tutup</button>
       <button type="button" class="btn ${avail ? 'btn-hero' : 'btn-light'} btn-sm" id="btnAddDetailCart" ${avail ? '' : 'disabled'}>
         ${avail ? 'Titip Sekarang' : 'Stok Habis'}
       </button>`
    );

    const addBtn = document.getElementById('btnAddDetailCart');
    if (addBtn && avail) {
      addBtn.onclick = () => {
        window.Store.addToCart(item);
        window.UI.toast(`"${item.Nama}" ditambahkan ke daftar titipan`);
        window.UI.closeModal();
      };
    }
  }

  function renderGridOnly(sourceItems) {
    const grid = document.getElementById('pubCatalogGrid');
    const pgEl = document.getElementById('pubCatalogPagination');
    const q = pubFilter.q.trim().toLowerCase();
    let list = sourceItems.filter(it => {
      if (pubFilter.kategori !== 'Semua' && it.Kategori !== pubFilter.kategori) return false;
      if (pubFilter.status !== 'Semua' && it.Status !== pubFilter.status) return false;
      if (q && !(String(it.Nama).toLowerCase().includes(q) || String(it.Kode).toLowerCase().includes(q) || String(it.Kategori).toLowerCase().includes(q) || String(it.Keterangan).toLowerCase().includes(q))) return false;
      return true;
    });
    if (pubFilter.sort === 'low') list = [...list].sort((a, b) => a.Harga_Satuan - b.Harga_Satuan);
    if (pubFilter.sort === 'high') list = [...list].sort((a, b) => b.Harga_Satuan - a.Harga_Satuan);

    const paged = window.UI.paginate(list, pubFilter.page, PAGE_SIZE);
    pubFilter.page = paged.page;

    document.getElementById('pubResultCount').textContent = `KATALOG PRODUK (${list.length} ITEM DITEMUKAN)`;

    if (!paged.items.length) {
      grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:40px;"><p class="text-sec">Tidak ada barang yang cocok dengan filter pencarian.</p></div>`;
      pgEl.innerHTML = '';
      return;
    }

    grid.innerHTML = paged.items.map(it => {
      const avail = it.Status === 'Available';
      const desc = String(it.Keterangan || '').trim();
      const isLongText = desc.length > 48 || String(it.Nama || '').length > 46 || desc.includes('\n');
      const resolvedCardImg = it.URL_Gambar ? window.UI.imgUrl(it.URL_Gambar) : '';
      const imgHtml = resolvedCardImg
        ? `<img src="${window.UI.esc(resolvedCardImg)}" alt="${window.UI.esc(it.Nama)}" loading="lazy" referrerpolicy="no-referrer" class="js-img-fallback" />
           <div class="prod-placeholder" style="display:none;"><span style="font-family:var(--font-script);font-size:26px;">Jastip</span><small>${window.UI.esc(it.Kategori || 'Produk')}</small></div>`
        : `<div class="prod-placeholder"><span style="font-family:var(--font-script);font-size:26px;">Jastip</span><small>${window.UI.esc(it.Kategori || 'Produk')}</small></div>`;

      return `
        <article class="prod-card">
          <div class="prod-img-wrap btn-open-detail" data-id="${window.UI.esc(it.ID_Item)}" title="Lihat detail barang">
            ${imgHtml}
            <div class="prod-status-pos">${window.UI.statusBadge(it.Status)}</div>
            ${it.Kategori ? `<span class="prod-cat-pos">${window.UI.esc(it.Kategori)}</span>` : ''}
          </div>
          <div class="prod-body">
            <div class="prod-code">${window.UI.esc(it.Kode || '')}${it.Tipe_AddOn ? ' &bull; ' + window.UI.esc(it.Tipe_AddOn) : ''}</div>
            <h3 class="prod-title btn-open-detail" data-id="${window.UI.esc(it.ID_Item)}">${window.UI.esc(it.Nama)}</h3>
            ${desc ? `<p class="prod-desc">${window.UI.esc(desc)}</p>` : ''}
            ${isLongText ? `<button type="button" class="btn-more-inline btn-open-detail" data-id="${window.UI.esc(it.ID_Item)}">More &rsaquo;</button>` : ''}
            <div class="prod-price tabular">${window.UI.rp(it.Harga_Satuan)}</div>
            <button type="button" class="btn ${avail ? 'btn-hero' : 'btn-light'} btn-sm btn-add-cart" data-id="${window.UI.esc(it.ID_Item)}" ${avail ? '' : 'disabled'}>
              ${avail ? 'Titip Sekarang' : 'Stok Habis'}
            </button>
          </div>
        </article>
      `;
    }).join('');

    pgEl.innerHTML = window.UI.paginationHtml(paged, 'produk', 'pubCatalog');
    window.UI.bindPagination(pgEl, (nextPg) => {
      pubFilter.page = nextPg;
      renderGridOnly(sourceItems);
      document.getElementById('pubCatalogTop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    grid.querySelectorAll('.btn-open-detail').forEach(el => {
      el.onclick = () => {
        const item = sourceItems.find(x => x.ID_Item === el.dataset.id);
        if (item) openProductDetailModal(item);
      };
    });

    grid.querySelectorAll('.btn-add-cart').forEach(btn => {
      btn.onclick = () => {
        const item = sourceItems.find(x => x.ID_Item === btn.dataset.id);
        if (!item) return;
        window.Store.addToCart(item);
        window.UI.toast(`"${item.Nama}" ditambahkan ke daftar titipan`);
      };
    });
  }

  function updateCartBars() {
    const cart = window.Store.getCart();
    const qty = cart.reduce((s, i) => s + i.qty, 0);
    const total = cart.reduce((s, i) => s + i.Harga_Satuan * i.qty, 0);
    const topBadge = document.getElementById('topCartCount');
    if (topBadge) topBadge.textContent = qty;

    const bar = document.getElementById('floatingCartBar');
    if (!bar) return;
    const showBar = qty > 0 && !document.getElementById('publicShell').classList.contains('hidden');
    if (showBar) {
      bar.classList.remove('hidden');
      document.getElementById('floatCartCount').textContent = `${qty} Barang Dipilih`;
      document.getElementById('floatCartTotal').textContent = `Estimasi: ${window.UI.rp(total)}`;
    } else {
      bar.classList.add('hidden');
    }
    document.body.classList.toggle('has-floating-cart', showBar);
  }

  function openCartModal() {
    const cart = window.Store.getCart();
    const st = window.appState;
    const activeEvent = st.events.find(e => e.Status === 'Aktif') || st.events[0] || { Nama_Event: 'Event Jastip' };
    const total = cart.reduce((s, i) => s + i.Harga_Satuan * i.qty, 0);

    if (!cart.length) {
      window.UI.openModal('Daftar Titipan Anda', '<p class="text-sec">Belum ada barang dipilih. Klik "Titip Sekarang" pada katalog untuk mulai menyusun daftar titipan.</p>');
      return;
    }

    const rows = cart.map(c => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);gap:10px;">
        <div style="flex:1;">
          <strong>${window.UI.esc(c.Nama)}</strong>
          <div class="field-hint">${window.UI.rp(c.Harga_Satuan)} / item</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button type="button" class="btn btn-light btn-xs cart-qty" data-id="${window.UI.esc(c.ID_Item)}" data-d="-1">&minus;</button>
          <strong style="min-width:24px;text-align:center;">${Number(c.qty) || 1}</strong>
          <button type="button" class="btn btn-light btn-xs cart-qty" data-id="${window.UI.esc(c.ID_Item)}" data-d="1">+</button>
        </div>
      </div>
    `).join('');

    const waText = `Hai kak! 💗 Aku mau titip barang untuk *${activeEvent.Nama_Event}*:\n\n` +
      cart.map((c, i) => `${i + 1}. ${c.Nama} (${c.qty}x) — ${window.UI.rp(c.Harga_Satuan * c.qty)}`).join('\n') +
      `\n\nEstimasi harga barang: *${window.UI.rp(total)}* (belum termasuk fee jastip). Mohon info total + fee ya kak! 😊`;
    const waHref = window.UI.waLink((st.settings && st.settings.WhatsApp) || '081293848450', waText);

    window.UI.openModal(
      'Daftar Titipan Anda',
      `${rows}
       <div style="display:flex;justify-content:space-between;margin-top:14px;font-weight:700;">
         <span>Estimasi Total Barang</span><span>${window.UI.rp(total)}</span>
       </div>
       <p class="field-hint">Daftar ini akan dikirim ke WhatsApp Admin untuk dikonfirmasi &amp; dibuatkan nota resmi.</p>`,
      `<button type="button" class="btn btn-ghost btn-sm" id="btnClearCartModal">Kosongkan</button>
       <a href="${waHref}" target="_blank" rel="noopener" class="btn btn-wa btn-sm">Kirim List ke WhatsApp</a>`
    );

    document.querySelectorAll('.cart-qty').forEach(b => {
      b.onclick = () => { window.Store.updateCartQty(b.dataset.id, Number(b.dataset.d)); openCartModal(); };
    });
    const clr = document.getElementById('btnClearCartModal');
    if (clr) clr.onclick = () => { window.Store.clearCart(); window.UI.closeModal(); };
  }

  let turnstileWidgetId = null;
  let turnstileToken = '';
  let turnstileMountedKey = '';
  let turnstilePendingKey = '';
  let loginMounted = false;

  function destroyTurnstileWidget() {
    if (turnstileWidgetId !== null && window.turnstile && typeof window.turnstile.remove === 'function') {
      try { window.turnstile.remove(turnstileWidgetId); } catch (_) {}
    }
    turnstileWidgetId = null;
    turnstileToken = '';
    turnstileMountedKey = '';
    turnstilePendingKey = '';
  }

  function unmountLogin() {
    destroyTurnstileWidget();
    loginMounted = false;
    const shell = document.getElementById('loginShell');
    if (shell) shell.innerHTML = '';
  }

  function loadAndMountTurnstile(siteKey) {
    const mount = document.getElementById('turnstileMount');
    if (!mount || !siteKey) return;
    // Jangan pasang ulang widget jika sudah aktif dengan siteKey yang sama
    if (turnstileWidgetId !== null && turnstileMountedKey === siteKey && mount.childElementCount > 0) {
      return;
    }
    mount.classList.remove('hidden');
    turnstilePendingKey = siteKey;

    const renderWidget = () => {
      const currentMount = document.getElementById('turnstileMount');
      if (!window.turnstile || !currentMount || !loginMounted || turnstilePendingKey !== siteKey) return;
      if (turnstileWidgetId !== null) {
        try { window.turnstile.remove(turnstileWidgetId); } catch (_) {}
        turnstileWidgetId = null;
      }
      currentMount.innerHTML = '';
      turnstileToken = '';
      turnstileMountedKey = siteKey;
      turnstileWidgetId = window.turnstile.render(currentMount, {
        sitekey: siteKey,
        theme: 'light',
        retry: 'auto',
        'refresh-expired': 'auto',
        callback: (tok) => {
          turnstileToken = tok;
          const errBox = document.getElementById('loginErrorBox');
          if (errBox && errBox.dataset.tsErr === '1') {
            errBox.classList.add('hidden');
            delete errBox.dataset.tsErr;
          }
        },
        'expired-callback': () => { turnstileToken = ''; },
        'error-callback': (code) => {
          turnstileToken = '';
          const errBox = document.getElementById('loginErrorBox');
          if (errBox && loginMounted) {
            errBox.dataset.tsErr = '1';
            errBox.textContent = 'Verifikasi Cloudflare gagal dimuat (' + (code || 'koneksi terputus') + '). Periksa koneksi internet lalu muat ulang halaman.';
            errBox.classList.remove('hidden');
          }
        }
      });
    };

    if (window.turnstile) { renderWidget(); return; }
    let s = document.getElementById('cfTurnstileScript');
    if (!s) {
      s = document.createElement('script');
      s.id = 'cfTurnstileScript';
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.defer = true;
      s.addEventListener('load', renderWidget, { once: true });
      document.head.appendChild(s);
    } else {
      s.addEventListener('load', renderWidget, { once: true });
    }
  }

  function syncTurnstileIfOpen() {
    if (!loginMounted) return;
    const cfg = window.appState && window.appState.authConfig;
    if (cfg && cfg.turnstileEnabled && cfg.turnstileSiteKey) {
      loadAndMountTurnstile(cfg.turnstileSiteKey);
    }
  }

  function renderLogin() {
    const shell = document.getElementById('loginShell');
    // Hindari re-render destruktif bila form login sudah tampil di DOM
    if (loginMounted && document.getElementById('adminLoginForm')) {
      syncTurnstileIfOpen();
      return;
    }
    destroyTurnstileWidget();
    loginMounted = true;
    const loginRenderedAt = Date.now();

    shell.innerHTML = `
      <div class="login-card">
        <div class="brand-emblem" style="margin:0 auto 12px;width:48px;height:48px;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
        </div>
        <div class="brand-script" style="font-size:32px;">Jastip by @anissafnr</div>
        <h1 class="h-serif" style="font-size:24px;margin-top:2px;">Login Admin</h1>
        <p class="field-hint">Masuk untuk mengelola event, katalog produk, member, pesanan, dan nota resmi.</p>
        <div id="loginErrorBox" class="login-error hidden" style="margin-top:14px;"></div>
        <form id="adminLoginForm" autocomplete="on">
          <!-- Honeypot Anti-Bot (F-05): tidak terlihat oleh pengguna manusia -->
          <div style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;" aria-hidden="true">
            <label for="loginHpWebsite">Website</label>
            <input id="loginHpWebsite" name="hp_website" type="text" tabindex="-1" autocomplete="off" value="" />
          </div>
          <div>
            <label class="field-label" for="loginEmail">Email Admin</label>
            <input id="loginEmail" name="email" class="input" type="email" required autocomplete="username" placeholder="anissa@jastip.id" value="${window.API.isDemoMode() ? 'anissa@jastip.id' : ''}" />
          </div>
          <div>
            <label class="field-label" for="loginPass">Kata Sandi</label>
            <input id="loginPass" name="password" class="input" type="password" required autocomplete="current-password" placeholder="Masukkan kata sandi" value="${window.API.isDemoMode() ? 'Admin123!' : ''}" />
          </div>
          <div id="turnstileMount" class="hidden" style="display:flex;justify-content:center;margin:4px 0;"></div>
          <button type="submit" id="btnLoginSubmit" class="btn btn-hero" style="width:100%;margin-top:6px;">Masuk ke Dashboard &rarr;</button>
          <p class="field-hint" style="text-align:center;margin:4px 0 0;">Sesi disimpan sementara di tab ini (maks. 2 jam &amp; otomatis keluar setelah 30 menit idle).</p>
        </form>
        <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border);">
          <a href="#katalog" class="btn btn-ghost btn-sm">&larr; Kembali ke Katalog Publik</a>
        </div>
      </div>
    `;

    // Cek apakah Cloudflare Turnstile diaktifkan di Script Properties server
    const cachedSiteKey = window.appState.authConfig && window.appState.authConfig.turnstileSiteKey;
    if (cachedSiteKey && window.appState.authConfig.turnstileEnabled) {
      loadAndMountTurnstile(cachedSiteKey);
    } else if (!window.API.isDemoMode()) {
      window.API.post('getAuthConfig', {}).then(res => {
        if (res && res.data) {
          window.appState.authConfig = res.data;
          if (loginMounted && res.data.turnstileEnabled && res.data.turnstileSiteKey) {
            loadAndMountTurnstile(res.data.turnstileSiteKey);
          }
        }
      }).catch(() => {});
    }

    document.getElementById('adminLoginForm').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('loginErrorBox');
      const btn = document.getElementById('btnLoginSubmit');
      errBox.classList.add('hidden');

      const hpVal = (document.getElementById('loginHpWebsite')?.value || '').trim();
      if (hpVal) return; // Blokir bot pengisi honeypot secara diam-diam

      // Cegah submit instan oleh skrip bot (< 600ms sejak form dibuka)
      if (!window.API.isDemoMode() && (Date.now() - loginRenderedAt) < 600) {
        errBox.textContent = 'Mohon tunggu sebentar sebelum masuk.';
        errBox.classList.remove('hidden');
        return;
      }

      const turnstileRequired = !!(window.appState.authConfig && window.appState.authConfig.turnstileEnabled);
      if (!window.API.isDemoMode() && turnstileRequired && !turnstileToken) {
        errBox.textContent = 'Selesaikan verifikasi keamanan (Cloudflare Turnstile) terlebih dahulu.';
        errBox.classList.remove('hidden');
        return;
      }

      btn.disabled = true; btn.textContent = 'Memverifikasi...';
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPass').value;

      try {
        if (window.API.isDemoMode()) {
          window.API.setToken('demo_token_local_preview_000000000000');
          window.UI.toast('Masuk dalam Mode Pratinjau Lokal');
          window.location.hash = '#dashboard';
          return;
        }
        const res = await window.API.post('login', {
          email,
          password,
          hp_website: hpVal,
          cfToken: turnstileToken
        });
        unmountLogin();
        window.API.setToken(res.token);
        window.appState.currentAdmin = res.admin;
        window.UI.toast(res.message || 'Login berhasil');
        await window.Store.refreshAdmin();
        window.location.hash = '#dashboard';
      } catch (err) {
        errBox.textContent = err.message || 'Email atau kata sandi salah.';
        errBox.classList.remove('hidden');
        if (window.turnstile && turnstileWidgetId !== null) {
          try { window.turnstile.reset(turnstileWidgetId); turnstileToken = ''; } catch (_) {}
        }
      } finally {
        btn.disabled = false; btn.textContent = 'Masuk ke Dashboard →';
      }
    };
  }

  return { renderCatalog, renderLogin, unmountLogin, syncTurnstileIfOpen, updateCartBars, openCartModal };
})();
