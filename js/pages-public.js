// ============================================================================
// PUBLIC PAGES: KATALOG PUBLIK (TANPA LOGIN) & HALAMAN LOGIN ADMIN
// ============================================================================
window.PublicPages = (function () {
  let pubFilter = { q: '', kategori: 'Semua', status: 'Semua', sort: 'default' };

  function renderCatalog() {
    const main = document.getElementById('publicMain');
    const st = window.appState;
    const activeEvent = st.events.find(e => e.Status === 'Aktif') || st.events[0] || {
      Nama_Event: 'Event Jastip Aktif', Lokasi: 'Venue Event', Tanggal: '-', Tutup_PO: ''
    };
    const eventItems = (st.items || []).filter(it => !activeEvent.ID_Event || it.ID_Event === activeEvent.ID_Event);
    const categories = ['Semua', ...new Set(eventItems.map(i => i.Kategori).filter(Boolean))];

    // Update branding & footer links
    const brandName = (st.settings && st.settings.Nama_Toko) || 'Jastip by @anissafnr';
    document.getElementById('pubBrandName').textContent = brandName;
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
          <p class="text-sec" style="margin:0;font-size:14px;">
            Layanan jastip resmi terpercaya belanja skincare, makeup, bundle promo pameran, dan produk eksklusif langsung dari venue tanpa antre panjang.
          </p>
        </div>
        <div class="hero-cta-box">
          <div style="font-size:12px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em;font-weight:700;margin-bottom:8px;">Pesan &amp; Konsultasi</div>
          <a href="${waHref}" target="_blank" rel="noopener" class="btn btn-hero" style="width:100%;">Order via WhatsApp</a>
          <p class="field-hint" style="margin-top:10px;">Fast response &bull; Pilih barang dari katalog lalu kirim list langsung via WhatsApp.</p>
        </div>
      </section>

      <section class="filter-bar" aria-label="Pencarian dan Filter Katalog">
        <div class="search-wrap">
          <input id="pubSearchInput" class="input" type="search" placeholder="Cari nama barang, brand, kode..." value="${window.UI.esc(pubFilter.q)}" aria-label="Cari barang" />
        </div>
        <select id="pubCatSelect" class="select" aria-label="Filter Kategori">
          ${categories.map(c => `<option value="${window.UI.esc(c)}" ${pubFilter.kategori === c ? 'selected' : ''}>Kategori: ${window.UI.esc(c)}</option>`).join('')}
        </select>
        <select id="pubStatusSelect" class="select" aria-label="Filter Status">
          <option value="Semua" ${pubFilter.status === 'Semua' ? 'selected' : ''}>Status: Semua</option>
          <option value="Available" ${pubFilter.status === 'Available' ? 'selected' : ''}>Available</option>
          <option value="Tidak Available" ${pubFilter.status === 'Tidak Available' ? 'selected' : ''}>Tidak Available</option>
        </select>
        <select id="pubSortSelect" class="select" aria-label="Urutkan">
          <option value="default" ${pubFilter.sort === 'default' ? 'selected' : ''}>Urutkan: Rekomendasi</option>
          <option value="low" ${pubFilter.sort === 'low' ? 'selected' : ''}>Harga Terendah</option>
          <option value="high" ${pubFilter.sort === 'high' ? 'selected' : ''}>Harga Tertinggi</option>
        </select>
      </section>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
        <div style="font-size:12px;font-weight:700;letter-spacing:0.05em;color:var(--text-secondary);text-transform:uppercase;" id="pubResultCount">
          Katalog Produk
        </div>
        <div style="font-size:12px;color:var(--text-muted);">Harga tertera adalah harga barang (belum termasuk fee jastip)</div>
      </div>

      <div id="pubCatalogGrid" class="catalog-grid"></div>

      <section id="keunggulan" class="benefits-box">
        <div class="brand-script" style="font-size:34px;">Kenapa Titip di Sini?</div>
        <h2 class="h-serif" style="font-size:22px;margin-top:2px;">Keunggulan Jastip @anissafnr</h2>
        <div class="benefits-grid">
          <div class="benefit-item"><strong>100% Original</strong><p class="field-hint">Dibeli langsung dari official booth resmi pameran.</p></div>
          <div class="benefit-item"><strong>Packing Rapi</strong><p class="field-hint">Bubble wrap tebal &amp; kardus proteksi ekstra aman.</p></div>
          <div class="benefit-item"><strong>Pengiriman Cepat</strong><p class="field-hint">Pilihan COD venue maupun pengiriman ekspedisi H+1.</p></div>
          <div class="benefit-item"><strong>Transparan &amp; Ramah</strong><p class="field-hint">Nota rincian jelas dalam teks WhatsApp &amp; PDF resmi.</p></div>
        </div>
      </section>
    `;

    renderGridOnly(eventItems);

    const onSearch = window.UI.debounce((val) => { pubFilter.q = val; renderGridOnly(eventItems); }, 150);
    document.getElementById('pubSearchInput').oninput = (e) => onSearch(e.target.value);
    document.getElementById('pubCatSelect').onchange = (e) => { pubFilter.kategori = e.target.value; renderGridOnly(eventItems); };
    document.getElementById('pubStatusSelect').onchange = (e) => { pubFilter.status = e.target.value; renderGridOnly(eventItems); };
    document.getElementById('pubSortSelect').onchange = (e) => { pubFilter.sort = e.target.value; renderGridOnly(eventItems); };
    updateCartBars();
  }

  function renderGridOnly(sourceItems) {
    const grid = document.getElementById('pubCatalogGrid');
    const q = pubFilter.q.trim().toLowerCase();
    let list = sourceItems.filter(it => {
      if (pubFilter.kategori !== 'Semua' && it.Kategori !== pubFilter.kategori) return false;
      if (pubFilter.status !== 'Semua' && it.Status !== pubFilter.status) return false;
      if (q && !(String(it.Nama).toLowerCase().includes(q) || String(it.Kode).toLowerCase().includes(q) || String(it.Kategori).toLowerCase().includes(q) || String(it.Keterangan).toLowerCase().includes(q))) return false;
      return true;
    });
    if (pubFilter.sort === 'low') list = [...list].sort((a, b) => a.Harga_Satuan - b.Harga_Satuan);
    if (pubFilter.sort === 'high') list = [...list].sort((a, b) => b.Harga_Satuan - a.Harga_Satuan);

    document.getElementById('pubResultCount').textContent = `KATALOG PRODUK (${list.length} ITEM DITEMUKAN)`;

    if (!list.length) {
      grid.innerHTML = `<div class="card form-full" style="grid-column:1/-1;text-align:center;padding:40px;"><p class="text-sec">Tidak ada barang yang cocok dengan filter pencarian.</p></div>`;
      return;
    }

    grid.innerHTML = list.map(it => {
      const avail = it.Status === 'Available';
      const imgHtml = it.URL_Gambar
        ? `<img src="${window.UI.esc(it.URL_Gambar)}" alt="${window.UI.esc(it.Nama)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
           <div class="prod-placeholder" style="display:none;"><span style="font-family:var(--font-script);font-size:26px;">Jastip</span><small>${window.UI.esc(it.Kategori || 'Produk')}</small></div>`
        : `<div class="prod-placeholder"><span style="font-family:var(--font-script);font-size:26px;">Jastip</span><small>${window.UI.esc(it.Kategori || 'Produk')}</small></div>`;

      return `
        <article class="prod-card">
          <div class="prod-img-wrap">
            ${imgHtml}
            <div class="prod-status-pos">${window.UI.statusBadge(it.Status)}</div>
            ${it.Kategori ? `<span class="prod-cat-pos">${window.UI.esc(it.Kategori)}</span>` : ''}
          </div>
          <div class="prod-body">
            <div class="prod-code">${window.UI.esc(it.Kode || '')}${it.Tipe_AddOn ? ' &bull; ' + window.UI.esc(it.Tipe_AddOn) : ''}</div>
            <h3 class="prod-title">${window.UI.esc(it.Nama)}</h3>
            ${it.Keterangan ? `<p class="prod-desc">${window.UI.esc(it.Keterangan)}</p>` : ''}
            <div class="prod-price tabular">${window.UI.rp(it.Harga_Satuan)}</div>
            <button type="button" class="btn ${avail ? 'btn-primary' : 'btn-light'} btn-sm btn-add-cart" data-id="${window.UI.esc(it.ID_Item)}" ${avail ? '' : 'disabled'}>
              ${avail ? 'Titip Sekarang' : 'Stok Habis'}
            </button>
          </div>
        </article>
      `;
    }).join('');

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
    if (qty > 0 && !document.getElementById('publicShell').classList.contains('hidden')) {
      bar.classList.remove('hidden');
      document.getElementById('floatCartCount').textContent = `${qty} Barang Dipilih`;
      document.getElementById('floatCartTotal').textContent = `Estimasi barang: ${window.UI.rp(total)}`;
    } else {
      bar.classList.add('hidden');
    }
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
          <button type="button" class="btn btn-light btn-xs cart-qty" data-id="${c.ID_Item}" data-d="-1">&minus;</button>
          <strong style="min-width:24px;text-align:center;">${c.qty}</strong>
          <button type="button" class="btn btn-light btn-xs cart-qty" data-id="${c.ID_Item}" data-d="1">+</button>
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

  function renderLogin() {
    const shell = document.getElementById('loginShell');
    shell.innerHTML = `
      <div class="login-card">
        <div class="brand-emblem" style="margin:0 auto 12px;width:48px;height:48px;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
        </div>
        <div class="brand-script" style="font-size:32px;">Jastip by @anissafnr</div>
        <h1 class="h-serif" style="font-size:24px;margin-top:2px;">Login Admin</h1>
        <p class="field-hint">Masuk untuk mengelola event, katalog produk, member, pesanan, dan nota resmi.</p>
        <div id="loginErrorBox" class="login-error hidden" style="margin-top:14px;"></div>
        <form id="adminLoginForm">
          <div>
            <label class="field-label" for="loginEmail">Email Admin</label>
            <input id="loginEmail" class="input" type="email" required placeholder="anissa@jastip.id" value="${window.API.isDemoMode() ? 'anissa@jastip.id' : ''}" />
          </div>
          <div>
            <label class="field-label" for="loginPass">Kata Sandi</label>
            <input id="loginPass" class="input" type="password" required placeholder="Masukkan kata sandi" value="${window.API.isDemoMode() ? 'Admin123!' : ''}" />
          </div>
          <button type="submit" id="btnLoginSubmit" class="btn btn-hero" style="width:100%;margin-top:6px;">Masuk ke Dashboard &rarr;</button>
        </form>
        <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border);">
          <a href="#katalog" class="btn btn-ghost btn-sm">&larr; Kembali ke Katalog Publik</a>
        </div>
      </div>
    `;

    document.getElementById('adminLoginForm').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('loginErrorBox');
      const btn = document.getElementById('btnLoginSubmit');
      errBox.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Memverifikasi...';

      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPass').value;

      try {
        if (window.API.isDemoMode()) {
          window.API.setToken('demo_token');
          window.UI.toast('Masuk dalam Mode Pratinjau Lokal');
          window.location.hash = '#dashboard';
          return;
        }
        const res = await window.API.post('login', { email, password });
        window.API.setToken(res.token);
        window.appState.currentAdmin = res.admin;
        window.UI.toast(res.message || 'Login berhasil');
        await window.Store.refreshAdmin();
        window.location.hash = '#dashboard';
      } catch (err) {
        errBox.textContent = err.message || 'Email atau kata sandi salah.';
        errBox.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Masuk ke Dashboard →';
      }
    };
  }

  return { renderCatalog, renderLogin, updateCartBars, openCartModal };
})();
