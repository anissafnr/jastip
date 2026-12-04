// ============================================================================
// ADMIN PORTAL PAGES (v2.0) — PAGINATION & DESC ON ALL TABLES + PNG & QR INVOICE
// ============================================================================
window.AdminPages = (function () {
  let chartRefs = [];
  const pgState = { dash: 1, events: 1, catalog: 1, excel: 1, members: 1, orders: 1, payments: 1, shipping: 1, admins: 1 };

  function destroyCharts() { chartRefs.forEach(c => { try { c.destroy(); } catch (e) {} }); chartRefs = []; }
  function currentEventId() { return window.appState.selectedEventId || (window.appState.events[0] && window.appState.events[0].ID_Event) || ''; }
  function eventOrders() { const eid = currentEventId(); return window.UI.sortDesc(window.appState.orders.filter(o => !eid || o.ID_Event === eid)); }
  function eventItems() { const eid = currentEventId(); return window.UI.sortDesc(window.appState.items.filter(i => !eid || i.ID_Event === eid)); }
  function memberById(id) { return window.appState.members.find(m => m.ID_Member === id) || { Nama: '-', Instagram: '', No_WhatsApp: '', Alamat: '' }; }
  function eventById(id) { return window.appState.events.find(e => e.ID_Event === id) || { Nama_Event: '-' }; }

  // ==========================================================================
  // 1. DASHBOARD OPERASIONAL (PAGINATION + DESC)
  // ==========================================================================
  function renderDashboard() {
    destroyCharts();
    const main = document.getElementById('adminMain');
    const orders = eventOrders();
    const ev = eventById(currentEventId());
    const omzet = orders.reduce((s, o) => s + Number(o.Total_Harga || 0), 0);
    const fee = orders.reduce((s, o) => s + Number(o.Total_Fee || 0), 0);
    const belum = orders.filter(o => o.Status_Bayar !== 'Lunas');
    const belumTotal = belum.reduce((s, o) => s + Number(o.Total_Bayar || 0), 0);

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">Dashboard Operasional</h1>
          <p>Ringkasan performa omzet, keuntungan fee, dan status pesanan untuk <strong>${window.UI.esc(ev.Nama_Event)}</strong>.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-light btn-sm" id="btnExportDashExcel">Ekspor Laporan (.xlsx)</button>
          <a href="#order-form" class="btn btn-hero btn-sm">+ Buat Pesanan Baru</a>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Total Omzet (Barang)</div>
          <div class="kpi-val tabular">${window.UI.rp(omzet)}</div>
          <div class="kpi-sub">Target: ${window.UI.rp(ev.Target_Omzet || 0)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Keuntungan Fee</div>
          <div class="kpi-val tabular" style="color:var(--primary);">${window.UI.rp(fee)}</div>
          <div class="kpi-sub">Rata-rata ${window.UI.rp(orders.length ? fee / orders.length : 0)} / pesanan</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Jumlah Pesanan</div>
          <div class="kpi-val tabular">${orders.length} Pesanan</div>
          <div class="kpi-sub">${orders.length - belum.length} Lunas &bull; ${belum.length} Belum Lunas</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tagihan Belum Lunas</div>
          <div class="kpi-val tabular" style="color:var(--st-warn-tx);">${window.UI.rp(belumTotal)}</div>
          <div class="kpi-sub">${belum.length} pesanan menunggu konfirmasi</div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="card">
          <h3 class="h-serif" style="font-size:17px;margin-bottom:4px;">Grafik Omzet &amp; Keuntungan Fee per Event</h3>
          <p class="field-hint" style="margin:0 0 12px;">Perbandingan total harga barang dan profit fee antar event.</p>
          <div style="height:250px;"><canvas id="chartEventOmzet"></canvas></div>
        </div>
        <div class="card">
          <h3 class="h-serif" style="font-size:17px;margin-bottom:4px;">Status Pembayaran Event Ini</h3>
          <p class="field-hint" style="margin:0 0 12px;">Proporsi pesanan Lunas vs Belum Lunas.</p>
          <div style="height:250px;"><canvas id="chartPayStatus"></canvas></div>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <h3 class="h-serif" style="font-size:18px;">Tabel Pesanan Terbaru</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input id="dashOrderSearch" name="dashOrderSearch" aria-label="Cari pesanan" class="input" style="min-height:36px;width:210px;" placeholder="Cari member / ID..." />
            <select id="dashPayFilter" name="dashPayFilter" aria-label="Filter Status Pembayaran" class="select" style="min-height:36px;width:auto;">
              <option value="Semua">Bayar: Semua</option><option value="Lunas">Lunas</option><option value="Belum">Belum</option>
            </select>
            <select id="dashShipFilter" name="dashShipFilter" aria-label="Filter Status Pengiriman" class="select" style="min-height:36px;width:auto;">
              <option value="Semua">Kirim: Semua</option><option value="Belum dikirim">Belum dikirim</option><option value="Dikirim">Dikirim</option><option value="Selesai">Selesai</option>
            </select>
          </div>
        </div>
        <div class="table-wrap" id="dashOrdersTable"></div>
        <div id="dashOrdersPg"></div>
      </div>
    `;

    if (window.Chart) {
      const evLabels = window.appState.events.map(e => e.Nama_Event.slice(0, 18));
      const evOmzet = window.appState.events.map(e => window.appState.orders.filter(o => o.ID_Event === e.ID_Event).reduce((s, o) => s + Number(o.Total_Harga || 0), 0));
      const evFee = window.appState.events.map(e => window.appState.orders.filter(o => o.ID_Event === e.ID_Event).reduce((s, o) => s + Number(o.Total_Fee || 0), 0));

      chartRefs.push(new Chart(document.getElementById('chartEventOmzet'), {
        type: 'bar',
        data: { labels: evLabels, datasets: [
          { label: 'Omzet Barang', data: evOmzet, backgroundColor: '#D9A98B', borderRadius: 8 },
          { label: 'Keuntungan Fee', data: evFee, backgroundColor: '#8A5232', borderRadius: 8 }
        ] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
      }));

      chartRefs.push(new Chart(document.getElementById('chartPayStatus'), {
        type: 'doughnut',
        data: { labels: ['Lunas', 'Belum Lunas'], datasets: [{ data: [orders.length - belum.length, belum.length], backgroundColor: ['#2F6B3A', '#D9A98B'], borderWidth: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom' } } }
      }));
    }

    function drawTable() {
      const q = (document.getElementById('dashOrderSearch').value || '').toLowerCase();
      const pf = document.getElementById('dashPayFilter').value;
      const sf = document.getElementById('dashShipFilter').value;
      const filtered = orders.filter(o => {
        const m = memberById(o.ID_Member);
        if (pf !== 'Semua' && o.Status_Bayar !== pf) return false;
        if (sf !== 'Semua' && o.Status_Kirim !== sf) return false;
        if (q && !(o.ID_Order.toLowerCase().includes(q) || m.Nama.toLowerCase().includes(q))) return false;
        return true;
      });
      const paged = window.UI.paginate(filtered, pgState.dash, 8);
      pgState.dash = paged.page;

      document.getElementById('dashOrdersTable').innerHTML = `
        <table class="table">
          <thead><tr><th>ID Pesanan</th><th>Member</th><th>Barang</th><th>Fee</th><th>Total Bayar</th><th>Bayar</th><th>Kirim</th><th>Aksi</th></tr></thead>
          <tbody>
            ${paged.items.length ? paged.items.map(o => {
              const m = memberById(o.ID_Member);
              return `<tr>
                <td><strong>${window.UI.esc(o.ID_Order)}</strong></td>
                <td><strong>${window.UI.esc(m.Nama)}</strong><div class="field-hint">${window.UI.esc(m.Instagram || m.No_WhatsApp)}</div></td>
                <td class="tabular">${window.UI.rp(o.Total_Harga)}</td>
                <td class="tabular" style="color:var(--primary);">${window.UI.rp(o.Total_Fee)}</td>
                <td class="tabular"><strong>${window.UI.rp(o.Total_Bayar)}</strong></td>
                <td>${window.UI.statusBadge(o.Status_Bayar)}</td>
                <td>${window.UI.statusBadge(o.Status_Kirim)}</td>
                <td><a href="#invoices?id=${encodeURIComponent(o.ID_Order)}" class="btn btn-light btn-xs">Nota</a></td>
              </tr>`;
            }).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:24px;">Belum ada pesanan sesuai filter.</td></tr>'}
          </tbody>
        </table>
      `;
      const pgBox = document.getElementById('dashOrdersPg');
      pgBox.innerHTML = window.UI.paginationHtml(paged, 'pesanan', 'dash');
      window.UI.bindPagination(pgBox, p => { pgState.dash = p; drawTable(); });
    }
    drawTable();
    document.getElementById('dashOrderSearch').oninput = window.UI.debounce(() => { pgState.dash = 1; drawTable(); }, 150);
    document.getElementById('dashPayFilter').onchange = () => { pgState.dash = 1; drawTable(); };
    document.getElementById('dashShipFilter').onchange = () => { pgState.dash = 1; drawTable(); };

    document.getElementById('btnExportDashExcel').onclick = () => {
      if (!window.XLSX) return window.UI.toast('Library Excel sedang dimuat...', 'warn');
      const rows = orders.map(o => ({
        ID_Order: o.ID_Order, Event: ev.Nama_Event, Member: memberById(o.ID_Member).Nama,
        Total_Harga: o.Total_Harga, Total_Fee: o.Total_Fee, Total_Bayar: o.Total_Bayar,
        Status_Bayar: o.Status_Bayar, Metode_Kirim: o.Metode_Kirim, Ekspedisi: o.Ekspedisi, No_Resi: o.No_Resi, Status_Kirim: o.Status_Kirim
      }));
      const ws = XLSX.utils.json_to_sheet(rows.map(window.UI.sanitizeSheetRow));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Laporan');
      XLSX.writeFile(wb, `Laporan_${ev.ID_Event || 'Jastip'}.xlsx`);
      window.UI.toast('Laporan Excel diunduh');
    };
  }

  // ==========================================================================
  // 2. KELOLA EVENT / TRIP (DESAIN W-05 + VALIDASI RELASI & HAPUS CASCADE)
  // ==========================================================================
  let evFilter = { status: 'Semua', q: '' };

  function makeEventMonogram(ev) {
    const clean = String(ev.Nama_Event || ev.ID_Event || 'EV').replace(/[^A-Za-z0-9\s]/g, ' ').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 3) return (parts[0][0] + parts[1][0] + parts[2][0]).toUpperCase();
    if (parts.length === 2) return (parts[0].slice(0, 2) + parts[1][0]).toUpperCase();
    return clean.slice(0, 3).toUpperCase();
  }

  function renderEvents() {
    const main = document.getElementById('adminMain');
    const allEvents = window.UI.sortDesc(window.appState.events);

    const activeEvents = allEvents.filter(e => e.Status === 'Aktif');
    const draftEvents  = allEvents.filter(e => e.Status === 'Draft');
    const doneEvents   = allEvents.filter(e => e.Status === 'Selesai');
    const mainLiveEv   = activeEvents[0] || null;

    const totalOmzetAll = allEvents.reduce((sum, ev) => {
      const evOmz = window.appState.orders
        .filter(o => o.ID_Event === ev.ID_Event)
        .reduce((s, o) => s + Number(o.Total_Harga || 0), 0);
      return sum + evOmz;
    }, 0);
    const avgOmzet = allEvents.length ? totalOmzetAll / allEvents.length : 0;

    main.innerHTML = `
      <div class="breadcrumb">
        <a href="#dashboard">Portal Admin</a> <span>&rsaquo;</span>
        <span>Event / Trip</span>
      </div>

      <div class="page-head">
        <div>
          <h1 class="h-serif">Manajemen Event / Trip Belanja</h1>
          <p>Kelola jadwal trip jastip, kuota bagasi koper, status pameran, serta data katalog &amp; omzet per event.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-light btn-sm" id="btnExportEvents">Ekspor Jadwal (.xlsx)</button>
          <button type="button" class="btn btn-hero btn-sm" id="btnAddEvent">+ Tambah Event Baru</button>
        </div>
      </div>

      <!-- 3 KPI CARDS (W-05) -->
      <div class="kpi-grid-3">
        <div class="kpi-card-w05">
          <div class="kpi-w05-top">
            <div>
              <div class="kpi-label">LIVE EXHIBITION</div>
              <div class="kpi-val tabular">${activeEvents.length} Event Aktif</div>
            </div>
            <div class="kpi-w05-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
          </div>
          <div class="kpi-live-pill">
            <span style="display:inline-flex;align-items:center;gap:6px;font-weight:600;color:var(--text-primary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
              <span class="live-dot" style="${mainLiveEv ? '' : 'background:var(--text-muted);'}"></span>
              ${window.UI.esc(mainLiveEv ? mainLiveEv.Nama_Event : 'Belum ada event aktif')}
            </span>
            <span class="text-muted" style="white-space:nowrap;">${window.UI.esc(mainLiveEv ? (mainLiveEv.Tanggal || '') : '')}</span>
          </div>
        </div>

        <div class="kpi-card-w05">
          <div class="kpi-w05-top">
            <div>
              <div class="kpi-label">KALENDER KURASI</div>
              <div class="kpi-val tabular">${allEvents.length} Trip Terjadwal</div>
            </div>
            <div class="kpi-w05-icon">${window.UI.ICONS.events}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:var(--text-secondary);">
            <span>${activeEvents.length} Aktif &bull; ${draftEvents.length} Draft &bull; ${doneEvents.length} Selesai</span>
          </div>
        </div>

        <div class="kpi-card-w05">
          <div class="kpi-w05-top">
            <div>
              <div class="kpi-label">AKUMULASI OMZET</div>
              <div class="kpi-val tabular" style="color:var(--primary-dark);">${window.UI.rp(totalOmzetAll)}</div>
            </div>
            <div class="kpi-w05-icon">${window.UI.ICONS.payments}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:var(--text-secondary);">
            <span>Rata-rata Penjualan:</span>
            <strong class="tabular" style="color:var(--text-primary);">${window.UI.rp(avgOmzet)} / event</strong>
          </div>
        </div>
      </div>

      <!-- FILTER PILLS & SEARCH BAR (W-05) -->
      <div class="ev-toolbar-card">
        <div class="ev-filter-pills" id="evStatusPills">
          <button type="button" class="ev-pill-btn ${evFilter.status === 'Semua' ? 'active' : ''}" data-st="Semua">Semua (${allEvents.length})</button>
          <button type="button" class="ev-pill-btn ${evFilter.status === 'Aktif' ? 'active' : ''}" data-st="Aktif">Berjalan / Aktif (${activeEvents.length})</button>
          <button type="button" class="ev-pill-btn ${evFilter.status === 'Draft' ? 'active' : ''}" data-st="Draft">Draft / Akan Datang (${draftEvents.length})</button>
          <button type="button" class="ev-pill-btn ${evFilter.status === 'Selesai' ? 'active' : ''}" data-st="Selesai">Selesai (${doneEvents.length})</button>
        </div>
        <div style="flex:0 1 280px;width:100%;">
          <input id="evSearchInput" name="evSearchInput" aria-label="Cari event" class="input" style="min-height:38px;" placeholder="Cari nama event, kode, atau lokasi..." value="${window.UI.esc(evFilter.q)}" />
        </div>
      </div>

      <div class="card">
        <div class="table-wrap" id="evTableWrap"></div>
        <div id="eventsPg"></div>
      </div>
    `;

    function drawEventsTable() {
      const q = (evFilter.q || '').trim().toLowerCase();
      const filtered = allEvents.filter(ev => {
        if (evFilter.status !== 'Semua' && ev.Status !== evFilter.status) return false;
        if (q && !(String(ev.Nama_Event).toLowerCase().includes(q) || String(ev.ID_Event).toLowerCase().includes(q) || String(ev.Lokasi).toLowerCase().includes(q))) return false;
        return true;
      });
      const paged = window.UI.paginate(filtered, pgState.events, 8);
      pgState.events = paged.page;

      document.getElementById('evTableWrap').innerHTML = `
        <table class="table">
          <thead>
            <tr>
              <th>Nama Event &amp; Kode</th>
              <th>Lokasi &amp; Venue</th>
              <th>Jadwal &amp; Tutup PO</th>
              <th>Status Trip</th>
              <th>Katalog &amp; Bagasi</th>
              <th>Pesanan &amp; Omzet</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${paged.items.length ? paged.items.map(ev => {
              const evItems = window.appState.items.filter(i => i.ID_Event === ev.ID_Event);
              const evOrds  = window.appState.orders.filter(o => o.ID_Event === ev.ID_Event);
              const evOrdIdSet = new Set(evOrds.map(o => o.ID_Order));
              const usedGrams = window.appState.orderItems
                .filter(oi => evOrdIdSet.has(oi.ID_Order))
                .reduce((s, oi) => s + (Number(oi.Berat_Snapshot) || 0) * (Number(oi.Qty) || 1), 0);
              const usedKg = usedGrams / 1000;
              const kuotaKg = Math.max(1, Number(ev.Kuota_Bagasi) || 50);
              const bagPct = Math.min(100, (usedKg / kuotaKg) * 100);
              const omz = evOrds.reduce((s, o) => s + Number(o.Total_Harga || 0), 0);
              const mono = makeEventMonogram(ev);
              const monoCls = ev.Status === 'Aktif' ? 'ev-monogram-live' : (ev.Status === 'Selesai' ? 'ev-monogram-done' : '');
              const statusHtml = ev.Status === 'Aktif'
                ? '<span class="badge badge-act">&bull; AKTIF (LIVE)</span>'
                : (ev.Status === 'Selesai' ? '<span class="badge badge-ok">SELESAI</span>' : '<span class="badge badge-ship">DRAFT</span>');

              return `<tr>
                <td>
                  <div style="display:flex;align-items:center;gap:11px;">
                    <div class="ev-monogram ${monoCls}">${window.UI.esc(mono)}</div>
                    <div>
                      <strong>${window.UI.esc(ev.Nama_Event)}</strong>
                      <div class="field-hint">#${window.UI.esc(ev.ID_Event)}</div>
                    </div>
                  </div>
                </td>
                <td>${window.UI.esc(ev.Lokasi || '-')}</td>
                <td>
                  <div style="font-weight:500;">${window.UI.esc(ev.Tanggal || '-')}</div>
                  ${ev.Tutup_PO ? `<div class="field-hint" style="color:${ev.Status === 'Aktif' ? '#9B2C2C' : 'var(--text-muted)'};">Tutup PO: ${window.UI.esc(ev.Tutup_PO)}</div>` : ''}
                </td>
                <td>${statusHtml}</td>
                <td>
                  <strong style="font-size:13px;">${evItems.length} Barang</strong>
                  <div class="ev-bag-bar"><div class="ev-bag-fill" style="width:${bagPct.toFixed(1)}%;"></div></div>
                  <div class="field-hint" style="margin:0;">Bagasi: ${usedKg.toFixed(1)} / ${kuotaKg} kg</div>
                </td>
                <td>
                  <div class="tabular" style="font-family:var(--font-serif);font-weight:700;font-size:15px;">${window.UI.rp(omz)}</div>
                  <div class="field-hint">${evOrds.length} Pesanan</div>
                </td>
                <td style="white-space:nowrap;">
                  <button type="button" class="btn btn-light btn-xs btn-edit-ev" data-id="${window.UI.esc(ev.ID_Event)}">Ubah</button>
                  <button type="button" class="btn btn-danger btn-xs btn-del-ev" data-id="${window.UI.esc(ev.ID_Event)}">Hapus</button>
                </td>
              </tr>`;
            }).join('') : '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-muted);">Belum ada event yang cocok dengan filter.</td></tr>'}
          </tbody>
        </table>
      `;

      const pgBox = document.getElementById('eventsPg');
      pgBox.innerHTML = window.UI.paginationHtml(paged, 'trip belanja', 'events');
      window.UI.bindPagination(pgBox, p => { pgState.events = p; drawEventsTable(); });

      main.querySelectorAll('.btn-edit-ev').forEach(b => {
        b.onclick = () => openEventModal(window.appState.events.find(e => e.ID_Event === b.dataset.id));
      });
      main.querySelectorAll('.btn-del-ev').forEach(b => {
        b.onclick = () => openDeleteEventModal(window.appState.events.find(e => e.ID_Event === b.dataset.id));
      });
    }

    drawEventsTable();

    main.querySelectorAll('#evStatusPills .ev-pill-btn').forEach(btn => {
      btn.onclick = () => {
        evFilter.status = btn.dataset.st;
        pgState.events = 1;
        main.querySelectorAll('#evStatusPills .ev-pill-btn').forEach(x => x.classList.toggle('active', x.dataset.st === evFilter.status));
        drawEventsTable();
      };
    });
    document.getElementById('evSearchInput').oninput = window.UI.debounce((e) => {
      evFilter.q = e.target.value;
      pgState.events = 1;
      drawEventsTable();
    }, 150);

    document.getElementById('btnAddEvent').onclick = () => openEventModal(null);
    document.getElementById('btnExportEvents').onclick = () => {
      if (!window.XLSX) return window.UI.toast('Library Excel sedang dimuat...', 'warn');
      const rows = allEvents.map(ev => {
        const cntItems = window.appState.items.filter(i => i.ID_Event === ev.ID_Event).length;
        const ords = window.appState.orders.filter(o => o.ID_Event === ev.ID_Event);
        return {
          ID_Event: ev.ID_Event, Nama_Event: ev.Nama_Event, Lokasi: ev.Lokasi,
          Tanggal: ev.Tanggal, Tutup_PO: ev.Tutup_PO, Status: ev.Status,
          Kuota_Bagasi_kg: ev.Kuota_Bagasi, Jumlah_Barang: cntItems,
          Jumlah_Pesanan: ords.length,
          Total_Omzet: ords.reduce((s, o) => s + Number(o.Total_Harga || 0), 0)
        };
      });
      const ws = XLSX.utils.json_to_sheet(rows.map(window.UI.sanitizeSheetRow));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Jadwal_Event');
      XLSX.writeFile(wb, 'Jadwal_Event_Jastip_anissafnr.xlsx');
      window.UI.toast('Jadwal Event (.xlsx) diunduh');
    };
  }

  function openDeleteEventModal(ev) {
    if (!ev) return;
    const relItems = window.appState.items.filter(i => i.ID_Event === ev.ID_Event);
    const relOrders = window.appState.orders.filter(o => o.ID_Event === ev.ID_Event);
    const relOrderIdSet = new Set(relOrders.map(o => o.ID_Order));
    const relOrderItems = window.appState.orderItems.filter(oi => relOrderIdSet.has(oi.ID_Order));
    const relDriveFiles = relItems.filter(i => i.URL_Gambar).length
      + relOrders.filter(o => o.QR_Code_URL).length
      + relOrders.filter(o => o.Link_Bukti).length;

    const hasRelations = relItems.length > 0 || relOrders.length > 0 || relOrderItems.length > 0;

    const bodyHtml = hasRelations ? `
      <div class="danger-warning-box">
        <strong>Peringatan: Event ini masih memiliki data terkait!</strong>
        <p style="margin:6px 0 0;">Menghapus event <strong>${window.UI.esc(ev.Nama_Event)}</strong> (${window.UI.esc(ev.ID_Event)}) akan <strong>menghapus permanen seluruh data yang mengacu ke event ini</strong>:</p>
        <ul>
          ${relItems.length ? `<li><strong>${relItems.length} Barang Katalog</strong> di menu Katalog Barang</li>` : ''}
          ${relOrders.length ? `<li><strong>${relOrders.length} Pesanan Jastip</strong> (beserta rekap pembayaran, pengiriman &amp; nota)</li>` : ''}
          ${relOrderItems.length ? `<li><strong>${relOrderItems.length} Rincian Item Pesanan</strong> (OrderItems)</li>` : ''}
          ${relDriveFiles ? `<li><strong>${relDriveFiles} Berkas Foto/QR/Bukti</strong> di Google Drive akan ikut dipindahkan ke Trash</li>` : ''}
        </ul>
      </div>
      <p class="field-hint" style="margin-top:12px;">Tindakan ini tidak dapat dibatalkan setelah disetujui. Pastikan Anda sudah mengekspor laporan Excel jika data masih diperlukan.</p>
    ` : `
      <p style="margin:0;">Anda yakin ingin menghapus event <strong>${window.UI.esc(ev.Nama_Event)}</strong> (${window.UI.esc(ev.ID_Event)})?</p>
      <p class="field-hint" style="margin-top:8px;">Hasil pemeriksaan relasi: Tidak ada katalog barang maupun pesanan yang mengacu ke event ini.</p>
    `;

    window.UI.openModal(
      hasRelations ? 'Konfirmasi Hapus Event & Data Terkait' : 'Hapus Event / Trip',
      bodyHtml,
      `<button type="button" class="btn btn-light btn-sm" data-close-modal="1">Batal</button>
       <button type="button" class="btn btn-danger-solid btn-sm" id="btnConfirmCascadeDelEv">
         ${hasRelations ? 'Ya, Hapus Event & Semua Data Terkait' : 'Ya, Hapus Event'}
       </button>`
    );

    document.getElementById('btnConfirmCascadeDelEv').onclick = async () => {
      const id = ev.ID_Event;
      // Simpan snapshot untuk Rollback otomatis jika server gagal/menolak (F-05)
      const snapshot = window.UI.clone({
        events: window.appState.events,
        items: window.appState.items,
        orders: window.appState.orders,
        orderItems: window.appState.orderItems,
        selectedEventId: window.appState.selectedEventId
      });

      // 1. Optimistic Cascade Delete di appState (0ms!)
      window.appState.events = window.appState.events.filter(e => e.ID_Event !== id);
      window.appState.items = window.appState.items.filter(i => i.ID_Event !== id);
      window.appState.orders = window.appState.orders.filter(o => o.ID_Event !== id);
      window.appState.orderItems = window.appState.orderItems.filter(oi => !relOrderIdSet.has(oi.ID_Order));

      if (window.appState.selectedEventId === id) {
        const nextAct = window.appState.events.find(e => e.Status === 'Aktif') || window.appState.events[0];
        window.appState.selectedEventId = nextAct ? nextAct.ID_Event : '';
      }

      window.Store.persistLocal();
      window.UI.closeModal();
      window.App.syncTopEventDropdown();
      renderEvents();

      // 2. Sinkronisasi Cascade Delete ke Backend GAS + Rollback otomatis bila gagal
      try {
        await window.API.post('deleteEvent', { ID_Event: id, cascade: true });
        window.UI.toast(hasRelations
          ? `Event & ${relItems.length} barang, ${relOrders.length} pesanan berhasil dihapus`
          : 'Event berhasil dihapus'
        );
      } catch (err) {
        Object.assign(window.appState, snapshot);
        window.Store.persistLocal();
        window.App.syncTopEventDropdown();
        renderEvents();
        window.UI.toast('Penghapusan dibatalkan (gagal sinkronisasi server): ' + err.message, 'err');
      }
    };
  }

  function openEventModal(ev) {
    const isEdit = !!ev;
    const d = ev || { Nama_Event: '', Lokasi: '', Tanggal: '', Status: 'Draft', Tutup_PO: '', Kuota_Bagasi: 50, Target_Omzet: 50000000 };
    window.UI.openModal(
      isEdit ? 'Ubah Event / Trip' : 'Tambah Event Baru',
      `<form id="eventForm" class="form-grid">
        <div class="form-full"><label class="field-label" for="evModalNama">Nama Event *</label><input id="evModalNama" name="Nama_Event" class="input" required value="${window.UI.esc(d.Nama_Event)}" placeholder="Contoh: Jakarta X Beauty 2026" /></div>
        <div><label class="field-label" for="evModalLokasi">Lokasi</label><input id="evModalLokasi" name="Lokasi" class="input" value="${window.UI.esc(d.Lokasi)}" /></div>
        <div><label class="field-label" for="evModalTanggal">Tanggal Event</label><input id="evModalTanggal" name="Tanggal" class="input" value="${window.UI.esc(d.Tanggal)}" placeholder="3 – 6 Desember 2026" /></div>
        <div><label class="field-label" for="evModalTutupPO">Batas Tutup PO</label><input id="evModalTutupPO" name="Tutup_PO" class="input" value="${window.UI.esc(d.Tutup_PO)}" placeholder="2 Des 2026 22:00 WIB" /></div>
        <div><label class="field-label" for="evModalStatus">Status</label>
          <select id="evModalStatus" name="Status" class="select">
            <option value="Draft" ${d.Status === 'Draft' ? 'selected' : ''}>Draft</option>
            <option value="Aktif" ${d.Status === 'Aktif' ? 'selected' : ''}>Aktif (Tampil di Publik)</option>
            <option value="Selesai" ${d.Status === 'Selesai' ? 'selected' : ''}>Selesai / Arsip</option>
          </select>
        </div>
        <div><label class="field-label" for="evModalTargetOmzet">Target Omzet (Rp)</label><input id="evModalTargetOmzet" name="Target_Omzet" type="number" class="input" value="${Number(d.Target_Omzet) || 0}" /></div>
        <div><label class="field-label" for="evModalKuotaBagasi">Kuota Bagasi (kg)</label><input id="evModalKuotaBagasi" name="Kuota_Bagasi" type="number" class="input" value="${Number(d.Kuota_Bagasi) || 50}" /></div>
      </form>`,
      `<button type="button" class="btn btn-ghost btn-sm" data-close-modal="1">Batal</button>
       <button type="button" class="btn btn-hero btn-sm" id="btnSaveEvent">Simpan Event</button>`
    );

    document.getElementById('btnSaveEvent').onclick = async () => {
      const fd = Object.fromEntries(new FormData(document.getElementById('eventForm')));
      if (!fd.Nama_Event.trim()) return window.UI.toast('Nama Event wajib diisi', 'err');
      const payload = Object.assign({}, d, fd, {
        ID_Event: d.ID_Event || ('EVT-' + Date.now().toString().slice(-5)),
        Created_At: d.Created_At || new Date().toISOString()
      });

      const snapEvents = window.UI.clone(window.appState.events);
      if (payload.Status === 'Aktif') window.appState.events.forEach(x => { if (x.ID_Event !== payload.ID_Event && x.Status === 'Aktif') x.Status = 'Selesai'; });
      const idx = window.appState.events.findIndex(x => x.ID_Event === payload.ID_Event);
      if (idx >= 0) window.appState.events[idx] = payload;
      else window.appState.events.unshift(payload);
      window.Store.persistLocal();
      window.UI.closeModal();
      window.App.syncTopEventDropdown();
      pgState.events = 1;
      renderEvents();
      window.UI.toast('Event disimpan');
      window.API.post('saveEvent', payload).catch(err => {
        window.appState.events = snapEvents;
        window.Store.persistLocal();
        window.App.syncTopEventDropdown();
        renderEvents();
        window.UI.toast('Perubahan event dibatalkan (gagal sync server): ' + err.message, 'err');
      });
    };
  }

  // ==========================================================================
  // 3. KELOLA KATALOG BARANG (PAGINATION + DESC + OPTIMISTIC TOGGLE)
  // ==========================================================================
  let selectedItemIds = new Set();

  function renderCatalogAdmin() {
    const main = document.getElementById('adminMain');
    const items = eventItems();
    const availCount = items.filter(i => i.Status === 'Available').length;

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">Katalog Barang Titipan</h1>
          <p>${items.length} barang terdaftar &bull; ${availCount} Available di event <strong>${window.UI.esc(eventById(currentEventId()).Nama_Event)}</strong>.</p>
        </div>
        <div class="page-actions">
          <a href="#impor-excel" class="btn btn-light btn-sm">Impor Excel</a>
          <a href="#item-form" class="btn btn-hero btn-sm">+ Tambah Barang</a>
        </div>
      </div>

      <div id="itemBulkBar" class="bulk-bar ${selectedItemIds.size ? '' : 'hidden'}">
        <span><strong id="bulkCountTxt">${selectedItemIds.size}</strong> barang dipilih</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-light" id="btnBulkAvail">Set Available</button>
          <button type="button" class="btn btn-sm btn-light" id="btnBulkOff">Set Tidak Available</button>
          <button type="button" class="btn btn-sm btn-danger" id="btnBulkDel">Hapus</button>
          <button type="button" class="btn btn-sm btn-ghost" style="color:var(--champagne);" id="btnBulkClear">Batal Pilih</button>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <input id="catAdminSearch" name="catAdminSearch" aria-label="Cari barang katalog" class="input" style="max-width:300px;min-height:38px;" placeholder="Cari nama, kode, kategori..." />
          <select id="catAdminStatus" name="catAdminStatus" aria-label="Filter status katalog" class="select" style="width:auto;min-height:38px;">
            <option value="Semua">Status: Semua</option><option value="Available">Available</option><option value="Tidak Available">Tidak Available</option>
          </select>
        </div>
        <div class="table-wrap" id="catAdminTable"></div>
        <div id="catAdminPg"></div>
      </div>
    `;

    function drawTable() {
      const q = (document.getElementById('catAdminSearch').value || '').toLowerCase();
      const sf = document.getElementById('catAdminStatus').value;
      const list = eventItems().filter(i => {
        if (sf !== 'Semua' && i.Status !== sf) return false;
        if (q && !(i.Nama.toLowerCase().includes(q) || String(i.Kode).toLowerCase().includes(q) || String(i.Kategori).toLowerCase().includes(q))) return false;
        return true;
      });
      const paged = window.UI.paginate(list, pgState.catalog, 10);
      pgState.catalog = paged.page;

      document.getElementById('catAdminTable').innerHTML = `
        <table class="table cat-admin-table">
          <thead><tr>
            <th style="width:36px;"><input type="checkbox" id="chkAllItems" name="chkAllItems" ${paged.items.length > 0 && paged.items.every(i => selectedItemIds.has(i.ID_Item)) ? 'checked' : ''} aria-label="Pilih semua barang di halaman ini" /></th>
            <th class="col-prod">Produk</th>
            <th class="col-price">Harga Barang</th>
            <th class="col-fee">Est. Fee</th>
            <th class="col-weight">Berat &amp; Add-on</th>
            <th class="col-avail">Available</th>
            <th class="col-act">Aksi</th>
          </tr></thead>
          <tbody>
            ${paged.items.length ? paged.items.map(i => {
              const fee = window.Store.computeUnitFee(i.Harga_Satuan, i.Berat_gram, i.Tipe_AddOn);
              const thumbUrl = i.URL_Gambar ? window.UI.imgUrl(i.URL_Gambar) : '';
              return `<tr>
                <td><input type="checkbox" id="chkItem_${window.UI.esc(i.ID_Item)}" name="chkItem_${window.UI.esc(i.ID_Item)}" class="chk-item" data-id="${window.UI.esc(i.ID_Item)}" aria-label="Pilih ${window.UI.esc(i.Nama)}" ${selectedItemIds.has(i.ID_Item) ? 'checked' : ''} /></td>
                <td class="col-prod">
                  <div style="display:flex;align-items:center;gap:10px;">
                    ${thumbUrl
                      ? `<img src="${window.UI.esc(thumbUrl)}" referrerpolicy="no-referrer" class="thumb-sm js-img-fallback" data-fallback-display="grid" alt="${window.UI.esc(i.Nama)}" /><div class="thumb-sm" style="display:none;place-items:center;font-size:10px;color:var(--primary);">IMG</div>`
                      : `<div class="thumb-sm" style="display:grid;place-items:center;font-size:10px;color:var(--primary);">IMG</div>`}
                    <div style="min-width:0;">
                      <div class="col-prod-name">${window.UI.esc(i.Nama)}</div>
                      <div class="col-prod-cat"><span class="badge badge-act cat-badge-inline">${window.UI.esc(i.Kategori || 'Umum')}</span></div>
                      <div class="field-hint">${window.UI.esc(i.Kode)}</div>
                    </div>
                  </div>
                </td>
                <td class="tabular col-price"><strong>${window.UI.rp(i.Harga_Satuan)}</strong></td>
                <td class="tabular col-fee" style="color:var(--primary);">+${window.UI.rp(fee.totalUnitFee)}</td>
                <td class="col-weight">${Number(i.Berat_gram) || 0} gr ${i.Tipe_AddOn ? `<div class="field-hint">${window.UI.esc(i.Tipe_AddOn)}</div>` : ''}</td>
                <td class="col-avail">
                  <label class="switch" aria-label="Toggle ketersediaan ${window.UI.esc(i.Nama)}">
                    <input type="checkbox" id="toggleAvail_${window.UI.esc(i.ID_Item)}" name="toggleAvail_${window.UI.esc(i.ID_Item)}" class="toggle-avail" data-id="${window.UI.esc(i.ID_Item)}" ${i.Status === 'Available' ? 'checked' : ''} />
                    <span class="slider"></span>
                  </label>
                </td>
                <td class="col-act"><a href="#item-form?id=${encodeURIComponent(i.ID_Item)}" class="btn btn-light btn-xs">Ubah</a></td>
              </tr>`;
            }).join('') : '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-muted);">Belum ada barang di event ini.</td></tr>'}
          </tbody>
        </table>
      `;
      const pgBox = document.getElementById('catAdminPg');
      pgBox.innerHTML = window.UI.paginationHtml(paged, 'barang', 'catAdmin');
      window.UI.bindPagination(pgBox, p => { pgState.catalog = p; drawTable(); });

      document.querySelectorAll('.toggle-avail').forEach(sw => {
        sw.onchange = () => {
          const item = window.appState.items.find(x => x.ID_Item === sw.dataset.id);
          if (!item) return;
          const prev = item.Status;
          item.Status = sw.checked ? 'Available' : 'Tidak Available';
          window.Store.persistLocal();
          window.UI.toast(`${item.Kode} → ${item.Status}`);
          window.API.post('updateItemsStatusBatch', { ids: [item.ID_Item], Status: item.Status }).catch(err => {
            item.Status = prev; sw.checked = prev === 'Available';
            window.Store.persistLocal();
            window.UI.toast('Status dikembalikan (gagal sync server): ' + err.message, 'err');
          });
        };
      });


      function syncHeaderCheckbox() {
        const chkAllEl = document.getElementById('chkAllItems');
        if (!chkAllEl) return;
        const pageCount = paged.items.length;
        const checkedOnPage = paged.items.filter(i => selectedItemIds.has(i.ID_Item)).length;
        chkAllEl.checked = pageCount > 0 && checkedOnPage === pageCount;
        chkAllEl.indeterminate = checkedOnPage > 0 && checkedOnPage < pageCount;
      }
      syncHeaderCheckbox();

      document.querySelectorAll('.chk-item').forEach(cb => {
        cb.onchange = () => {
          cb.checked ? selectedItemIds.add(cb.dataset.id) : selectedItemIds.delete(cb.dataset.id);
          syncHeaderCheckbox();
          updateBulkBar();
        };
      });
      const chkAll = document.getElementById('chkAllItems');
      if (chkAll) {
        chkAll.onchange = () => {
          const selectAll = chkAll.checked;
          paged.items.forEach(i => selectAll ? selectedItemIds.add(i.ID_Item) : selectedItemIds.delete(i.ID_Item));
          document.querySelectorAll('.chk-item').forEach(cb => { cb.checked = selectAll; });
          chkAll.indeterminate = false;
          updateBulkBar();
        };
      }
    }

    function updateBulkBar() {
      const bar = document.getElementById('itemBulkBar');
      document.getElementById('bulkCountTxt').textContent = selectedItemIds.size;
      bar.classList.toggle('hidden', selectedItemIds.size === 0);
    }

    drawTable();
    document.getElementById('catAdminSearch').oninput = window.UI.debounce(() => { pgState.catalog = 1; drawTable(); }, 150);
    document.getElementById('catAdminStatus').onchange = () => { pgState.catalog = 1; drawTable(); };

    document.getElementById('btnBulkClear').onclick = () => { selectedItemIds.clear(); drawTable(); updateBulkBar(); };
    document.getElementById('btnBulkAvail').onclick = () => batchUpdateItems('Available');
    document.getElementById('btnBulkOff').onclick = () => batchUpdateItems('Tidak Available');
    document.getElementById('btnBulkDel').onclick = async () => {
      if (!confirm(`Hapus ${selectedItemIds.size} barang terpilih?`)) return;
      const snapItems = window.UI.clone(window.appState.items);
      const ids = [...selectedItemIds];
      window.appState.items = window.appState.items.filter(i => !selectedItemIds.has(i.ID_Item));
      selectedItemIds.clear();
      window.Store.persistLocal();
      renderCatalogAdmin();
      window.UI.toast(`${ids.length} barang dihapus`);
      window.API.post('deleteItemsBatch', { ids }).catch(err => {
        window.appState.items = snapItems;
        window.Store.persistLocal();
        renderCatalogAdmin();
        window.UI.toast('Hapus massal dibatalkan (gagal sync server): ' + err.message, 'err');
      });
    };

    function batchUpdateItems(status) {
      const snapItems = window.UI.clone(window.appState.items);
      const ids = [...selectedItemIds];
      window.appState.items.forEach(i => { if (selectedItemIds.has(i.ID_Item)) i.Status = status; });
      selectedItemIds.clear();
      window.Store.persistLocal();
      renderCatalogAdmin();
      window.UI.toast(`${ids.length} barang diubah ke ${status}`);
      window.API.post('updateItemsStatusBatch', { ids, Status: status }).catch(err => {
        window.appState.items = snapItems;
        window.Store.persistLocal();
        renderCatalogAdmin();
        window.UI.toast('Update status dibatalkan (gagal sync server): ' + err.message, 'err');
      });
    }
  }

  function renderItemForm(editId) {
    const main = document.getElementById('adminMain');
    const existing = editId ? window.appState.items.find(x => x.ID_Item === editId) : null;
    const isEdit = !!existing;
    const origSavedUrl = existing ? (existing.URL_Gambar || '') : '';
    let lastTempUploadedUrl = '';

    const draft = existing ? Object.assign({}, existing) : {
      ID_Item: '',
      ID_Event: currentEventId(),
      Kode: 'JXB-' + String(window.appState.items.length + 1).padStart(3, '0'),
      Nama: '',
      Kategori: 'Skincare',
      Harga_Satuan: 120000,
      Berat_gram: 120,
      Tipe_AddOn: '',
      Status: 'Available',
      URL_Gambar: '',
      Keterangan: ''
    };

    const rules = (window.appState.feeRules || []).filter(r => r.Aktif !== 'Tidak');
    const flashRule = rules.find(r => r.Jenis === 'AddOn' && String(r.Label).toLowerCase().includes('flash')) || { Nilai: 5000 };
    const bundleRule = rules.find(r => r.Jenis === 'AddOn' && (String(r.Label).toLowerCase().includes('bundling') || String(r.Label).toLowerCase().includes('big1'))) || { Nilai: 3000 };
    const weightRule = rules.find(r => r.Jenis === 'AddOn' && (String(r.Label).toLowerCase().includes('400') || String(r.Label).toLowerCase().includes('berat'))) || { Nilai: 3000 };
    const popularCats = ['Skincare', 'Makeup', 'Fragrance', 'Exclusive', 'Bodycare'];

    main.innerHTML = `
      <div class="breadcrumb">
        <a href="#dashboard">Portal Admin</a> <span>&rsaquo;</span>
        <a href="#katalog-admin">Katalog Barang</a> <span>&rsaquo;</span>
        <span>${isEdit ? 'Edit Barang' : 'Tambah Barang Baru'}</span>
      </div>

      <div class="page-head">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="badge badge-act">${isEdit ? 'Edit Produk Katalog' : 'Produk Baru Event'}</span>
            <span class="field-hint" id="ifSkuBadge" style="margin:0;">SKU: ${window.UI.esc(draft.Kode)}</span>
          </div>
          <h1 class="h-serif">Form ${isEdit ? 'Edit' : 'Tambah'} Produk Titipan</h1>
          <p>Lengkapi spesifikasi produk, foto, estimasi berat, dan kalkulasi fee jastip otomatis sebelum dipublikasikan ke katalog.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-light btn-sm" id="btnCancelItemForm">Batal / Kembali</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btnSaveItemDraft">Simpan sebagai Draf</button>
          <button type="button" class="btn btn-hero btn-sm" id="btnPublishItem">Publikasikan ke Katalog</button>
        </div>
      </div>

      <div class="item-form-layout">
        <!-- LEFT COLUMN: FORM SECTIONS (W-07) -->
        <div style="display:flex;flex-direction:column;gap:18px;">

          <!-- SECTION 1: INFORMASI DASAR -->
          <div class="card">
            <div class="section-head-row">
              <div class="section-title-wrap">
                <div class="section-icon">${window.UI.ICONS.catalog}</div>
                <div>
                  <h3 class="h-serif" style="font-size:17px;">Informasi Dasar Produk &amp; Event</h3>
                  <div class="field-hint" style="margin:0;">Korelasi event trip dan klasifikasi metadata produk</div>
                </div>
              </div>
              <span class="badge badge-ok" id="ifEventStateBadge">Event Terpilih</span>
            </div>

            <div class="form-grid">
              <div class="form-full">
                <label class="field-label" for="ifEvent">Event / Trip Terkait *</label>
                <select id="ifEvent" name="ifEvent" class="select">
                  ${window.UI.sortDesc(window.appState.events).map(e => `<option value="${window.UI.esc(e.ID_Event)}" ${draft.ID_Event === e.ID_Event ? 'selected' : ''}>${window.UI.esc(e.Nama_Event)} (${window.UI.esc(e.Status)})</option>`).join('')}
                </select>
              </div>
              <div class="form-full">
                <label class="field-label" for="ifNama">Nama Lengkap Produk *</label>
                <input id="ifNama" name="ifNama" class="input" value="${window.UI.esc(draft.Nama)}" placeholder="Contoh: Somethinc Calm Down Skinpair Barrier Serum 50ml" />
              </div>
              <div>
                <label class="field-label" for="ifKode">Kode Barang / SKU *</label>
                <input id="ifKode" name="ifKode" class="input" value="${window.UI.esc(draft.Kode)}" placeholder="JXB-001" />
              </div>
              <div>
                <label class="field-label" for="ifKategori">Kategori / Brand</label>
                <input id="ifKategori" name="ifKategori" class="input" value="${window.UI.esc(draft.Kategori)}" placeholder="Skincare / Makeup / Parfum" />
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
                  ${popularCats.map(c => `<button type="button" class="chip-var if-cat-pick" data-cat="${c}">${c}</button>`).join('')}
                </div>
              </div>
              <div class="form-full">
                <label class="field-label" for="ifKet">Deskripsi &amp; Instruksi Khusus Booth</label>
                <textarea id="ifKet" name="ifKet" class="textarea" placeholder="Tulis shade, varian, lokasi booth, atau catatan belanja untuk pelanggan &amp; runner...">${window.UI.esc(draft.Keterangan)}</textarea>
              </div>
            </div>
          </div>

          <!-- SECTION 2: FOTO PRODUK & PRATINJAU -->
          <div class="card">
            <div class="section-head-row">
              <div class="section-title-wrap">
                <div class="section-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                </div>
                <div>
                  <h3 class="h-serif" style="font-size:17px;">Foto Produk Katalog</h3>
                  <div class="field-hint" style="margin:0;">Gambar otomatis tampil utuh (fit-to-content) tanpa tercrop. Gambar lama otomatis dihapus dari Drive saat diganti.</div>
                </div>
              </div>
            </div>

            <div class="upload-preview-stage">
              <div class="upload-photo-box" id="ifPhotoBox">
                <span class="photo-main-tag">Foto Utama</span>
                <img id="ifPhotoPreview" class="${draft.URL_Gambar ? '' : 'hidden'}" src="${window.UI.esc(window.UI.imgUrl(draft.URL_Gambar))}" referrerpolicy="no-referrer" alt="Pratinjau Foto Produk" />
                <div id="ifPhotoEmpty" class="${draft.URL_Gambar ? 'hidden' : ''}" style="text-align:center;color:var(--text-muted);font-size:12px;">
                  <div style="font-family:var(--font-script);font-size:26px;color:var(--primary);">Jastip</div>
                  Belum ada foto
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <label class="btn btn-hero btn-sm" style="cursor:pointer;">
                    Unggah Foto Produk
                    <input type="file" id="ifPhotoFile" name="ifPhotoFile" accept="image/*" hidden />
                  </label>
                  <button type="button" class="btn btn-danger btn-sm ${draft.URL_Gambar ? '' : 'hidden'}" id="btnRemoveItemPhoto">Hapus Foto</button>
                </div>
                <div>
                  <label class="field-hint" for="ifUrlGambar" style="display:block;margin-bottom:4px;">Atau tempel URL gambar langsung:</label>
                  <input id="ifUrlGambar" name="ifUrlGambar" class="input" style="min-height:38px;" value="${window.UI.esc(draft.URL_Gambar)}" placeholder="https://..." />
                </div>
                <div class="field-hint" id="ifUploadStatus">Otomatis dikompres &lt;1MB ke folder Katalog_Gambar Google Drive.</div>
              </div>
            </div>

            <div class="tips-atelier-box">
              <strong>Tips Kurasi Visual Atelier:</strong> Gunakan foto produk yang jelas atau foto pricetag resmi di booth venue. Bila Anda mengganti foto, file foto sebelumnya di Google Drive akan langsung dibersihkan otomatis saat disimpan.
            </div>
          </div>

          <!-- SECTION 3: KALKULASI HARGA & FEE JASTIP OTOMATIS -->
          <div class="card">
            <div class="section-head-row">
              <div class="section-title-wrap">
                <div class="section-icon">${window.UI.ICONS.fee}</div>
                <div>
                  <h3 class="h-serif" style="font-size:17px;">Kalkulasi Harga &amp; Fee Jastip Otomatis</h3>
                  <div class="field-hint" style="margin:0;">Harga barang tampil di katalog publik; fee jastip dihitung otomatis dari menu Kelola Fee</div>
                </div>
              </div>
              <span class="badge badge-act">Smart Fee Engine</span>
            </div>

            <div class="form-grid">
              <div>
                <label class="field-label" for="ifHarga">Harga Barang / Promo Venue (IDR) *</label>
                <input id="ifHarga" name="ifHarga" type="number" min="0" class="input" value="${Number(draft.Harga_Satuan) || 0}" />
                <div class="field-hint">Harga asli barang di booth (belum termasuk fee jastip).</div>
              </div>
              <div class="card-ivory" style="padding:12px 14px;border-radius:14px;border:1px solid var(--border);display:flex;flex-direction:column;justify-content:center;">
                <div class="field-hint" style="margin:0;">Rincian Fee Otomatis per Unit:</div>
                <div style="font-weight:700;font-size:15px;margin-top:4px;" id="ifFeeFormulaTxt">Rp0</div>
              </div>
            </div>

            <div class="formula-summary-box">
              <div>
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-secondary);">Harga Tayang di Katalog Publik</div>
                <div class="h-serif tabular" style="font-size:26px;color:var(--text-primary);" id="ifPublicPriceBig">Rp0</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--primary-dark);">Estimasi Profit Fee / Unit</div>
                <div class="h-serif tabular" style="font-size:22px;color:var(--primary);" id="ifUnitProfitBig">+Rp0</div>
                <div class="field-hint" style="margin:0;" id="ifBuyerTotalSub">Est. bayar pembeli: Rp0</div>
              </div>
            </div>
          </div>

          <!-- SECTION 4: SPESIFIKASI BERAT & ADD-ON VENUE -->
          <div class="card">
            <div class="section-head-row">
              <div class="section-title-wrap">
                <div class="section-icon">${window.UI.ICONS.shipping}</div>
                <div>
                  <h3 class="h-serif" style="font-size:17px;">Spesifikasi Berat &amp; Aturan Add-on Venue</h3>
                  <div class="field-hint" style="margin:0;">Manajemen kapasitas bagasi koper dan tambahan biaya handling</div>
                </div>
              </div>
            </div>

            <div class="form-grid">
              <div>
                <label class="field-label" for="ifBerat">Estimasi Berat Barang (Gram)</label>
                <input id="ifBerat" name="ifBerat" type="number" min="0" class="input" value="${Number(draft.Berat_gram) || 0}" />
                <div class="field-hint">Berat &gt;400gr otomatis menambah add-on berat (+${window.UI.rp(weightRule.Nilai)}).</div>
              </div>
              <div>
                <label class="field-label" for="ifStatus">Status Ketersediaan Venue</label>
                <select id="ifStatus" name="ifStatus" class="select">
                  <option value="Available" ${draft.Status === 'Available' ? 'selected' : ''}>Available (Tersedia)</option>
                  <option value="Tidak Available" ${draft.Status !== 'Available' ? 'selected' : ''}>Tidak Available / Draf</option>
                </select>
              </div>
            </div>

            <div style="margin-top:14px;">
              <div class="field-label">Aturan Tambahan &amp; Handling Logistik Khusus</div>
              <div class="addon-cards-grid">
                <label class="addon-opt-card ${!draft.Tipe_AddOn ? 'selected' : ''}" data-addon-card="">
                  <input type="radio" id="ifAddonReguler" name="ifAddonRadio" value="" ${!draft.Tipe_AddOn ? 'checked' : ''} />
                  <div>
                    <strong style="font-size:13px;">Reguler (Tanpa Add-on)</strong>
                    <div class="field-hint" style="margin:2px 0 0;">Mengikuti tarif tier harga standar</div>
                  </div>
                </label>
                <label class="addon-opt-card ${draft.Tipe_AddOn === 'Flash Sale' ? 'selected' : ''}" data-addon-card="Flash Sale">
                  <input type="radio" id="ifAddonFlash" name="ifAddonRadio" value="Flash Sale" ${draft.Tipe_AddOn === 'Flash Sale' ? 'checked' : ''} />
                  <div>
                    <strong style="font-size:13px;">Flash Sale (+${window.UI.rp(flashRule.Nilai)})</strong>
                    <div class="field-hint" style="margin:2px 0 0;">Antrean jam flash sale terbatas di booth</div>
                  </div>
                </label>
                <label class="addon-opt-card ${draft.Tipe_AddOn === 'Bundling' ? 'selected' : ''}" data-addon-card="Bundling">
                  <input type="radio" id="ifAddonBundling" name="ifAddonRadio" value="Bundling" ${draft.Tipe_AddOn === 'Bundling' ? 'checked' : ''} />
                  <div>
                    <strong style="font-size:13px;">Bundling / Big1 (+${window.UI.rp(bundleRule.Nilai)})</strong>
                    <div class="field-hint" style="margin:2px 0 0;">Paket promo bundling atau buy 1 get 1</div>
                  </div>
                </label>
                <div class="addon-opt-card" id="ifWeightAutoCard">
                  <input type="checkbox" id="ifWeightAutoChk" name="ifWeightAutoChk" aria-label="Add-on berat di atas 400 gram" disabled />
                  <div>
                    <strong style="font-size:13px;">Berat &gt; 400gr (+${window.UI.rp(weightRule.Nilai)})</strong>
                    <div class="field-hint" style="margin:2px 0 0;" id="ifWeightAutoHint">Aktif otomatis saat berat di atas 400 gram</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT COLUMN: LIVE CARD PREVIEW + RINGKASAN MARGIN & TRIP (W-07) -->
        <div class="item-preview-col">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <h3 class="h-serif" style="font-size:17px;">Live Card Preview</h3>
              <span class="badge badge-act">Catalog View</span>
            </div>
            <div id="ifLiveCardMount"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
              <div>
                <strong style="font-size:13px;">Ketersediaan di Venue</strong>
                <div class="field-hint" style="margin:0;">Bisa di-toggle sewaktu-waktu saat event</div>
              </div>
              <label class="switch" aria-label="Toggle Ketersediaan Venue">
                <input type="checkbox" id="ifStatusQuickToggle" name="ifStatusQuickToggle" ${draft.Status === 'Available' ? 'checked' : ''} />
                <span class="slider"></span>
              </label>
            </div>
          </div>

          <div class="card card-ivory">
            <h3 class="h-serif" style="font-size:17px;margin-bottom:10px;">Ringkasan Margin &amp; Trip</h3>
            <div class="margin-row"><span class="text-sec">Event Aktif</span><strong id="rmEventName">-</strong></div>
            <div class="margin-row"><span class="text-sec">Margin Fee / Unit</span><strong class="tabular" style="color:var(--primary);" id="rmUnitFee">Rp0</strong></div>
            <div class="margin-row">
              <span class="text-sec">Proyeksi Kuota 20 Unit</span>
              <div style="text-align:right;"><strong class="tabular" id="rmProj20">Rp0</strong><div class="field-hint" style="margin:0;">Potensi Fee</div></div>
            </div>
            <div class="margin-row"><span class="text-sec">Beban Bagasi (20 Unit)</span><strong class="tabular" id="rmBag20">0 kg</strong></div>

            <div style="margin-top:10px;">
              <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-secondary);">
                <span>Beban Bagasi Koper Trip Terpakai</span>
                <strong class="tabular" id="rmTripBagLabel">0 / 50 kg</strong>
              </div>
              <div class="prog-track"><div class="prog-fill" id="rmTripBagBar" style="width:0%;"></div></div>
            </div>

            <div id="ifQcBox" class="qc-box qc-warn"></div>
          </div>
        </div>
      </div>
    `;

    function readDraftFromInputs() {
      draft.ID_Event = document.getElementById('ifEvent').value;
      draft.Nama = document.getElementById('ifNama').value;
      draft.Kode = document.getElementById('ifKode').value.toUpperCase();
      draft.Kategori = document.getElementById('ifKategori').value;
      draft.Keterangan = document.getElementById('ifKet').value;
      draft.URL_Gambar = document.getElementById('ifUrlGambar').value.trim();
      draft.Harga_Satuan = Math.max(0, Number(document.getElementById('ifHarga').value) || 0);
      draft.Berat_gram = Math.max(0, Number(document.getElementById('ifBerat').value) || 0);
      draft.Status = document.getElementById('ifStatus').value;
      const checkedRadio = main.querySelector('input[name="ifAddonRadio"]:checked');
      draft.Tipe_AddOn = checkedRadio ? checkedRadio.value : '';
    }

    function syncAllPreviews() {
      readDraftFromInputs();
      const ev = eventById(draft.ID_Event);
      const fee = window.Store.computeUnitFee(draft.Harga_Satuan, draft.Berat_gram, draft.Tipe_AddOn);
      const avail = draft.Status === 'Available';
      const kuotaKg = Math.max(1, Number(ev.Kuota_Bagasi) || 50);

      // Update header badges
      document.getElementById('ifSkuBadge').textContent = 'SKU: ' + (draft.Kode || '-');
      document.getElementById('ifEventStateBadge').textContent = ev.Status || 'Event';

      // Update Photo Preview box
      const pImg = document.getElementById('ifPhotoPreview');
      const pEmpty = document.getElementById('ifPhotoEmpty');
      const rmBtn = document.getElementById('btnRemoveItemPhoto');
      if (draft.URL_Gambar) {
        const resolvedItemUrl = window.UI.imgUrl(draft.URL_Gambar);
        delete pImg.dataset.imgTry;
        pImg.dataset.origSrc = draft.URL_Gambar;
        pImg.src = resolvedItemUrl;
        pImg.classList.remove('hidden');
        pEmpty.classList.add('hidden');
        rmBtn.classList.remove('hidden');
      } else {
        pImg.classList.add('hidden');
        pEmpty.classList.remove('hidden');
        rmBtn.classList.add('hidden');
      }

      // Update Fee Formula Summary
      document.getElementById('ifFeeFormulaTxt').textContent =
        `Fee Dasar ${window.UI.rp(fee.baseFee)} + Add-on ${window.UI.rp(fee.addOnFee)} = ${window.UI.rp(fee.totalUnitFee)}`;
      document.getElementById('ifPublicPriceBig').textContent = window.UI.rp(draft.Harga_Satuan);
      document.getElementById('ifUnitProfitBig').textContent = '+' + window.UI.rp(fee.totalUnitFee);
      document.getElementById('ifBuyerTotalSub').textContent = 'Est. bayar pembeli: ' + window.UI.rp(draft.Harga_Satuan + fee.totalUnitFee);

      // Update Add-on cards & auto-weight card
      main.querySelectorAll('.addon-opt-card[data-addon-card]').forEach(card => {
        card.classList.toggle('selected', card.dataset.addonCard === draft.Tipe_AddOn);
      });
      const isHeavy = draft.Berat_gram > 400;
      document.getElementById('ifWeightAutoChk').checked = isHeavy;
      document.getElementById('ifWeightAutoCard').classList.toggle('auto-active', isHeavy);
      document.getElementById('ifWeightAutoHint').textContent = isHeavy
        ? `Aktif otomatis (${draft.Berat_gram} gr > 400 gr)`
        : 'Aktif otomatis saat berat di atas 400 gram';

      // Sync quick toggle switch
      document.getElementById('ifStatusQuickToggle').checked = avail;

      // Update Live Card Preview
      const resolvedLiveImg = draft.URL_Gambar ? window.UI.imgUrl(draft.URL_Gambar) : '';
      const imgBlock = resolvedLiveImg
        ? `<img src="${window.UI.esc(resolvedLiveImg)}" alt="${window.UI.esc(draft.Nama || 'Preview')}" referrerpolicy="no-referrer" class="js-img-fallback" />
           <div class="prod-placeholder" style="display:none;"><span style="font-family:var(--font-script);font-size:26px;">Jastip</span><small>${window.UI.esc(draft.Kategori || 'Produk')}</small></div>`
        : `<div class="prod-placeholder"><span style="font-family:var(--font-script);font-size:26px;">Jastip</span><small>${window.UI.esc(draft.Kategori || 'Produk')}</small></div>`;

      document.getElementById('ifLiveCardMount').innerHTML = `
        <article class="prod-card" style="max-width:290px;margin:0 auto;">
          <div class="prod-img-wrap" style="cursor:default;">
            ${imgBlock}
            <div class="prod-status-pos">${window.UI.statusBadge(draft.Status)}</div>
            ${draft.Kategori ? `<span class="prod-cat-pos">${window.UI.esc(draft.Kategori)}</span>` : ''}
          </div>
          <div class="prod-body">
            <div class="prod-code">${window.UI.esc(draft.Kode || 'SKU-BARU')}${draft.Tipe_AddOn ? ' &bull; ' + window.UI.esc(draft.Tipe_AddOn) : ''}${isHeavy ? ' &bull; >400gr' : ''}</div>
            <h3 class="prod-title" style="cursor:default;">${window.UI.esc(draft.Nama || 'Nama Produk Akan Tampil Di Sini')}</h3>
            ${draft.Keterangan ? `<p class="prod-desc">${window.UI.esc(draft.Keterangan)}</p>` : ''}
            <div class="prod-price tabular">${window.UI.rp(draft.Harga_Satuan)}</div>
            <button type="button" class="btn ${avail ? 'btn-hero' : 'btn-light'} btn-sm" disabled style="opacity:1;">
              ${avail ? 'Titip Sekarang' : 'Stok Habis'}
            </button>
          </div>
        </article>
      `;

      // Update Ringkasan Margin & Trip
      document.getElementById('rmEventName').textContent = ev.Nama_Event || '-';
      document.getElementById('rmUnitFee').textContent = window.UI.rp(fee.totalUnitFee);
      document.getElementById('rmProj20').textContent = window.UI.rp(fee.totalUnitFee * 20);
      const bag20Kg = (draft.Berat_gram * 20) / 1000;
      const pct20 = Math.min(100, (bag20Kg / kuotaKg) * 100);
      document.getElementById('rmBag20').textContent = `${bag20Kg.toFixed(1)} kg (${pct20.toFixed(1)}% Limit)`;

      // Total berat seluruh pesanan aktif pada event ini
      const evOrderIds = new Set(window.appState.orders.filter(o => o.ID_Event === draft.ID_Event).map(o => o.ID_Order));
      const usedGrams = window.appState.orderItems
        .filter(oi => evOrderIds.has(oi.ID_Order))
        .reduce((s, oi) => s + (Number(oi.Berat_Snapshot) || 0) * (Number(oi.Qty) || 1), 0);
      const usedKg = usedGrams / 1000;
      const usedPct = Math.min(100, (usedKg / kuotaKg) * 100);
      document.getElementById('rmTripBagLabel').textContent = `${usedKg.toFixed(1)} kg / ${kuotaKg} kg`;
      document.getElementById('rmTripBagBar').style.width = `${usedPct.toFixed(1)}%`;

      // Status Validasi QC
      const missing = [];
      if (!draft.Nama.trim()) missing.push('Nama Produk');
      if (!draft.Kode.trim()) missing.push('Kode/SKU');
      if (!draft.Harga_Satuan || draft.Harga_Satuan <= 0) missing.push('Harga Barang');
      const qcBox = document.getElementById('ifQcBox');
      if (!missing.length) {
        qcBox.className = 'qc-box qc-ok';
        qcBox.innerHTML = `<div><strong>STATUS VALIDASI QC: SIAP</strong><div>Semua parameter wajib lengkap${draft.URL_Gambar ? ' &amp; foto produk siap dipublikasikan.' : ' (foto bersifat opsional).'}</div></div>`;
      } else {
        qcBox.className = 'qc-box qc-warn';
        qcBox.innerHTML = `<div><strong>PERLU DILENGKAPI</strong><div>Isi kolom wajib: ${missing.join(', ')}.</div></div>`;
      }
    }

    syncAllPreviews();

    // Input listeners
    ['ifEvent', 'ifNama', 'ifKode', 'ifKategori', 'ifKet', 'ifUrlGambar', 'ifHarga', 'ifBerat', 'ifStatus'].forEach(id => {
      document.getElementById(id).oninput = syncAllPreviews;
      document.getElementById(id).onchange = syncAllPreviews;
    });
    main.querySelectorAll('input[name="ifAddonRadio"]').forEach(r => r.onchange = syncAllPreviews);
    main.querySelectorAll('.if-cat-pick').forEach(ch => {
      ch.onclick = () => { document.getElementById('ifKategori').value = ch.dataset.cat; syncAllPreviews(); };
    });
    document.getElementById('ifStatusQuickToggle').onchange = (e) => {
      document.getElementById('ifStatus').value = e.target.checked ? 'Available' : 'Tidak Available';
      syncAllPreviews();
    };

    // Upload Photo with automatic cleanup of discarded temporary uploads
    document.getElementById('ifPhotoFile').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const stEl = document.getElementById('ifUploadStatus');
      stEl.textContent = 'Mengompres & mengunggah gambar ke Drive...';
      try {
        const comp = await window.API.compressImage(file);
        if (window.API.isDemoMode()) {
          document.getElementById('ifUrlGambar').value = comp.base64;
          stEl.textContent = 'Foto siap (pratinjau lokal).';
        } else {
          const res = await window.API.post('uploadImage', {
            base64: comp.base64,
            mimeType: comp.mimeType,
            fileName: comp.fileName,
            folderType: 'katalog',
            replaceTempUrl: lastTempUploadedUrl || ''
          });
          lastTempUploadedUrl = res.data.url;
          document.getElementById('ifUrlGambar').value = res.data.url;
          stEl.textContent = 'Foto berhasil diunggah ke Drive! (Foto lama akan otomatis dihapus saat disimpan).';
        }
        syncAllPreviews();
      } catch (err) {
        stEl.textContent = 'Gagal unggah: ' + err.message;
        window.UI.toast('Gagal unggah foto: ' + err.message, 'err');
      }
    };

    document.getElementById('btnRemoveItemPhoto').onclick = () => {
      const cur = document.getElementById('ifUrlGambar').value.trim();
      if (lastTempUploadedUrl && cur === lastTempUploadedUrl && !window.API.isDemoMode()) {
        window.API.post('deleteDriveFile', { url: lastTempUploadedUrl }).catch(() => {});
        lastTempUploadedUrl = '';
      }
      document.getElementById('ifUrlGambar').value = '';
      document.getElementById('ifPhotoFile').value = '';
      document.getElementById('ifUploadStatus').textContent = 'Foto dihapus dari formulir (akan dibersihkan di Drive saat disimpan).';
      syncAllPreviews();
    };

    document.getElementById('btnCancelItemForm').onclick = () => {
      if (lastTempUploadedUrl && lastTempUploadedUrl !== origSavedUrl && !window.API.isDemoMode()) {
        window.API.post('deleteDriveFile', { url: lastTempUploadedUrl }).catch(() => {});
      }
      window.location.hash = '#katalog-admin';
    };

    async function submitItemForm(forceStatus) {
      readDraftFromInputs();
      if (forceStatus) draft.Status = forceStatus;
      if (!draft.Nama.trim() || !draft.Kode.trim()) {
        return window.UI.toast('Kode/SKU dan Nama Barang wajib diisi', 'err');
      }
      const payload = Object.assign({}, draft, {
        ID_Item: draft.ID_Item || ('ITM-' + Date.now().toString().slice(-6)),
        ID_Event: draft.ID_Event || currentEventId(),
        Created_At: draft.Created_At || new Date().toISOString()
      });

      const snapItems = window.UI.clone(window.appState.items);
      const idx = window.appState.items.findIndex(x => x.ID_Item === payload.ID_Item);
      if (idx >= 0) window.appState.items[idx] = payload;
      else window.appState.items.unshift(payload);
      window.Store.persistLocal();
      lastTempUploadedUrl = '';
      pgState.catalog = 1;
      window.UI.toast(forceStatus === 'Tidak Available' ? 'Disimpan sebagai draf' : 'Produk dipublikasikan ke katalog');
      window.location.hash = '#katalog-admin';

      window.API.post('saveItem', payload).catch(err => {
        window.appState.items = snapItems;
        window.Store.persistLocal();
        if (window.location.hash.startsWith('#katalog-admin')) renderCatalogAdmin();
        window.UI.toast('Simpan barang dibatalkan (gagal sync server): ' + err.message, 'err');
      });
    }

    document.getElementById('btnSaveItemDraft').onclick = () => submitItemForm('Tidak Available');
    document.getElementById('btnPublishItem').onclick = () => submitItemForm(draft.Status === 'Tidak Available' ? 'Available' : draft.Status);
  }

  // ==========================================================================
  // 4. IMPOR EXCEL KATALOG (PAGINATION PADA PRATINJAU)
  // ==========================================================================
  function renderImportExcel() {
    const main = document.getElementById('adminMain');
    let parsedRows = [];

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">Impor Massal Katalog (Excel / CSV)</h1>
          <p>Unduh template resmi Lampiran A, isi daftar barang, lalu unggah ke event <strong>${window.UI.esc(eventById(currentEventId()).Nama_Event)}</strong>.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="btnDlTemplateExcel">Unduh Template (.xlsx)</button>
          <a href="#katalog-admin" class="btn btn-light btn-sm">&larr; Kembali ke Katalog</a>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;">
          <div>
            <strong>Unggah File Excel (.xlsx / .csv)</strong>
            <div class="field-hint">Kode barang yang sama dalam satu event akan diperbarui (upsert), bukan digandakan.</div>
          </div>
          <label class="btn btn-hero btn-sm" style="cursor:pointer;">Pilih File Excel<input type="file" id="inExcelFile" name="inExcelFile" accept=".xlsx,.xls,.csv" hidden /></label>
        </div>
      </div>
      <div id="excelPreviewBox" class="card hidden"></div>
    `;

    document.getElementById('btnDlTemplateExcel').onclick = () => {
      if (!window.XLSX) return window.UI.toast('Library Excel sedang dimuat...', 'warn');
      const sample = [
        { Kode: 'BB-001', 'Nama Barang': 'Bundling Best Seller', 'Kategori/Brand': 'Parfum', 'Harga Satuan': 85000, 'Berat (gram)': 250, 'Add-on': 'Bundling', Status: 'Available', 'Link Gambar': '', Keterangan: 'Varian 30ml' },
        { Kode: 'SK-002', 'Nama Barang': 'Skintific 5X Ceramide Gel 50g', 'Kategori/Brand': 'Skincare', 'Harga Satuan': 139000, 'Berat (gram)': 150, 'Add-on': '', Status: 'Available', 'Link Gambar': '', Keterangan: 'Booth Hall A' }
      ];
      const ws = XLSX.utils.json_to_sheet(sample.map(window.UI.sanitizeSheetRow));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Template_Katalog');
      XLSX.writeFile(wb, 'Template_Katalog_Jastip_anissafnr.xlsx');
      window.UI.toast('Template Excel diunduh');
    };

    function drawExcelPreview() {
      const validList = parsedRows.filter(r => r.valid);
      const invalidList = parsedRows.filter(r => !r.valid);
      const paged = window.UI.paginate(parsedRows, pgState.excel, 10);
      pgState.excel = paged.page;

      const box = document.getElementById('excelPreviewBox');
      box.classList.remove('hidden');
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <div>
            <strong>Pratinjau Impor: ${parsedRows.length} Baris</strong>
            <span class="badge badge-ok" style="margin-left:8px;">${validList.length} Valid</span>
            ${invalidList.length ? `<span class="badge badge-err" style="margin-left:4px;">${invalidList.length} Error</span>` : ''}
          </div>
          <button type="button" class="btn btn-hero btn-sm" id="btnRunImportExcel" ${validList.length ? '' : 'disabled'}>
            Impor ${validList.length} Barang Valid Sekarang
          </button>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Baris</th><th>Status</th><th>Kode</th><th>Nama Barang</th><th>Harga</th><th>Add-on</th><th>Catatan Validasi</th></tr></thead>
            <tbody>
              ${paged.items.map(r => `<tr>
                <td>#${r.rowNum}</td>
                <td>${r.valid ? '<span class="badge badge-ok">Valid</span>' : '<span class="badge badge-err">Error</span>'}</td>
                <td>${window.UI.esc(r.Kode)}</td>
                <td>${window.UI.esc(r.Nama)}</td>
                <td class="tabular">${window.UI.rp(r.Harga_Satuan)}</td>
                <td>${window.UI.esc(r.Tipe_AddOn || '-')}</td>
                <td style="color:${r.valid ? 'var(--st-ok-tx)' : 'var(--st-err-tx)'};">${r.valid ? 'Siap disimpan' : window.UI.esc(r.reason)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div id="excelPg"></div>
      `;
      const pgBox = document.getElementById('excelPg');
      pgBox.innerHTML = window.UI.paginationHtml(paged, 'baris', 'excel');
      window.UI.bindPagination(pgBox, p => { pgState.excel = p; drawExcelPreview(); });

      document.getElementById('btnRunImportExcel').onclick = async () => {
        const btn = document.getElementById('btnRunImportExcel');
        btn.disabled = true; btn.textContent = 'Menyimpan batch...';
        const eid = currentEventId();
        try {
          if (window.API.isDemoMode()) {
            const now = Date.now();
            validList.forEach((v, idx) => {
              const ex = window.appState.items.findIndex(x => x.ID_Event === eid && x.Kode === v.Kode);
              const rec = Object.assign({ ID_Item: ex >= 0 ? window.appState.items[ex].ID_Item : ('ITM-' + Math.random().toString(36).slice(2, 8)), ID_Event: eid, Created_At: new Date(now + idx).toISOString() }, v);
              if (ex >= 0) window.appState.items[ex] = rec; else window.appState.items.unshift(rec);
            });
            window.Store.persistLocal();
            window.UI.toast(`Berhasil impor ${validList.length} barang (Mode Lokal)`);
          } else {
            const res = await window.API.post('importItemsBatch', { ID_Event: eid, items: validList });
            if (res.data && res.data.items) { window.appState.items = res.data.items; window.Store.persistLocal(); }
            window.UI.toast(res.message);
          }
          window.location.hash = '#katalog-admin';
        } catch (err) {
          window.UI.toast('Impor gagal: ' + err.message, 'err');
          btn.disabled = false; btn.textContent = `Impor ${validList.length} Barang Valid Sekarang`;
        }
      };
    }

    document.getElementById('inExcelFile').onchange = (e) => {
      const file = e.target.files[0];
      if (!file || !window.XLSX) return;
      if (file.size > 5 * 1024 * 1024) {
        window.UI.toast('Ukuran file terlalu besar (maksimal 5 MB).', 'err');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        let raw = [];
        try {
          const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array', cellFormula: false, cellHTML: false });
          const firstSheet = wb.Sheets[wb.SheetNames[0]];
          raw = XLSX.utils.sheet_to_json(firstSheet, { defval: '' }).slice(0, 500);
        } catch (parseErr) {
          window.UI.toast('File Excel tidak valid atau rusak.', 'err');
          return;
        }
        parsedRows = raw.map((r, i) => {
          const Kode = String(r['Kode'] || r['kode'] || '').trim().toUpperCase();
          const Nama = String(r['Nama Barang'] || r['Nama'] || '').trim();
          const Kategori = String(r['Kategori/Brand'] || r['Kategori'] || 'Umum').trim();
          const Harga_Satuan = Number(String(r['Harga Satuan'] || r['Harga_Satuan'] || '').replace(/[^\d]/g, ''));
          const Berat_gram = Number(r['Berat (gram)'] || r['Berat_gram'] || 0) || 0;
          const Tipe_AddOn = String(r['Add-on'] || r['Tipe_AddOn'] || '').trim();
          const Status = String(r['Status'] || 'Available').trim();
          const URL_Gambar = window.UI.imgUrl(r['Link Gambar'] || r['URL_Gambar'] || r['URL Gambar'] || r['Link Foto'] || r['Gambar'] || r['Foto'] || '');
          const Keterangan = String(r['Keterangan'] || '').trim();
          const errors = [];
          if (!Kode) errors.push('Kode kosong');
          if (!Nama) errors.push('Nama Barang kosong');
          if (!Harga_Satuan || Harga_Satuan <= 0) errors.push('Harga Satuan tidak valid');
          return { rowNum: i + 2, Kode, Nama, Kategori, Harga_Satuan, Berat_gram, Tipe_AddOn, Status, URL_Gambar, Keterangan, valid: errors.length === 0, reason: errors.join(', ') };
        });
        pgState.excel = 1;
        drawExcelPreview();
      };
      reader.readAsArrayBuffer(file);
    };
  }

  // ==========================================================================
  // 5. KELOLA MEMBER (PAGINATION + DESC)
  // ==========================================================================
  function renderMembers() {
    const main = document.getElementById('adminMain');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">Manajemen Member</h1>
          <p>Kelola data pelanggan setia (diurutkan terbaru), WhatsApp, Instagram, dan alamat pengiriman.</p>
        </div>
        <button type="button" class="btn btn-hero btn-sm" id="btnAddMember">+ Tambah Member</button>
      </div>
      <div class="card">
        <input id="mbrSearch" name="mbrSearch" aria-label="Cari member" class="input" style="max-width:320px;min-height:38px;margin-bottom:14px;" placeholder="Cari nama, WA, Instagram..." />
        <div class="table-wrap" id="mbrTableWrap"></div>
        <div id="mbrPg"></div>
      </div>
    `;

    function draw() {
      const q = (document.getElementById('mbrSearch').value || '').toLowerCase();
      const sorted = window.UI.sortDesc(window.appState.members);
      const list = sorted.filter(m => !q || m.Nama.toLowerCase().includes(q) || String(m.No_WhatsApp).includes(q) || String(m.Instagram).toLowerCase().includes(q));
      const paged = window.UI.paginate(list, pgState.members, 10);
      pgState.members = paged.page;

      document.getElementById('mbrTableWrap').innerHTML = `
        <table class="table">
          <thead><tr><th>Member</th><th>WhatsApp</th><th>Alamat</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${paged.items.length ? paged.items.map(m => `<tr>
              <td><strong>${window.UI.esc(m.Nama)}</strong><div class="field-hint">${window.UI.esc(m.Instagram || '')}</div></td>
              <td><a href="${window.UI.waLink(m.No_WhatsApp, 'Hai sis ' + m.Nama + ' 💗')}" target="_blank" rel="noopener" style="color:var(--primary);font-weight:600;">${window.UI.esc(m.No_WhatsApp || '-')}</a></td>
              <td style="max-width:260px;">${window.UI.esc(m.Alamat || '-')}</td>
              <td>${window.UI.statusBadge(m.Status_Aktif || 'Aktif')}</td>
              <td><button type="button" class="btn btn-light btn-xs btn-edit-mbr" data-id="${window.UI.esc(m.ID_Member)}">Ubah</button></td>
            </tr>`).join('') : '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada member sesuai pencarian.</td></tr>'}
          </tbody>
        </table>
      `;
      const pgBox = document.getElementById('mbrPg');
      pgBox.innerHTML = window.UI.paginationHtml(paged, 'member', 'members');
      window.UI.bindPagination(pgBox, p => { pgState.members = p; draw(); });

      document.querySelectorAll('.btn-edit-mbr').forEach(b => b.onclick = () => openMemberModal(window.appState.members.find(x => x.ID_Member === b.dataset.id), renderMembers));
    }
    draw();
    document.getElementById('mbrSearch').oninput = window.UI.debounce(() => { pgState.members = 1; draw(); }, 150);
    document.getElementById('btnAddMember').onclick = () => openMemberModal(null, () => { pgState.members = 1; renderMembers(); });
  }

  function openMemberModal(mbr, onSaved) {
    const d = mbr || { Nama: '', No_WhatsApp: '', Instagram: '', Alamat: '', Catatan: '', Status_Aktif: 'Aktif' };
    window.UI.openModal(
      mbr ? 'Ubah Data Member' : 'Tambah Member Baru',
      `<form id="mbrForm" class="form-grid">
        <div class="form-full"><label class="field-label" for="mbrModalNama">Nama Lengkap *</label><input id="mbrModalNama" name="Nama" class="input" required value="${window.UI.esc(d.Nama)}" /></div>
        <div><label class="field-label" for="mbrModalWa">No. WhatsApp</label><input id="mbrModalWa" name="No_WhatsApp" class="input" value="${window.UI.esc(d.No_WhatsApp)}" placeholder="0812xxxxxxxx" /></div>
        <div><label class="field-label" for="mbrModalIg">Instagram</label><input id="mbrModalIg" name="Instagram" class="input" value="${window.UI.esc(d.Instagram)}" placeholder="@username" /></div>
        <div class="form-full"><label class="field-label" for="mbrModalAlamat">Alamat Pengiriman</label><textarea id="mbrModalAlamat" name="Alamat" class="textarea">${window.UI.esc(d.Alamat)}</textarea></div>
        <div><label class="field-label" for="mbrModalCatatan">Catatan</label><input id="mbrModalCatatan" name="Catatan" class="input" value="${window.UI.esc(d.Catatan)}" /></div>
        <div><label class="field-label" for="mbrModalStatus">Status</label>
          <select id="mbrModalStatus" name="Status_Aktif" class="select">
            <option value="Aktif" ${d.Status_Aktif !== 'Tidak' ? 'selected' : ''}>Aktif</option>
            <option value="Tidak" ${d.Status_Aktif === 'Tidak' ? 'selected' : ''}>Nonaktif</option>
          </select>
        </div>
      </form>`,
      `<button type="button" class="btn btn-ghost btn-sm" data-close-modal="1">Batal</button>
       <button type="button" class="btn btn-hero btn-sm" id="btnSaveMbr">Simpan Member</button>`
    );
    document.getElementById('btnSaveMbr').onclick = () => {
      const fd = Object.fromEntries(new FormData(document.getElementById('mbrForm')));
      if (!fd.Nama.trim()) return window.UI.toast('Nama member wajib diisi', 'err');
      const payload = Object.assign({}, d, fd, {
        ID_Member: d.ID_Member || ('MBR-' + Date.now().toString().slice(-5)),
        Created_At: d.Created_At || new Date().toISOString()
      });
      const snapMembers = window.UI.clone(window.appState.members);
      const idx = window.appState.members.findIndex(x => x.ID_Member === payload.ID_Member);
      if (idx >= 0) window.appState.members[idx] = payload;
      else window.appState.members.unshift(payload);
      window.Store.persistLocal();
      window.UI.closeModal();
      window.UI.toast('Member disimpan');
      if (onSaved) onSaved(payload);
      window.API.post('saveMember', payload).catch(err => {
        window.appState.members = snapMembers;
        window.Store.persistLocal();
        if (window.location.hash.startsWith('#members')) renderMembers();
        window.UI.toast('Simpan member dibatalkan (gagal sync server): ' + err.message, 'err');
      });
    };
  }

  // ==========================================================================
  // 6. DAFTAR PESANAN (PAGINATION + DESC) & FORM INPUT/EDIT (QR CODE PER PESANAN)
  // ==========================================================================
  function renderOrders() {
    const main = document.getElementById('adminMain');
    const orders = eventOrders();
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">Daftar Pesanan Jastip</h1>
          <p>${orders.length} pesanan (diurutkan terbaru) pada event <strong>${window.UI.esc(eventById(currentEventId()).Nama_Event)}</strong>.</p>
        </div>
        <a href="#order-form" class="btn btn-hero btn-sm">+ Input Pesanan Baru</a>
      </div>
      <div class="card">
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <input id="ordSearch" name="ordSearch" aria-label="Cari pesanan" class="input" style="max-width:280px;min-height:38px;" placeholder="Cari member atau ID pesanan..." />
          <select id="ordPayF" name="ordPayF" aria-label="Filter status pembayaran pesanan" class="select" style="width:auto;min-height:38px;"><option value="Semua">Bayar: Semua</option><option value="Lunas">Lunas</option><option value="Belum">Belum</option></select>
          <select id="ordShipF" name="ordShipF" aria-label="Filter metode pengiriman pesanan" class="select" style="width:auto;min-height:38px;"><option value="Semua">Kirim: Semua</option><option value="COD">COD</option><option value="Ekspedisi">Ekspedisi</option></select>
        </div>
        <div class="table-wrap" id="ordTableWrap"></div>
        <div id="ordPg"></div>
      </div>
    `;

    function draw() {
      const q = (document.getElementById('ordSearch').value || '').toLowerCase();
      const pf = document.getElementById('ordPayF').value;
      const sf = document.getElementById('ordShipF').value;
      const list = orders.filter(o => {
        const m = memberById(o.ID_Member);
        if (pf !== 'Semua' && o.Status_Bayar !== pf) return false;
        if (sf !== 'Semua' && o.Metode_Kirim !== sf) return false;
        if (q && !(o.ID_Order.toLowerCase().includes(q) || m.Nama.toLowerCase().includes(q))) return false;
        return true;
      });
      const paged = window.UI.paginate(list, pgState.orders, 10);
      pgState.orders = paged.page;

      document.getElementById('ordTableWrap').innerHTML = `
        <table class="table">
          <thead><tr><th>No. Pesanan</th><th>Member</th><th>Barang</th><th>Fee</th><th>Total</th><th>Bayar</th><th>Kirim</th><th>Aksi</th></tr></thead>
          <tbody>
            ${paged.items.length ? paged.items.map(o => {
              const m = memberById(o.ID_Member);
              return `<tr>
                <td><strong>${window.UI.esc(o.ID_Order)}</strong>${o.QR_Code_URL ? `<div class="field-hint" style="color:var(--primary);">QR Khusus terpasang</div>` : ''}</td>
                <td><strong>${window.UI.esc(m.Nama)}</strong><div class="field-hint">${window.UI.esc(m.Instagram || '')}</div></td>
                <td class="tabular">${window.UI.rp(o.Total_Harga)}</td>
                <td class="tabular" style="color:var(--primary);">${window.UI.rp(o.Total_Fee)}</td>
                <td class="tabular"><strong>${window.UI.rp(o.Total_Bayar)}</strong></td>
                <td>${window.UI.statusBadge(o.Status_Bayar)}</td>
                <td>${window.UI.statusBadge(o.Status_Kirim)}<div class="field-hint">${window.UI.esc(o.Metode_Kirim)}</div></td>
                <td style="white-space:nowrap;">
                  <a href="#order-form?id=${encodeURIComponent(o.ID_Order)}" class="btn btn-light btn-xs">Edit</a>
                  <a href="#invoices?id=${encodeURIComponent(o.ID_Order)}" class="btn btn-secondary btn-xs">Nota</a>
                  <button type="button" class="btn btn-danger btn-xs btn-del-ord" data-id="${window.UI.esc(o.ID_Order)}">Hapus</button>
                </td>
              </tr>`;
            }).join('') : '<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-muted);">Belum ada pesanan.</td></tr>'}
          </tbody>
        </table>
      `;
      const pgBox = document.getElementById('ordPg');
      pgBox.innerHTML = window.UI.paginationHtml(paged, 'pesanan', 'orders');
      window.UI.bindPagination(pgBox, p => { pgState.orders = p; draw(); });

      document.querySelectorAll('.btn-del-ord').forEach(b => {
        b.onclick = () => {
          if (!confirm(`Hapus pesanan ${b.dataset.id}?`)) return;
          const snapOrders = window.UI.clone(window.appState.orders);
          const snapOrderItems = window.UI.clone(window.appState.orderItems);
          window.appState.orders = window.appState.orders.filter(x => x.ID_Order !== b.dataset.id);
          window.appState.orderItems = window.appState.orderItems.filter(x => x.ID_Order !== b.dataset.id);
          window.Store.persistLocal();
          renderOrders();
          window.UI.toast('Pesanan dihapus');
          window.API.post('deleteOrder', { ID_Order: b.dataset.id }).catch(err => {
            window.appState.orders = snapOrders;
            window.appState.orderItems = snapOrderItems;
            window.Store.persistLocal();
            renderOrders();
            window.UI.toast('Hapus pesanan dibatalkan (gagal sync server): ' + err.message, 'err');
          });
        };
      });
    }
    draw();
    document.getElementById('ordSearch').oninput = window.UI.debounce(() => { pgState.orders = 1; draw(); }, 150);
    document.getElementById('ordPayF').onchange = () => { pgState.orders = 1; draw(); };
    document.getElementById('ordShipF').onchange = () => { pgState.orders = 1; draw(); };
  }

  function renderOrderForm(editId) {
    const main = document.getElementById('adminMain');
    const existing = editId ? window.appState.orders.find(o => o.ID_Order === editId) : null;
    let draft = existing ? {
      ID_Order: existing.ID_Order,
      ID_Event: existing.ID_Event,
      ID_Member: existing.ID_Member,
      Status_Bayar: existing.Status_Bayar,
      Metode_Kirim: existing.Metode_Kirim,
      Ekspedisi: existing.Ekspedisi || '',
      No_Resi: existing.No_Resi || '',
      Catatan: existing.Catatan || '',
      QR_Code_URL: existing.QR_Code_URL || '',
      items: window.appState.orderItems.filter(oi => oi.ID_Order === existing.ID_Order).map(x => Object.assign({}, x))
    } : {
      ID_Order: '', ID_Event: currentEventId(), ID_Member: (window.appState.members[0] && window.appState.members[0].ID_Member) || '',
      Status_Bayar: 'Belum', Metode_Kirim: 'Ekspedisi', Ekspedisi: '', No_Resi: '', Catatan: '', QR_Code_URL: '', items: []
    };

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">${existing ? 'Edit Pesanan ' + window.UI.esc(existing.ID_Order) : 'Input Pesanan Baru'}</h1>
          <p>Fee jastip otomatis dihitung per item &times; qty. Anda juga dapat melampirkan QR Code pembayaran khusus untuk pesanan ini.</p>
        </div>
        <a href="#orders" class="btn btn-light btn-sm">&larr; Kembali ke Daftar</a>
      </div>

      <div class="two-col">
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <h3 class="h-serif" style="font-size:17px;margin-bottom:12px;">1. Info Event &amp; Member</h3>
            <div class="form-grid">
              <div>
                <div class="field-label-row">
                  <label class="field-label" for="ofEvent">Event / Trip</label>
                </div>
                <select id="ofEvent" name="ofEvent" class="select">
                  ${window.appState.events.map(e => `<option value="${window.UI.esc(e.ID_Event)}" ${draft.ID_Event === e.ID_Event ? 'selected' : ''}>${window.UI.esc(e.Nama_Event)}</option>`).join('')}
                </select>
              </div>
              <div>
                <div class="field-label-row">
                  <label class="field-label" for="ofMember">Member Pemesan</label>
                  <button type="button" class="btn-inline-link" id="btnQuickNewMbr">+ Member Baru</button>
                </div>
                <select id="ofMember" name="ofMember" class="select">
                  ${window.UI.sortDesc(window.appState.members).map(m => `<option value="${window.UI.esc(m.ID_Member)}" ${draft.ID_Member === m.ID_Member ? 'selected' : ''}>${window.UI.esc(m.Nama)} (${window.UI.esc(m.Instagram || m.No_WhatsApp)})</option>`).join('')}
                </select>
              </div>
            </div>
          </div>

          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
              <h3 class="h-serif" style="font-size:17px;">2. Daftar Barang Pesanan</h3>
              <button type="button" class="btn btn-secondary btn-xs" id="btnAddManualLine">+ Ketik Barang Manual</button>
            </div>
            <div class="of-cat-pick-row">
              <div class="cat-combo" id="ofCatalogCombo">
                <button type="button" class="cat-combo-trigger" id="ofCatalogTrigger" aria-haspopup="listbox" aria-expanded="false">
                  <span class="cat-combo-label placeholder" id="ofCatalogLabel">-- Pilih barang dari katalog event --</span>
                  <svg class="cat-combo-caret" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                </button>
                <div class="cat-combo-panel hidden" id="ofCatalogPanel" role="listbox">
                  <div class="cat-combo-search-wrap">
                    <input type="search" id="ofCatalogSearch" name="ofCatalogSearch" aria-label="Cari barang katalog event" class="cat-combo-search" placeholder="Cari nama barang, kode SKU, atau kategori..." autocomplete="off" />
                    <div class="cat-combo-meta" id="ofCatalogMeta"></div>
                  </div>
                  <div class="cat-combo-list" id="ofCatalogList"></div>
                </div>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="btnAddFromCatalog">Tambah</button>
            </div>
            <div id="ofItemsContainer"></div>
          </div>

          <div class="card">
            <h3 class="h-serif" style="font-size:17px;margin-bottom:12px;">3. Pembayaran, QR Code &amp; Pengiriman</h3>
            <div class="form-grid">
              <div><label class="field-label" for="ofPay">Status Pembayaran</label>
                <select id="ofPay" name="ofPay" class="select">
                  <option value="Belum" ${draft.Status_Bayar !== 'Lunas' ? 'selected' : ''}>Belum Lunas</option>
                  <option value="Lunas" ${draft.Status_Bayar === 'Lunas' ? 'selected' : ''}>Lunas</option>
                </select>
              </div>
              <div><label class="field-label" for="ofMethod">Metode Kirim</label>
                <select id="ofMethod" name="ofMethod" class="select">
                  <option value="Ekspedisi" ${draft.Metode_Kirim === 'Ekspedisi' ? 'selected' : ''}>Ekspedisi</option>
                  <option value="COD" ${draft.Metode_Kirim === 'COD' ? 'selected' : ''}>COD</option>
                </select>
              </div>
              <div><label class="field-label" for="ofExp">Nama Ekspedisi</label><input id="ofExp" name="ofExp" class="input" value="${window.UI.esc(draft.Ekspedisi)}" placeholder="Paxel / J&T / SiCepat" /></div>
              <div><label class="field-label" for="ofResi">No. Resi</label><input id="ofResi" name="ofResi" class="input" value="${window.UI.esc(draft.No_Resi)}" /></div>
              <div class="form-full"><label class="field-label" for="ofNote">Catatan Pesanan</label><input id="ofNote" name="ofNote" class="input" value="${window.UI.esc(draft.Catatan)}" /></div>

              <div class="form-full card-ivory" style="padding:14px;border-radius:14px;border:1px solid var(--border);">
                <label class="field-label" for="ofQrUrl">QR Code Pembayaran Khusus Pesanan Ini (Opsional)</label>
                <div class="of-qr-row">
                  <img id="ofQrPreview" class="qr-preview-inline ${draft.QR_Code_URL ? '' : 'hidden'}" src="${window.UI.esc(window.UI.imgUrl(draft.QR_Code_URL))}" referrerpolicy="no-referrer" alt="Preview QR" />
                  <div style="flex:1;min-width:0;width:100%;">
                    <div class="of-qr-controls">
                      <input id="ofQrUrl" name="ofQrUrl" class="input" style="flex:1;min-height:38px;" value="${window.UI.esc(draft.QR_Code_URL)}" placeholder="Tempel URL gambar QR atau unggah..." />
                      <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Unggah QR<input type="file" id="ofQrFile" name="ofQrFile" accept="image/*" hidden /></label>
                      <button type="button" class="btn btn-ghost btn-sm" id="btnClearOrderQr">Hapus</button>
                    </div>
                    <div class="field-hint" id="ofQrHint">Jika dikosongkan, nota gambar &amp; cetak otomatis menggunakan <strong>QRIS Standar</strong> dari menu Pengaturan.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card card-ivory sticky-side-card">
          <h3 class="h-serif" style="font-size:19px;margin-bottom:14px;">Ringkasan Tagihan</h3>
          <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><span>Total Harga Barang</span><strong class="tabular" id="sumHarga">Rp0</strong></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:12px;"><span>Total Fee Jastip</span><strong class="tabular" style="color:var(--primary);" id="sumFee">Rp0</strong></div>
          <div style="border-top:1.5px solid var(--border);padding-top:12px;display:flex;justify-content:space-between;align-items:baseline;">
            <strong>TOTAL BAYAR</strong>
            <span class="h-serif tabular" style="font-size:26px;color:var(--primary-dark);" id="sumTotal">Rp0</span>
          </div>
          <button type="button" class="btn btn-hero" style="width:100%;margin-top:18px;" id="btnSubmitOrder">Simpan Pesanan</button>
          <p class="field-hint" style="text-align:center;margin-top:10px;">Total &amp; fee diverifikasi ulang di server saat disimpan.</p>
        </div>
      </div>
    `;

    // QR Code input handlers
    const qrUrlEl = document.getElementById('ofQrUrl');
    const qrPrevEl = document.getElementById('ofQrPreview');
    function syncQrPrev() {
      const v = qrUrlEl.value.trim();
      delete qrPrevEl.dataset.imgTry;
      qrPrevEl.dataset.origSrc = v;
      qrPrevEl.src = window.UI.imgUrl(v);
      qrPrevEl.classList.toggle('hidden', !v);
    }
    qrUrlEl.oninput = syncQrPrev;
    document.getElementById('btnClearOrderQr').onclick = () => { qrUrlEl.value = ''; syncQrPrev(); };
    document.getElementById('ofQrFile').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const hint = document.getElementById('ofQrHint');
      hint.textContent = 'Mengunggah gambar QR...';
      try {
        const comp = await window.API.compressImage(file, 800, 0.9);
        if (window.API.isDemoMode()) {
          qrUrlEl.value = comp.base64;
          hint.textContent = 'QR khusus siap digunakan (pratinjau lokal).';
        } else {
          const res = await window.API.post('uploadImage', { base64: comp.base64, mimeType: comp.mimeType, fileName: 'qr_' + Date.now() + '.png', folderType: 'katalog', replaceTempUrl: qrUrlEl.dataset.tempUrl || '' });
          qrUrlEl.dataset.tempUrl = res.data.url;
          qrUrlEl.value = res.data.url;
          hint.textContent = 'QR khusus berhasil diunggah ke Drive! (QR lama akan dihapus otomatis saat disimpan).';
        }
        syncQrPrev();
      } catch (err) { hint.textContent = 'Gagal unggah QR: ' + err.message; }
    };

    let selectedCatalogItemId = '';
    const comboWrap = document.getElementById('ofCatalogCombo');
    const comboTrigger = document.getElementById('ofCatalogTrigger');
    const comboLabel = document.getElementById('ofCatalogLabel');
    const comboPanel = document.getElementById('ofCatalogPanel');
    const comboSearch = document.getElementById('ofCatalogSearch');
    const comboList = document.getElementById('ofCatalogList');
    const comboMeta = document.getElementById('ofCatalogMeta');

    function closeCatalogCombo() {
      comboWrap.classList.remove('open');
      comboPanel.classList.add('hidden');
      comboTrigger.setAttribute('aria-expanded', 'false');
    }

    function openCatalogCombo() {
      comboWrap.classList.add('open');
      comboPanel.classList.remove('hidden');
      comboTrigger.setAttribute('aria-expanded', 'true');
      renderCatalogComboList();
      setTimeout(() => comboSearch.focus(), 10);
    }

    function renderCatalogComboList() {
      const eid = document.getElementById('ofEvent').value;
      const allEvItems = window.UI.sortDesc(window.appState.items.filter(i => i.ID_Event === eid));
      const q = (comboSearch.value || '').trim().toLowerCase();
      const filtered = allEvItems.filter(i => !q ||
        String(i.Nama || '').toLowerCase().includes(q) ||
        String(i.Kode || '').toLowerCase().includes(q) ||
        String(i.Kategori || '').toLowerCase().includes(q)
      );

      comboMeta.textContent = q
        ? `Ditemukan ${filtered.length} dari ${allEvItems.length} barang`
        : `${allEvItems.length} barang tersedia di katalog event ini`;

      if (!filtered.length) {
        comboList.innerHTML = `<div style="padding:18px 12px;text-align:center;font-size:13px;color:var(--text-muted);">Barang tidak ditemukan. Coba kata kunci lain atau pakai "+ Ketik Barang Manual".</div>`;
        return;
      }

      comboList.innerHTML = filtered.map(i => {
        const isSel = i.ID_Item === selectedCatalogItemId;
        const off = i.Status !== 'Available';
        return `
          <button type="button" class="cat-combo-opt ${isSel ? 'selected' : ''}" data-id="${window.UI.esc(i.ID_Item)}" role="option" aria-selected="${isSel}">
            <div class="cat-combo-opt-info">
              <div class="cat-combo-opt-name">${window.UI.esc(i.Nama)}</div>
              <div class="cat-combo-opt-sub">${window.UI.esc(i.Kode || '')}${i.Kategori ? ' &bull; ' + window.UI.esc(i.Kategori) : ''}${i.Tipe_AddOn ? ' &bull; ' + window.UI.esc(i.Tipe_AddOn) : ''}${off ? ' &bull; <strong style="color:var(--st-err-tx);">TIDAK AVAILABLE</strong>' : ''}</div>
            </div>
            <div class="cat-combo-opt-price tabular">${window.UI.rp(i.Harga_Satuan)}</div>
          </button>
        `;
      }).join('');

      comboList.querySelectorAll('.cat-combo-opt').forEach(opt => {
        opt.onclick = () => {
          const chosen = allEvItems.find(x => x.ID_Item === opt.dataset.id);
          if (!chosen) return;
          selectedCatalogItemId = chosen.ID_Item;
          comboLabel.textContent = `${chosen.Nama} — ${window.UI.rp(chosen.Harga_Satuan)}`;
          comboLabel.classList.remove('placeholder');
          closeCatalogCombo();
        };
      });
    }

    function fillCatalogSelect() {
      selectedCatalogItemId = '';
      comboSearch.value = '';
      comboLabel.textContent = '-- Pilih barang dari katalog event --';
      comboLabel.classList.add('placeholder');
      closeCatalogCombo();
      renderCatalogComboList();
    }

    comboTrigger.onclick = (e) => {
      e.stopPropagation();
      if (comboPanel.classList.contains('hidden')) openCatalogCombo();
      else closeCatalogCombo();
    };
    comboPanel.onclick = (e) => e.stopPropagation();
    comboSearch.oninput = window.UI.debounce(renderCatalogComboList, 100);

    // Tutup dropdown saat klik di luar
    const outsideComboClick = (e) => {
      if (!document.body.contains(comboWrap)) {
        document.removeEventListener('click', outsideComboClick);
        return;
      }
      if (!comboWrap.contains(e.target)) closeCatalogCombo();
    };
    document.addEventListener('click', outsideComboClick);

    fillCatalogSelect();
    document.getElementById('ofEvent').onchange = () => { draft.ID_Event = document.getElementById('ofEvent').value; fillCatalogSelect(); };

    function renderLines() {
      const box = document.getElementById('ofItemsContainer');
      if (!draft.items.length) {
        box.innerHTML = `<p class="field-hint" style="text-align:center;padding:18px;border:1px dashed var(--border);border-radius:12px;">Belum ada barang. Pilih dari katalog di atas atau tambah manual.</p>`;
      } else {
        box.innerHTML = draft.items.map((it, idx) => {
          const unitFee = window.Store.computeUnitFee(it.Harga_Satuan, it.Berat_Snapshot, it.AddOn_Snapshot).totalUnitFee;
          it.Fee_Hitung = unitFee * (Number(it.Qty) || 1);
          if (it.Fee_Diskon !== 'Ya') it.Fee_Final = it.Fee_Hitung;
          it.Subtotal = (Number(it.Harga_Satuan) || 0) * (Number(it.Qty) || 1) + Number(it.Fee_Final || 0);
          const isCatalogItem = Boolean(it.ID_Item && it.ID_Item !== 'MANUAL');
          return `
            <div class="order-line-card">
              <div class="order-line-head">
                <input id="ordLineName_${idx}" name="ordLineName_${idx}" aria-label="Nama barang baris ${idx + 1}" class="input line-name" data-idx="${idx}" style="min-height:38px;font-weight:600;${isCatalogItem ? 'background:var(--surface-ivory);' : ''}" value="${window.UI.esc(it.Nama_Snapshot)}" ${isCatalogItem ? 'readonly title="Nama produk mengikuti katalog resmi"' : ''} />
                <div class="order-line-actions">
                  ${isCatalogItem ? '<span class="badge badge-ok" style="flex-shrink:0;">Katalog</span>' : '<span class="badge badge-act" style="flex-shrink:0;">Manual</span>'}
                  <button type="button" class="btn btn-danger btn-xs line-del" data-idx="${idx}">Hapus</button>
                </div>
              </div>
              <div class="order-line-grid">
                <div><label class="field-hint" for="ordLinePrice_${idx}">Harga Satuan</label><input id="ordLinePrice_${idx}" name="ordLinePrice_${idx}" type="number" class="input line-price" data-idx="${idx}" style="min-height:36px;${isCatalogItem ? 'background:var(--surface-ivory);' : ''}" value="${Number(it.Harga_Satuan) || 0}" ${isCatalogItem ? 'readonly title="Harga diverifikasi dari katalog server"' : ''} /></div>
                <div><label class="field-hint" for="ordLineQty_${idx}">Qty</label><input id="ordLineQty_${idx}" name="ordLineQty_${idx}" type="number" min="1" max="999" class="input line-qty" data-idx="${idx}" style="min-height:36px;" value="${Number(it.Qty) || 1}" /></div>
                <div><label class="field-hint" for="ordLineAddon_${idx}">Add-on</label>
                  <select id="ordLineAddon_${idx}" name="ordLineAddon_${idx}" class="select line-addon" data-idx="${idx}" style="min-height:36px;" ${isCatalogItem ? 'disabled title="Add-on mengikuti katalog server"' : ''}>
                    <option value="" ${!it.AddOn_Snapshot ? 'selected' : ''}>Standar</option>
                    <option value="Bundling" ${it.AddOn_Snapshot === 'Bundling' ? 'selected' : ''}>Bundling</option>
                    <option value="Flash Sale" ${it.AddOn_Snapshot === 'Flash Sale' ? 'selected' : ''}>Flash Sale</option>
                  </select>
                </div>
                <div><label class="field-hint" for="ordLineBerat_${idx}">Berat (gr)</label><input id="ordLineBerat_${idx}" name="ordLineBerat_${idx}" type="number" class="input line-berat" data-idx="${idx}" style="min-height:36px;${isCatalogItem ? 'background:var(--surface-ivory);' : ''}" value="${Number(it.Berat_Snapshot) || 0}" ${isCatalogItem ? 'readonly title="Berat mengikuti katalog server"' : ''} /></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);font-size:13px;">
                <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                  <input type="checkbox" id="ordLineDisc_${idx}" name="ordLineDisc_${idx}" class="line-disc-chk" data-idx="${idx}" ${it.Fee_Diskon === 'Ya' ? 'checked' : ''} />
                  <span>Diskon / Manual Fee</span>
                </label>
                ${it.Fee_Diskon === 'Ya'
                  ? `<input type="number" id="ordLineFeeManual_${idx}" name="ordLineFeeManual_${idx}" aria-label="Fee manual baris ${idx + 1}" class="input line-fee-manual" data-idx="${idx}" style="width:120px;min-height:32px;" value="${Number(it.Fee_Final) || 0}" />`
                  : `<span class="text-sec">Fee Otomatis: <strong>${window.UI.rp(it.Fee_Hitung)}</strong></span>`}
                <strong class="tabular">Subtotal: ${window.UI.rp(it.Subtotal)}</strong>
              </div>
            </div>
          `;
        }).join('');
      }

      const totH = draft.items.reduce((s, i) => s + (Number(i.Harga_Satuan) || 0) * (Number(i.Qty) || 1), 0);
      const totF = draft.items.reduce((s, i) => s + Number(i.Fee_Final || 0), 0);
      document.getElementById('sumHarga').textContent = window.UI.rp(totH);
      document.getElementById('sumFee').textContent = window.UI.rp(totF);
      document.getElementById('sumTotal').textContent = window.UI.rp(totH + totF);

      box.querySelectorAll('.line-del').forEach(b => b.onclick = () => { draft.items.splice(Number(b.dataset.idx), 1); renderLines(); });
      box.querySelectorAll('.line-name').forEach(el => el.onchange = () => { draft.items[el.dataset.idx].Nama_Snapshot = el.value; });
      box.querySelectorAll('.line-price').forEach(el => el.onchange = () => { draft.items[el.dataset.idx].Harga_Satuan = Number(el.value) || 0; renderLines(); });
      box.querySelectorAll('.line-qty').forEach(el => el.onchange = () => { draft.items[el.dataset.idx].Qty = Math.max(1, parseInt(el.value, 10) || 1); renderLines(); });
      box.querySelectorAll('.line-addon').forEach(el => el.onchange = () => { draft.items[el.dataset.idx].AddOn_Snapshot = el.value; renderLines(); });
      box.querySelectorAll('.line-berat').forEach(el => el.onchange = () => { draft.items[el.dataset.idx].Berat_Snapshot = Number(el.value) || 0; renderLines(); });
      box.querySelectorAll('.line-disc-chk').forEach(el => el.onchange = () => { draft.items[el.dataset.idx].Fee_Diskon = el.checked ? 'Ya' : 'Tidak'; renderLines(); });
      box.querySelectorAll('.line-fee-manual').forEach(el => el.onchange = () => { draft.items[el.dataset.idx].Fee_Final = Math.max(0, Number(el.value) || 0); renderLines(); });
    }
    renderLines();

    document.getElementById('btnAddFromCatalog').onclick = () => {
      const id = selectedCatalogItemId;
      if (!id) {
        window.UI.toast('Pilih barang dari dropdown katalog terlebih dahulu', 'warn');
        openCatalogCombo();
        return;
      }
      const item = window.appState.items.find(x => x.ID_Item === id);
      if (!item) return;
      if (item.Status !== 'Available') window.UI.toast(`Peringatan: "${item.Nama}" berstatus Tidak Available!`, 'warn');
      draft.items.push({
        ID_Item: item.ID_Item, Nama_Snapshot: item.Nama, Qty: 1, Harga_Satuan: Number(item.Harga_Satuan) || 0,
        Berat_Snapshot: Number(item.Berat_gram) || 0, AddOn_Snapshot: item.Tipe_AddOn || '', Fee_Diskon: 'Tidak', Fee_Final: 0
      });
      renderLines();
      fillCatalogSelect();
    };
    document.getElementById('btnAddManualLine').onclick = () => {
      draft.items.push({ ID_Item: 'MANUAL', Nama_Snapshot: 'Barang Titipan Manual', Qty: 1, Harga_Satuan: 100000, Berat_Snapshot: 100, AddOn_Snapshot: '', Fee_Diskon: 'Tidak', Fee_Final: 0 });
      renderLines();
    };
    document.getElementById('btnQuickNewMbr').onclick = () => {
      openMemberModal(null, (created) => {
        draft.ID_Member = created.ID_Member;
        document.getElementById('ofMember').innerHTML = window.UI.sortDesc(window.appState.members).map(m => `<option value="${window.UI.esc(m.ID_Member)}" ${draft.ID_Member === m.ID_Member ? 'selected' : ''}>${window.UI.esc(m.Nama)}</option>`).join('');
      });
    };

    document.getElementById('btnSubmitOrder').onclick = async () => {
      if (!draft.items.length) return window.UI.toast('Tambahkan minimal 1 barang', 'err');
      const btn = document.getElementById('btnSubmitOrder');
      btn.disabled = true; btn.textContent = 'Menyimpan...';

      const payload = {
        ID_Order: draft.ID_Order || '',
        ID_Event: document.getElementById('ofEvent').value,
        ID_Member: document.getElementById('ofMember').value,
        Status_Bayar: document.getElementById('ofPay').value,
        Metode_Kirim: document.getElementById('ofMethod').value,
        Ekspedisi: document.getElementById('ofExp').value.trim(),
        No_Resi: document.getElementById('ofResi').value.trim(),
        Catatan: document.getElementById('ofNote').value.trim(),
        QR_Code_URL: document.getElementById('ofQrUrl').value.trim(),
        items: draft.items
      };

      try {
        if (window.API.isDemoMode()) {
          const oid = payload.ID_Order || ('ORD-' + Date.now().toString().slice(-5));
          const totH = draft.items.reduce((s, i) => s + i.Harga_Satuan * i.Qty, 0);
          const totF = draft.items.reduce((s, i) => s + i.Fee_Final, 0);
          const ordRec = Object.assign({ Status_Kirim: 'Belum dikirim', Tgl_Bayar: payload.Status_Bayar === 'Lunas' ? new Date().toISOString().slice(0, 16) : '', Link_Bukti: '', Created_At: (existing && existing.Created_At) || new Date().toISOString() }, payload, { ID_Order: oid, Total_Harga: totH, Total_Fee: totF, Total_Bayar: totH + totF });
          const idx = window.appState.orders.findIndex(x => x.ID_Order === oid);
          if (idx >= 0) window.appState.orders[idx] = ordRec; else window.appState.orders.unshift(ordRec);
          window.appState.orderItems = window.appState.orderItems.filter(x => x.ID_Order !== oid).concat(draft.items.map((x, i) => Object.assign({}, x, { ID_Order: oid, ID_OrderItem: x.ID_OrderItem || ('OI-' + Date.now() + i) })));
          window.Store.persistLocal();
          window.UI.toast('Pesanan disimpan (Mode Lokal)');
        } else {
          const res = await window.API.post('saveOrder', payload);
          const { order, orderItems } = res.data;
          const idx = window.appState.orders.findIndex(x => x.ID_Order === order.ID_Order);
          if (idx >= 0) window.appState.orders[idx] = order; else window.appState.orders.unshift(order);
          window.appState.orderItems = window.appState.orderItems.filter(x => x.ID_Order !== order.ID_Order).concat(orderItems);
          window.Store.persistLocal();
          window.UI.toast(res.message);
        }
        pgState.orders = 1;
        window.location.hash = '#orders';
      } catch (err) {
        window.UI.toast('Gagal menyimpan: ' + err.message, 'err');
        btn.disabled = false; btn.textContent = 'Simpan Pesanan';
      }
    };
  }

  // ==========================================================================
  // 7. REKAP PEMBAYARAN (PAGINATION + DESC)
  // ==========================================================================
  function renderPayments() {
    const main = document.getElementById('adminMain');
    const orders = eventOrders();
    const totalTertagih = orders.reduce((s, o) => s + Number(o.Total_Bayar || 0), 0);
    const lunasOrders = orders.filter(o => o.Status_Bayar === 'Lunas');
    const totalTerbayar = lunasOrders.reduce((s, o) => s + Number(o.Total_Bayar || 0), 0);
    const paged = window.UI.paginate(orders, pgState.payments, 10);
    pgState.payments = paged.page;

    main.innerHTML = `
      <div class="page-head">
        <div><h1 class="h-serif">Rekap Pembayaran Jastip</h1><p>Tandai lunas instan (diurutkan terbaru) dengan atau tanpa bukti transfer.</p></div>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Total Tertagih</div><div class="kpi-val tabular">${window.UI.rp(totalTertagih)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Terbayar</div><div class="kpi-val tabular" style="color:var(--st-ok-tx);">${window.UI.rp(totalTerbayar)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Sisa Belum Lunas</div><div class="kpi-val tabular" style="color:var(--st-warn-tx);">${window.UI.rp(totalTertagih - totalTerbayar)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Lunas / Belum</div><div class="kpi-val tabular">${lunasOrders.length} / ${orders.length - lunasOrders.length}</div></div>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Pesanan &amp; Member</th><th>Total Bayar</th><th>Status</th><th>Tgl Bayar</th><th>Bukti</th><th>Aksi</th></tr></thead>
            <tbody>
              ${paged.items.length ? paged.items.map(o => {
                const m = memberById(o.ID_Member);
                return `<tr>
                  <td><strong>${window.UI.esc(m.Nama)}</strong><div class="field-hint">${window.UI.esc(o.ID_Order)}</div></td>
                  <td class="tabular"><strong>${window.UI.rp(o.Total_Bayar)}</strong></td>
                  <td>${window.UI.statusBadge(o.Status_Bayar)}</td>
                  <td>${window.UI.esc(o.Tgl_Bayar || '-')}</td>
                  <td>${o.Link_Bukti ? `<a href="${window.UI.esc(o.Link_Bukti)}" target="_blank" rel="noopener" style="color:var(--primary);font-weight:600;">Lihat Bukti</a>` : '-'}</td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn ${o.Status_Bayar === 'Lunas' ? 'btn-light' : 'btn-primary'} btn-xs btn-toggle-pay" data-id="${window.UI.esc(o.ID_Order)}">
                      ${o.Status_Bayar === 'Lunas' ? 'Ubah ke Belum' : 'Tandai Lunas'}
                    </button>
                    <label class="btn btn-secondary btn-xs" style="cursor:pointer;">Bukti<input type="file" id="inBukti_${window.UI.esc(o.ID_Order)}" name="inBukti_${window.UI.esc(o.ID_Order)}" class="in-bukti" data-id="${window.UI.esc(o.ID_Order)}" accept="image/*" hidden /></label>
                  </td>
                </tr>`;
              }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada data pembayaran.</td></tr>'}
            </tbody>
          </table>
        </div>
        <div id="payPg"></div>
      </div>
    `;

    const pgBox = document.getElementById('payPg');
    pgBox.innerHTML = window.UI.paginationHtml(paged, 'pembayaran', 'payments');
    window.UI.bindPagination(pgBox, p => { pgState.payments = p; renderPayments(); });

    main.querySelectorAll('.btn-toggle-pay').forEach(b => {
      b.onclick = () => {
        const o = window.appState.orders.find(x => x.ID_Order === b.dataset.id);
        if (!o) return;
        const snapOrders = window.UI.clone(window.appState.orders);
        o.Status_Bayar = o.Status_Bayar === 'Lunas' ? 'Belum' : 'Lunas';
        o.Tgl_Bayar = o.Status_Bayar === 'Lunas' ? new Date().toLocaleString('id-ID') : '';
        window.Store.persistLocal();
        renderPayments();
        window.UI.toast(`${o.ID_Order} → ${o.Status_Bayar}`);
        window.API.post('updatePayment', { ID_Order: o.ID_Order, Status_Bayar: o.Status_Bayar, Tgl_Bayar: o.Tgl_Bayar }).catch(err => {
          window.appState.orders = snapOrders;
          window.Store.persistLocal();
          renderPayments();
          window.UI.toast('Status bayar dikembalikan (gagal sync server): ' + err.message, 'err');
        });
      };
    });

    main.querySelectorAll('.in-bukti').forEach(inp => {
      inp.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        window.UI.toast('Mengunggah bukti transfer...', 'warn');
        try {
          const comp = await window.API.compressImage(file);
          let url = comp.base64;
          if (!window.API.isDemoMode()) {
            const up = await window.API.post('uploadImage', { base64: comp.base64, mimeType: comp.mimeType, fileName: 'bukti_' + inp.dataset.id + '.jpg', folderType: 'bukti' });
            url = up.data.url;
          }
          const o = window.appState.orders.find(x => x.ID_Order === inp.dataset.id);
          o.Link_Bukti = url; o.Status_Bayar = 'Lunas'; o.Tgl_Bayar = new Date().toLocaleString('id-ID');
          window.Store.persistLocal();
          renderPayments();
          window.UI.toast('Bukti terunggah & status Lunas');
          await window.API.post('updatePayment', { ID_Order: o.ID_Order, Status_Bayar: 'Lunas', Tgl_Bayar: o.Tgl_Bayar, Link_Bukti: url });
        } catch (err) { window.UI.toast(err.message, 'err'); }
      };
    });
  }

  // ==========================================================================
  // 8. REKAP PENGIRIMAN (PAGINATION + DESC)
  // ==========================================================================
  function renderShipping() {
    const main = document.getElementById('adminMain');
    const orders = eventOrders();
    main.innerHTML = `
      <div class="page-head">
        <div><h1 class="h-serif">Rekap Pengiriman &amp; Logistik</h1><p>Filter COD/Ekspedisi (diurutkan terbaru) dan perbarui nomor resi dengan cepat.</p></div>
      </div>
      <div class="card">
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <select id="shMethodF" name="shMethodF" aria-label="Filter metode pengiriman" class="select" style="width:auto;min-height:38px;"><option value="Semua">Metode: Semua</option><option value="COD">COD</option><option value="Ekspedisi">Ekspedisi</option></select>
          <select id="shStatusF" name="shStatusF" aria-label="Filter status pengiriman" class="select" style="width:auto;min-height:38px;"><option value="Semua">Status: Semua</option><option value="Belum dikirim">Belum dikirim</option><option value="Dikirim">Dikirim/Diserahkan</option><option value="Selesai">Selesai</option></select>
        </div>
        <div class="table-wrap" id="shipTableWrap"></div>
        <div id="shipPg"></div>
      </div>
    `;

    function draw() {
      const mf = document.getElementById('shMethodF').value;
      const sf = document.getElementById('shStatusF').value;
      const list = orders.filter(o => (mf === 'Semua' || o.Metode_Kirim === mf) && (sf === 'Semua' || o.Status_Kirim === sf));
      const paged = window.UI.paginate(list, pgState.shipping, 10);
      pgState.shipping = paged.page;

      document.getElementById('shipTableWrap').innerHTML = `
        <table class="table">
          <thead><tr><th>Member &amp; Alamat</th><th>Metode</th><th>Ekspedisi &amp; Resi</th><th>Status Kirim</th><th>Aksi</th></tr></thead>
          <tbody>
            ${paged.items.length ? paged.items.map(o => {
              const m = memberById(o.ID_Member);
              return `<tr>
                <td><strong>${window.UI.esc(m.Nama)}</strong> (${window.UI.esc(o.ID_Order)})<div class="field-hint">${window.UI.esc(m.Alamat || '-')}</div></td>
                <td><span class="badge badge-act">${window.UI.esc(o.Metode_Kirim)}</span></td>
                <td>${window.UI.esc(o.Ekspedisi || '-')}<div class="field-hint">${window.UI.esc(o.No_Resi || '-')}</div></td>
                <td>${window.UI.statusBadge(o.Status_Kirim)}</td>
                <td><button type="button" class="btn btn-light btn-xs btn-edit-ship" data-id="${window.UI.esc(o.ID_Order)}">Update Resi / Status</button></td>
              </tr>`;
            }).join('') : '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada data pengiriman.</td></tr>'}
          </tbody>
        </table>
      `;
      const pgBox = document.getElementById('shipPg');
      pgBox.innerHTML = window.UI.paginationHtml(paged, 'pengiriman', 'shipping');
      window.UI.bindPagination(pgBox, p => { pgState.shipping = p; draw(); });

      document.querySelectorAll('.btn-edit-ship').forEach(b => {
        b.onclick = () => {
          const o = window.appState.orders.find(x => x.ID_Order === b.dataset.id);
          window.UI.openModal(
            `Pengiriman ${o.ID_Order}`,
            `<form id="shipModalForm" class="form-grid">
              <div><label class="field-label" for="shipModalMethod">Metode Kirim</label>
                <select id="shipModalMethod" name="Metode_Kirim" class="select"><option value="Ekspedisi" ${o.Metode_Kirim === 'Ekspedisi' ? 'selected' : ''}>Ekspedisi</option><option value="COD" ${o.Metode_Kirim === 'COD' ? 'selected' : ''}>COD</option></select>
              </div>
              <div><label class="field-label" for="shipModalStatus">Status Kirim</label>
                <select id="shipModalStatus" name="Status_Kirim" class="select">
                  <option value="Belum dikirim" ${o.Status_Kirim === 'Belum dikirim' ? 'selected' : ''}>Belum dikirim</option>
                  <option value="Dikirim" ${o.Status_Kirim === 'Dikirim' ? 'selected' : ''}>Dikirim/Diserahkan</option>
                  <option value="Selesai" ${o.Status_Kirim === 'Selesai' ? 'selected' : ''}>Selesai</option>
                </select>
              </div>
              <div><label class="field-label" for="shipModalExp">Ekspedisi</label><input id="shipModalExp" name="Ekspedisi" class="input" value="${window.UI.esc(o.Ekspedisi || '')}" /></div>
              <div><label class="field-label" for="shipModalResi">Nomor Resi</label><input id="shipModalResi" name="No_Resi" class="input" value="${window.UI.esc(o.No_Resi || '')}" /></div>
            </form>`,
            `<button type="button" class="btn btn-ghost btn-sm" data-close-modal="1">Batal</button>
             <button type="button" class="btn btn-hero btn-sm" id="btnSaveShipModal">Simpan</button>`
          );
          document.getElementById('btnSaveShipModal').onclick = () => {
            const snapOrders = window.UI.clone(window.appState.orders);
            const fd = Object.fromEntries(new FormData(document.getElementById('shipModalForm')));
            Object.assign(o, fd);
            window.Store.persistLocal();
            window.UI.closeModal();
            renderShipping();
            window.UI.toast('Pengiriman diperbarui');
            window.API.post('updateShipping', Object.assign({ ID_Order: o.ID_Order }, fd)).catch(err => {
              window.appState.orders = snapOrders;
              window.Store.persistLocal();
              renderShipping();
              window.UI.toast('Update pengiriman dibatalkan (gagal sync server): ' + err.message, 'err');
            });
          };
        };
      });
    }
    draw();
    document.getElementById('shMethodF').onchange = () => { pgState.shipping = 1; draw(); };
    document.getElementById('shStatusF').onchange = () => { pgState.shipping = 1; draw(); };
  }

  // ==========================================================================
  // 9. NOTA & INVOICE (SEARCHABLE ORDER DROPDOWN + UNDUH GAMBAR + CETAK)
  // ==========================================================================
  function renderInvoices(preselectId) {
    const main = document.getElementById('adminMain');
    const orders = eventOrders();
    let selId = preselectId || (orders[0] && orders[0].ID_Order) || '';

    function formatOrderChoiceLabel(o) {
      if (!o) return '-- Pilih pesanan --';
      return `${o.ID_Order} — ${memberById(o.ID_Member).Nama} (${window.UI.rp(o.Total_Bayar)})`;
    }

    const initialOrder = orders.find(o => o.ID_Order === selId) || orders[0] || null;
    selId = initialOrder ? initialOrder.ID_Order : '';

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">Nota &amp; Invoice Jastip</h1>
          <p>Salin teks WhatsApp, unduh <strong>Gambar</strong>, atau <strong>Cetak</strong> dengan format seragam sesuai pratinjau.</p>
        </div>
        <div class="cat-combo inv-order-combo" id="invOrderCombo">
          <button type="button" class="cat-combo-trigger" id="invOrderTrigger" aria-haspopup="listbox" aria-expanded="false" aria-label="Pilih pesanan untuk nota">
            <span class="cat-combo-label ${initialOrder ? '' : 'placeholder'}" id="invOrderLabel">${window.UI.esc(formatOrderChoiceLabel(initialOrder))}</span>
            <svg class="cat-combo-caret" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="cat-combo-panel hidden" id="invOrderPanel" role="listbox">
            <div class="cat-combo-search-wrap">
              <input type="search" id="invOrderSearch" name="invOrderSearch" aria-label="Cari nomor pesanan, nama member, atau Instagram" class="cat-combo-search" placeholder="Cari ID pesanan, nama member, @ig, status..." autocomplete="off" />
              <div class="cat-combo-meta" id="invOrderMeta"></div>
            </div>
            <div class="cat-combo-list" id="invOrderList"></div>
          </div>
        </div>
      </div>
      <div id="invoiceContentArea"></div>
    `;

    const invComboWrap = document.getElementById('invOrderCombo');
    const invComboTrigger = document.getElementById('invOrderTrigger');
    const invComboLabel = document.getElementById('invOrderLabel');
    const invComboPanel = document.getElementById('invOrderPanel');
    const invComboSearch = document.getElementById('invOrderSearch');
    const invComboList = document.getElementById('invOrderList');
    const invComboMeta = document.getElementById('invOrderMeta');

    function closeInvCombo() {
      invComboWrap.classList.remove('open');
      invComboPanel.classList.add('hidden');
      invComboTrigger.setAttribute('aria-expanded', 'false');
    }

    function openInvCombo() {
      invComboWrap.classList.add('open');
      invComboPanel.classList.remove('hidden');
      invComboTrigger.setAttribute('aria-expanded', 'true');
      renderInvOrderOptions();
      setTimeout(() => invComboSearch.focus(), 10);
    }

    function renderInvOrderOptions() {
      const q = (invComboSearch.value || '').trim().toLowerCase();
      const filtered = orders.filter(o => {
        if (!q) return true;
        const m = memberById(o.ID_Member);
        return String(o.ID_Order || '').toLowerCase().includes(q)
          || String(m.Nama || '').toLowerCase().includes(q)
          || String(m.Instagram || '').toLowerCase().includes(q)
          || String(m.No_WhatsApp || '').toLowerCase().includes(q)
          || String(o.Status_Bayar || '').toLowerCase().includes(q);
      });

      invComboMeta.textContent = q
        ? `Ditemukan ${filtered.length} dari ${orders.length} pesanan`
        : `${orders.length} pesanan tersedia pada event ini`;

      if (!filtered.length) {
        invComboList.innerHTML = `<div style="padding:18px 12px;text-align:center;font-size:13px;color:var(--text-muted);">Pesanan tidak ditemukan. Coba kata kunci lain.</div>`;
        return;
      }

      invComboList.innerHTML = filtered.map(o => {
        const m = memberById(o.ID_Member);
        const isSel = o.ID_Order === selId;
        const contact = [m.Instagram, m.No_WhatsApp].filter(Boolean).join(' • ');
        return `
          <button type="button" class="cat-combo-opt ${isSel ? 'selected' : ''}" data-id="${window.UI.esc(o.ID_Order)}" role="option" aria-selected="${isSel}">
            <div class="cat-combo-opt-info">
              <div class="cat-combo-opt-name">${window.UI.esc(m.Nama)}</div>
              <div class="cat-combo-opt-sub">${window.UI.esc(o.ID_Order)}${contact ? ' &bull; ' + window.UI.esc(contact) : ''}</div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;">
              <div class="cat-combo-opt-price tabular">${window.UI.rp(o.Total_Bayar)}</div>
              ${window.UI.statusBadge(o.Status_Bayar)}
            </div>
          </button>
        `;
      }).join('');

      invComboList.querySelectorAll('.cat-combo-opt').forEach(opt => {
        opt.onclick = () => {
          const chosen = orders.find(x => x.ID_Order === opt.dataset.id);
          if (!chosen) return;
          selId = chosen.ID_Order;
          invComboLabel.textContent = formatOrderChoiceLabel(chosen);
          invComboLabel.classList.remove('placeholder');
          closeInvCombo();
          drawInvoice(selId);
        };
      });
    }

    invComboTrigger.onclick = (e) => {
      e.stopPropagation();
      if (invComboPanel.classList.contains('hidden')) openInvCombo();
      else closeInvCombo();
    };
    invComboPanel.onclick = (e) => e.stopPropagation();
    invComboSearch.oninput = window.UI.debounce(renderInvOrderOptions, 100);

    const outsideInvClick = (e) => {
      if (!document.body.contains(invComboWrap)) {
        document.removeEventListener('click', outsideInvClick);
        return;
      }
      if (!invComboWrap.contains(e.target)) closeInvCombo();
    };
    document.addEventListener('click', outsideInvClick);

    async function drawInvoice(id) {
      const area = document.getElementById('invoiceContentArea');
      const o = window.appState.orders.find(x => x.ID_Order === id);
      if (!o) { area.innerHTML = '<div class="card"><p class="text-sec">Pilih pesanan untuk melihat nota.</p></div>'; return; }
      const m = memberById(o.ID_Member);
      const ev = eventById(o.ID_Event);
      const items = window.appState.orderItems.filter(oi => oi.ID_Order === o.ID_Order);
      const waText = window.Store.renderWhatsAppInvoice(o.ID_Order);
      const st = window.appState.settings || {};

      // Prioritas QR: QR khusus pesanan -> fallback ke QRIS standar Pengaturan
      const rawQrUrl = o.QR_Code_URL || st.QRIS_URL || '';
      const resolvedQrUrl = rawQrUrl ? window.UI.imgUrl(rawQrUrl) : '';
      const qrLabel = o.QR_Code_URL ? 'QR Pembayaran Khusus' : 'QRIS Pembayaran';
      const memberContact = [m.Instagram, m.No_WhatsApp].filter(Boolean).join(' • ');

      area.innerHTML = `
        <div class="two-col-eq">
          <div class="card no-print">
            <h3 class="h-serif" style="font-size:18px;margin-bottom:10px;">Pratinjau Teks WhatsApp</h3>
            <div class="wa-preview"><div class="wa-bubble" id="waBubbleText">${window.UI.esc(waText)}</div></div>
            <div class="inv-actions-row">
              <button type="button" class="btn btn-primary btn-sm" id="btnCopyWa">Salin Teks WhatsApp</button>
              <a href="${window.UI.waLink(m.No_WhatsApp, waText)}" target="_blank" rel="noopener" class="btn btn-wa btn-sm">Buka WhatsApp</a>
              <a href="#order-form?id=${encodeURIComponent(o.ID_Order)}" class="btn btn-light btn-sm">Atur QR Pesanan</a>
            </div>
          </div>

          <div class="card invoice-print-host">
            <div class="inv-toolbar-head no-print">
              <h3 class="h-serif" style="font-size:18px;">Pratinjau Faktur (Gold Theme)</h3>
              <div class="inv-actions-row" style="margin-top:0;">
                <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadPng">Unduh Gambar</button>
                <button type="button" class="btn btn-hero btn-sm" id="btnPrintInvoice">Cetak</button>
              </div>
            </div>

            <div class="inv-preview-viewport">
              <div class="invoice-paper inv-paper-fixed" id="invoicePaperCapture">
                <div class="inv-head-row">
                  <div style="min-width:0;">
                    <div class="brand-script inv-brand-title">${window.UI.esc(st.Nama_Toko)}</div>
                    <div class="field-hint">${window.UI.esc(st.Tagline)}</div>
                  </div>
                  <div class="inv-head-right">
                    <strong style="color:var(--primary);">NOTA JASTIP</strong>
                    <div class="field-hint">${window.UI.esc(o.ID_Order)}</div>
                    <div style="margin-top:4px;">${window.UI.statusBadge(o.Status_Bayar)}</div>
                  </div>
                </div>

                <div class="inv-meta-row">
                  <div style="min-width:0;">
                    <div class="field-hint" style="margin-top:0;">Kepada:</div>
                    <strong>${window.UI.esc(m.Nama)}</strong>
                    ${memberContact ? `<div class="inv-meta-sub">${window.UI.esc(memberContact)}</div>` : ''}
                  </div>
                  <div class="inv-meta-right">
                    <div class="field-hint" style="margin-top:0;">Event:</div>
                    <strong>${window.UI.esc(ev.Nama_Event)}</strong>
                    <div class="inv-meta-sub">${window.UI.esc(o.Metode_Kirim)}${o.Ekspedisi ? ' (' + window.UI.esc(o.Ekspedisi) + ')' : ''}</div>
                    ${o.No_Resi ? `<div class="inv-meta-sub">Resi: ${window.UI.esc(o.No_Resi)}</div>` : ''}
                  </div>
                </div>

                <table class="table inv-table">
                  <thead>
                    <tr>
                      <th>Barang</th>
                      <th style="text-align:center;">Qty</th>
                      <th style="text-align:right;">Harga</th>
                      <th style="text-align:right;">Fee</th>
                      <th style="text-align:right;">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items.map(it => `<tr>
                      <td><strong>${window.UI.esc(it.Nama_Snapshot)}</strong>${it.Fee_Diskon === 'Ya' ? `<div class="field-hint" style="color:var(--primary);">Fee diskon dari ${window.UI.rp(it.Fee_Hitung)}</div>` : ''}</td>
                      <td style="text-align:center;white-space:nowrap;">${Number(it.Qty) || 1}x</td>
                      <td class="tabular" style="text-align:right;white-space:nowrap;">${window.UI.rp((Number(it.Harga_Satuan) || 0) * (Number(it.Qty) || 1))}</td>
                      <td class="tabular" style="text-align:right;white-space:nowrap;">${window.UI.rp(it.Fee_Final)}</td>
                      <td class="tabular" style="text-align:right;white-space:nowrap;"><strong>${window.UI.rp(it.Subtotal)}</strong></td>
                    </tr>`).join('')}
                  </tbody>
                </table>

                <div class="inv-summary-box">
                  <div class="inv-sum-row"><span>Total Barang</span><span class="tabular">${window.UI.rp(o.Total_Harga)}</span></div>
                  <div class="inv-sum-row"><span>Total Fee Jastip</span><span class="tabular">${window.UI.rp(o.Total_Fee)}</span></div>
                  <div class="inv-sum-total"><span>TOTAL BAYAR</span><span class="tabular">${window.UI.rp(o.Total_Bayar)}</span></div>
                </div>

                <div class="invoice-pay-qr">
                  <div class="inv-pay-info">
                    <strong style="color:var(--primary-dark);display:block;margin-bottom:4px;">Pembayaran via Transfer / QRIS:</strong>
                    ${window.UI.esc(st.Rekening_Info)}
                  </div>
                  ${resolvedQrUrl ? `
                    <div class="invoice-qr-box">
                      <img id="invoiceQrImg" src="${window.UI.esc(resolvedQrUrl)}" alt="${window.UI.esc(qrLabel)}" referrerpolicy="no-referrer" />
                      <div class="invoice-qr-label">${window.UI.esc(qrLabel)}</div>
                    </div>
                  ` : `
                    <div class="field-hint no-export no-print" style="max-width:150px;text-align:center;">Belum ada QR. Tambah di Edit Pesanan atau QRIS Standar di Pengaturan.</div>
                  `}
                </div>

                <div class="inv-footer-note">
                  ${window.UI.esc(st.Teks_Penutup)}
                </div>
              </div>
            </div>
            <div class="inv-scroll-hint mobile-only no-print">Geser ke kanan/bawah untuk melihat seluruh pratinjau faktur.</div>
          </div>
        </div>
      `;

      // Pre-resolve QR image sebagai data URI via Apps Script (bebas CORS untuk preview, Unduh Gambar & Cetak)
      if (rawQrUrl) {
        window.API.resolveSafeDataUri(rawQrUrl).then(safeUri => {
          const img = document.getElementById('invoiceQrImg');
          if (img && safeUri && safeUri.startsWith('data:image/')) img.src = safeUri;
        });
      }

      document.getElementById('btnCopyWa').onclick = () => {
        navigator.clipboard.writeText(waText).then(() => window.UI.toast('Teks WhatsApp disalin!'));
      };
      const printBtn = document.getElementById('btnPrintInvoice');
      if (printBtn) printBtn.onclick = () => window.print();

      document.getElementById('btnDownloadPng').onclick = async () => {
        if (!window.html2canvas) return window.UI.toast('Library gambar sedang dimuat, coba sebentar lagi...', 'warn');
        const btn = document.getElementById('btnDownloadPng');
        btn.disabled = true; btn.textContent = 'Membuat Gambar...';
        let host = null;
        try {
          if (rawQrUrl) {
            const img = document.getElementById('invoiceQrImg');
            if (img && !img.src.startsWith('data:image/')) {
              const safeUri = await window.API.resolveSafeDataUri(rawQrUrl);
              if (safeUri) img.src = safeUri;
            }
          }
          // Render salinan offscreen berlebar tetap 680px agar hasil Unduh Gambar dari Mobile & Desktop identik dengan Pratinjau
          const orig = document.getElementById('invoicePaperCapture');
          host = document.createElement('div');
          host.className = 'inv-export-stage';
          const clone = orig.cloneNode(true);
          clone.id = 'invoicePaperExportClone';
          clone.classList.add('inv-export-snapshot');
          clone.querySelectorAll('.no-export').forEach(el => el.remove());
          host.appendChild(clone);
          document.body.appendChild(host);

          const canvas = await window.html2canvas(clone, {
            scale: 2,
            width: 680,
            windowWidth: 1024,
            backgroundColor: '#FFFFFF',
            useCORS: true,
            logging: false
          });
          const link = document.createElement('a');
          link.download = `Nota_${o.ID_Order}_${m.Nama.replace(/[^a-zA-Z0-9]/g, '_')}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
          window.UI.toast('Gambar Nota berhasil diunduh!');
        } catch (err) {
          window.UI.toast('Gagal membuat gambar: ' + err.message, 'err');
        } finally {
          if (host && host.parentNode) host.parentNode.removeChild(host);
          btn.disabled = false; btn.textContent = 'Unduh Gambar';
        }
      };
    }

    drawInvoice(selId);
  }

  // ==========================================================================
  // 10. KELOLA ATURAN FEE + LIVE UJI KALKULATOR FEE
  // ==========================================================================
  function renderFeeRules() {
    const main = document.getElementById('adminMain');
    const rules = window.appState.feeRules;
    const tiers = rules.filter(r => r.Jenis === 'Tier');
    const addons = rules.filter(r => r.Jenis === 'AddOn');

    main.innerHTML = `
      <div class="page-head">
        <div><h1 class="h-serif">Kelola Aturan Fee Jastip</h1><p>Perubahan aturan hanya berlaku untuk pesanan baru — nota lama tetap utuh.</p></div>
        <div class="page-actions">
          <button type="button" class="btn btn-light btn-sm" id="btnResetFee">Reset ke Bawaan</button>
          <button type="button" class="btn btn-hero btn-sm" id="btnSaveFeeAll">Simpan Perubahan</button>
        </div>
      </div>

      <div class="two-col">
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <h3 class="h-serif" style="font-size:18px;margin-bottom:4px;">Tiering Fee Berdasarkan Harga Barang</h3>
            <p class="field-hint" style="margin:0 0 14px;">Atur rentang harga barang (isi <strong>0</strong> pada Max untuk tanpa batas) dan nilai komisi jastip.</p>
            <div class="fee-tier-list">
              <div class="fee-tier-head" aria-hidden="true">
                <span>Label Rentang</span>
                <span>Min (Rp)</span>
                <span>Max (0=&infin;)</span>
                <span>Tipe Fee</span>
                <span>Nilai</span>
              </div>
              ${tiers.map(t => `
                <div class="fee-tier-row">
                  <div class="fee-tier-cell fee-tier-label-cell">
                    <label class="fee-field-label" for="feeLabel_${window.UI.esc(t.ID_Rule)}">Label Rentang Harga</label>
                    <input id="feeLabel_${window.UI.esc(t.ID_Rule)}" name="feeLabel_${window.UI.esc(t.ID_Rule)}" class="input fee-inp" data-id="${window.UI.esc(t.ID_Rule)}" data-f="Label" value="${window.UI.esc(t.Label)}" />
                  </div>
                  <div class="fee-tier-cell">
                    <label class="fee-field-label" for="feeMin_${window.UI.esc(t.ID_Rule)}">Min (Rp)</label>
                    <input type="number" id="feeMin_${window.UI.esc(t.ID_Rule)}" name="feeMin_${window.UI.esc(t.ID_Rule)}" class="input tabular fee-inp" data-id="${window.UI.esc(t.ID_Rule)}" data-f="Min_Harga" value="${Number(t.Min_Harga) || 0}" />
                  </div>
                  <div class="fee-tier-cell">
                    <label class="fee-field-label" for="feeMax_${window.UI.esc(t.ID_Rule)}">Max (0 = &infin;)</label>
                    <input type="number" id="feeMax_${window.UI.esc(t.ID_Rule)}" name="feeMax_${window.UI.esc(t.ID_Rule)}" class="input tabular fee-inp" data-id="${window.UI.esc(t.ID_Rule)}" data-f="Max_Harga" value="${Number(t.Max_Harga) || 0}" />
                  </div>
                  <div class="fee-tier-cell">
                    <label class="fee-field-label" for="feeTipe_${window.UI.esc(t.ID_Rule)}">Tipe Fee</label>
                    <select id="feeTipe_${window.UI.esc(t.ID_Rule)}" name="feeTipe_${window.UI.esc(t.ID_Rule)}" class="select fee-inp" data-id="${window.UI.esc(t.ID_Rule)}" data-f="Tipe_Fee">
                      <option value="Nominal" ${t.Tipe_Fee === 'Nominal' ? 'selected' : ''}>Nominal</option>
                      <option value="Persen" ${t.Tipe_Fee === 'Persen' ? 'selected' : ''}>Persen %</option>
                    </select>
                  </div>
                  <div class="fee-tier-cell">
                    <label class="fee-field-label" for="feeVal_${window.UI.esc(t.ID_Rule)}">Nilai Komisi</label>
                    <input type="number" id="feeVal_${window.UI.esc(t.ID_Rule)}" name="feeVal_${window.UI.esc(t.ID_Rule)}" class="input tabular fee-inp" data-id="${window.UI.esc(t.ID_Rule)}" data-f="Nilai" value="${Number(t.Nilai) || 0}" />
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <h3 class="h-serif" style="font-size:18px;margin-bottom:12px;">Add-on Handling</h3>
            <div class="form-grid">
              ${addons.map(a => `
                <div class="card-ivory" style="padding:14px;border-radius:14px;border:1px solid var(--border);">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <strong>${window.UI.esc(a.Label)}</strong>
                    <label class="switch"><input type="checkbox" id="feeChk_${window.UI.esc(a.ID_Rule)}" name="feeChk_${window.UI.esc(a.ID_Rule)}" aria-label="Aktifkan add-on ${window.UI.esc(a.Label)}" class="fee-chk" data-id="${window.UI.esc(a.ID_Rule)}" ${a.Aktif !== 'Tidak' ? 'checked' : ''} /><span class="slider"></span></label>
                  </div>
                  <input type="number" id="addonVal_${window.UI.esc(a.ID_Rule)}" name="addonVal_${window.UI.esc(a.ID_Rule)}" aria-label="Nilai add-on ${window.UI.esc(a.Label)}" class="input fee-inp" data-id="${window.UI.esc(a.ID_Rule)}" data-f="Nilai" style="min-height:36px;" value="${Number(a.Nilai) || 0}" />
                  <div class="field-hint">${window.UI.esc(a.Keterangan || '')}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="card card-ivory">
          <h3 class="h-serif" style="font-size:19px;margin-bottom:6px;">Uji Kalkulator Fee</h3>
          <p class="field-hint" style="margin-bottom:14px;">Simulasikan harga barang dan add-on secara real-time.</p>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div><label class="field-label" for="calcHarga">Harga Barang (Rp)</label><input id="calcHarga" name="calcHarga" type="number" class="input" value="85000" /></div>
            <div><label class="field-label" for="calcBerat">Berat Barang (gram)</label><input id="calcBerat" name="calcBerat" type="number" class="input" value="250" /></div>
            <div><label class="field-label" for="calcAddon">Add-on</label>
              <select id="calcAddon" name="calcAddon" class="select">
                <option value="">Tanpa Add-on</option>
                <option value="Bundling" selected>Bundling / Big1</option>
                <option value="Flash Sale">Flash Sale</option>
              </select>
            </div>
            <div style="background:var(--primary-grad);color:#fff;border-radius:18px;padding:18px;margin-top:6px;">
              <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;opacity:0.85;">Estimasi Fee Jastip</div>
              <div class="h-serif tabular" style="font-size:32px;color:#fff;margin:4px 0;" id="calcResultFee">Rp13.000</div>
              <div style="font-size:12px;opacity:0.9;" id="calcBreakdown"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    function runCalc() {
      const h = Number(document.getElementById('calcHarga').value) || 0;
      const b = Number(document.getElementById('calcBerat').value) || 0;
      const a = document.getElementById('calcAddon').value;
      const r = window.Store.computeUnitFee(h, b, a);
      document.getElementById('calcResultFee').textContent = window.UI.rp(r.totalUnitFee);
      document.getElementById('calcBreakdown').textContent = `Base Fee ${window.UI.rp(r.baseFee)} + Add-on ${window.UI.rp(r.addOnFee)} | Total Bayar: ${window.UI.rp(h + r.totalUnitFee)}`;
    }
    runCalc();
    ['calcHarga', 'calcBerat', 'calcAddon'].forEach(id => document.getElementById(id).oninput = runCalc);

    main.querySelectorAll('.fee-inp').forEach(el => {
      el.oninput = () => {
        const rule = window.appState.feeRules.find(r => r.ID_Rule === el.dataset.id);
        if (rule) { rule[el.dataset.f] = el.type === 'number' ? Number(el.value) : el.value; runCalc(); }
      };
    });
    main.querySelectorAll('.fee-chk').forEach(el => {
      el.onchange = () => {
        const rule = window.appState.feeRules.find(r => r.ID_Rule === el.dataset.id);
        if (rule) { rule.Aktif = el.checked ? 'Ya' : 'Tidak'; runCalc(); }
      };
    });

    const origFeeRulesSnap = window.UI.clone(window.appState.feeRules);
    document.getElementById('btnSaveFeeAll').onclick = () => {
      window.Store.persistLocal();
      window.UI.toast('Aturan fee disimpan');
      window.API.post('saveFeeRules', { rules: window.appState.feeRules }).catch(err => {
        window.appState.feeRules = window.UI.clone(origFeeRulesSnap);
        window.Store.persistLocal();
        renderFeeRules();
        window.UI.toast('Aturan fee dikembalikan (gagal sync server): ' + err.message, 'err');
      });
    };
    document.getElementById('btnResetFee').onclick = async () => {
      if (!confirm('Kembalikan semua aturan fee ke nilai bawaan PRD?')) return;
      if (!window.API.isDemoMode()) {
        const res = await window.API.post('resetFeeRules', {});
        window.appState.feeRules = res.data;
      }
      window.Store.persistLocal();
      renderFeeRules();
      window.UI.toast('Aturan fee dikembalikan ke bawaan');
    };
  }

  // ==========================================================================
  // 11. KELOLA TEMPLATE NOTA WHATSAPP
  // ==========================================================================
  function renderTemplateNota() {
    const main = document.getElementById('adminMain');
    const st = window.appState.settings;
    const sampleOrder = window.appState.orders[0];
    const vars = ['{Nama Event}', '{Nama Member}', '{Daftar Pesanan}', '{Total}', '{Info Pembayaran}'];

    main.innerHTML = `
      <div class="page-head">
        <div><h1 class="h-serif">Kelola Template Nota WhatsApp</h1><p>Edit teks nota memakai kode isian dinamis dan lihat pratinjau langsung.</p></div>
        <div class="page-actions">
          <button type="button" class="btn btn-light btn-sm" id="btnResetTpl">Kembalikan ke Bawaan</button>
          <button type="button" class="btn btn-hero btn-sm" id="btnSaveTpl">Simpan Template</button>
        </div>
      </div>

      <div class="two-col-eq">
        <div class="card">
          <label class="field-label" for="tplTextarea">Klik chip untuk menyisipkan kode isian:</label>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${vars.map(v => `<button type="button" class="chip-var" data-v="${v}">${v}</button>`).join('')}
          </div>
          <textarea id="tplTextarea" name="tplTextarea" class="textarea" style="min-height:320px;font-family:monospace;font-size:13px;">${window.UI.esc(st.Template_WA || window.Store.DEFAULT_TEMPLATE_WA)}</textarea>
        </div>
        <div class="card">
          <h3 class="h-serif" style="font-size:18px;margin-bottom:10px;">Pratinjau Langsung WhatsApp</h3>
          <div class="wa-preview"><div class="wa-bubble" id="tplPreviewBubble"></div></div>
        </div>
      </div>
    `;

    const ta = document.getElementById('tplTextarea');
    function updatePreview() {
      const txt = sampleOrder ? window.Store.renderWhatsAppInvoice(sampleOrder.ID_Order, ta.value) : ta.value;
      document.getElementById('tplPreviewBubble').textContent = txt;
    }
    updatePreview();
    ta.oninput = updatePreview;

    main.querySelectorAll('.chip-var').forEach(c => {
      c.onclick = () => {
        const start = ta.selectionStart || ta.value.length;
        ta.value = ta.value.slice(0, start) + c.dataset.v + ta.value.slice(ta.selectionEnd || start);
        updatePreview();
      };
    });

    document.getElementById('btnResetTpl').onclick = () => {
      ta.value = window.Store.DEFAULT_TEMPLATE_WA;
      updatePreview();
      window.UI.toast('Template dikembalikan ke bawaan (klik Simpan untuk menerapkan)');
    };

    document.getElementById('btnSaveTpl').onclick = () => {
      const prevTpl = window.appState.settings.Template_WA;
      window.appState.settings.Template_WA = ta.value;
      window.Store.persistLocal();
      window.UI.toast('Template nota disimpan');
      window.API.post('saveSettings', { Template_WA: ta.value }).catch(err => {
        window.appState.settings.Template_WA = prevTpl;
        window.Store.persistLocal();
        renderTemplateNota();
        window.UI.toast('Template dikembalikan (gagal sync server): ' + err.message, 'err');
      });
    };
  }

  // ==========================================================================
  // 12. PENGATURAN (FAVICON + QRIS STANDAR + ADMIN PAGINATION + MIGRASI)
  // ==========================================================================
  let activeSetTab = 'profil';

  function renderSettings() {
    const main = document.getElementById('adminMain');
    const st = window.appState.settings || {};

    main.innerHTML = `
      <div class="page-head">
        <div><h1 class="h-serif">Pengaturan &amp; Manajemen Admin</h1><p>Kelola profil toko, Favicon/Logo, QRIS standar, tim admin, dan migrasi database.</p></div>
      </div>
      <div class="tab-bar">
        <button type="button" class="tab-pill ${activeSetTab === 'profil' ? 'active' : ''}" data-tab="profil">Profil, Favicon &amp; QRIS</button>
        <button type="button" class="tab-pill ${activeSetTab === 'admins' ? 'active' : ''}" data-tab="admins">Kelola Admin &amp; Sandi</button>
        <button type="button" class="tab-pill ${activeSetTab === 'migrasi' ? 'active' : ''}" data-tab="migrasi">Migrasi Database</button>
      </div>
      <div id="settingsTabBody"></div>
    `;

    main.querySelectorAll('.tab-pill').forEach(p => { p.onclick = () => { activeSetTab = p.dataset.tab; renderSettings(); }; });
    const body = document.getElementById('settingsTabBody');

    if (activeSetTab === 'profil') {
      body.innerHTML = `
        <div class="card">
          <form id="settingsProfilForm" class="form-grid">
            <div><label class="field-label" for="setNamaToko">Nama Toko / Brand</label><input id="setNamaToko" name="Nama_Toko" class="input" value="${window.UI.esc(st.Nama_Toko)}" /></div>
            <div><label class="field-label" for="setTagline">Tagline</label><input id="setTagline" name="Tagline" class="input" value="${window.UI.esc(st.Tagline)}" /></div>
            <div><label class="field-label" for="setInstagram">Instagram</label><input id="setInstagram" name="Instagram" class="input" value="${window.UI.esc(st.Instagram)}" /></div>
            <div><label class="field-label" for="setWhatsApp">WhatsApp Utama</label><input id="setWhatsApp" name="WhatsApp" class="input" value="${window.UI.esc(st.WhatsApp)}" /></div>
            <div class="form-full"><label class="field-label" for="setAlamat">Alamat Hub Pengiriman</label><input id="setAlamat" name="Alamat" class="input" value="${window.UI.esc(st.Alamat)}" /></div>

            <div class="form-full card-ivory" style="padding:14px;border-radius:14px;border:1px solid var(--border);">
              <label class="field-label" for="setFavUrl">Favicon &amp; Logo Website</label>
              <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
                <img id="setFavPreview" class="qr-preview-inline" style="width:52px;height:52px;" src="${window.UI.esc(st.Favicon_URL ? window.UI.imgUrl(st.Favicon_URL) : document.getElementById('appFavicon').href)}" referrerpolicy="no-referrer" alt="Favicon" />
                <div style="flex:1;min-width:200px;">
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <input name="Favicon_URL" id="setFavUrl" class="input" style="flex:1;min-height:38px;" value="${window.UI.esc(st.Favicon_URL || '')}" placeholder="Kosongkan untuk ikon jastip bawaan, atau unggah PNG/JPG..." />
                    <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Unggah Logo<input type="file" id="setFavFile" name="setFavFile" accept="image/*" hidden /></label>
                    <button type="button" class="btn btn-ghost btn-sm" id="btnResetFav">Default</button>
                  </div>
                  <div class="field-hint" id="setFavHint">Tampil sebagai Favicon tab browser dan logo mini di header katalog publik.</div>
                </div>
              </div>
            </div>

            <div class="form-full card-ivory" style="padding:14px;border-radius:14px;border:1px solid var(--border);">
              <label class="field-label" for="setQrisUrl">Gambar QRIS Standar (Fallback Nota &amp; Invoice)</label>
              <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
                <img id="setQrisPreview" class="qr-preview-inline ${st.QRIS_URL ? '' : 'hidden'}" src="${window.UI.esc(window.UI.imgUrl(st.QRIS_URL || ''))}" referrerpolicy="no-referrer" alt="QRIS Standar" />
                <div style="flex:1;min-width:200px;">
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <input name="QRIS_URL" id="setQrisUrl" class="input" style="flex:1;min-height:38px;" value="${window.UI.esc(st.QRIS_URL || '')}" placeholder="Tempel URL gambar QRIS atau unggah file..." />
                    <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Unggah QRIS<input type="file" id="setQrisFile" name="setQrisFile" accept="image/*" hidden /></label>
                    <button type="button" class="btn btn-ghost btn-sm" id="btnClearQris">Hapus</button>
                  </div>
                  <div class="field-hint" id="setQrisHint">Otomatis dilampirkan pada Nota Gambar &amp; Cetak bila pesanan tidak memiliki QR Code khusus.</div>
                </div>
              </div>
            </div>

            <div class="form-full"><label class="field-label" for="setRekening">Info Rekening Bank / E-Wallet / QRIS</label><textarea id="setRekening" name="Rekening_Info" class="textarea">${window.UI.esc(st.Rekening_Info)}</textarea></div>
            <div class="form-full"><label class="field-label" for="setPenutup">Teks Penutup Nota</label><textarea id="setPenutup" name="Teks_Penutup" class="textarea">${window.UI.esc(st.Teks_Penutup)}</textarea></div>
            <div class="form-full"><button type="submit" class="btn btn-hero">Simpan Pengaturan</button></div>
          </form>
        </div>
      `;

      const favUrlEl = document.getElementById('setFavUrl');
      const favPrevEl = document.getElementById('setFavPreview');
      document.getElementById('btnResetFav').onclick = () => { favUrlEl.value = ''; favPrevEl.src = window.App.DEFAULT_FAVICON; };
      favUrlEl.oninput = () => { delete favPrevEl.dataset.imgTry; favPrevEl.src = favUrlEl.value.trim() ? window.UI.imgUrl(favUrlEl.value.trim()) : window.App.DEFAULT_FAVICON; };
      document.getElementById('setFavFile').onchange = async (e) => {
        const file = e.target.files[0]; if (!file) return;
        document.getElementById('setFavHint').textContent = 'Mengunggah logo/favicon...';
        try {
          const comp = await window.API.compressImage(file, 256, 0.9);
          if (window.API.isDemoMode()) favUrlEl.value = comp.base64;
          else {
            const up = await window.API.post('uploadImage', { base64: comp.base64, mimeType: comp.mimeType, fileName: 'favicon_' + Date.now() + '.png', folderType: 'katalog', replaceTempUrl: favUrlEl.dataset.tempUrl || '' });
            favUrlEl.dataset.tempUrl = up.data.url;
            favUrlEl.value = up.data.url;
          }
          delete favPrevEl.dataset.imgTry; favPrevEl.src = window.UI.imgUrl(favUrlEl.value);
          document.getElementById('setFavHint').textContent = 'Logo siap! Klik Simpan Pengaturan untuk menerapkan.';
        } catch (err) { document.getElementById('setFavHint').textContent = 'Gagal unggah: ' + err.message; }
      };

      const qrisUrlEl = document.getElementById('setQrisUrl');
      const qrisPrevEl = document.getElementById('setQrisPreview');
      const syncQris = () => { const v = qrisUrlEl.value.trim(); delete qrisPrevEl.dataset.imgTry; qrisPrevEl.dataset.origSrc = v; qrisPrevEl.src = window.UI.imgUrl(v); qrisPrevEl.classList.toggle('hidden', !v); };
      qrisUrlEl.oninput = syncQris;
      document.getElementById('btnClearQris').onclick = () => { qrisUrlEl.value = ''; syncQris(); };
      document.getElementById('setQrisFile').onchange = async (e) => {
        const file = e.target.files[0]; if (!file) return;
        document.getElementById('setQrisHint').textContent = 'Mengunggah QRIS standar...';
        try {
          const comp = await window.API.compressImage(file, 800, 0.9);
          if (window.API.isDemoMode()) qrisUrlEl.value = comp.base64;
          else {
            const up = await window.API.post('uploadImage', { base64: comp.base64, mimeType: comp.mimeType, fileName: 'qris_standar_' + Date.now() + '.png', folderType: 'katalog', replaceTempUrl: qrisUrlEl.dataset.tempUrl || '' });
            qrisUrlEl.dataset.tempUrl = up.data.url;
            qrisUrlEl.value = up.data.url;
          }
          syncQris();
          document.getElementById('setQrisHint').textContent = 'QRIS siap! Klik Simpan Pengaturan.';
        } catch (err) { document.getElementById('setQrisHint').textContent = 'Gagal unggah: ' + err.message; }
      };

      document.getElementById('settingsProfilForm').onsubmit = (e) => {
        e.preventDefault();
        const snapSettings = window.UI.clone(window.appState.settings);
        const fd = Object.fromEntries(new FormData(e.target));
        Object.assign(window.appState.settings, fd);
        window.Store.persistLocal();
        window.App.applyBranding();
        window.UI.toast('Pengaturan profil, favicon & QRIS disimpan');
        window.API.post('saveSettings', fd).catch(err => {
          window.appState.settings = snapSettings;
          window.Store.persistLocal();
          window.App.applyBranding();
          renderSettings();
          window.UI.toast('Pengaturan dikembalikan (gagal sync server): ' + err.message, 'err');
        });
      };
    } else if (activeSetTab === 'admins') {
      const paged = window.UI.paginate(window.appState.admins || [], pgState.admins, 8);
      pgState.admins = paged.page;
      body.innerHTML = `
        <div class="two-col-eq">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <h3 class="h-serif" style="font-size:18px;">Daftar Akun Admin</h3>
              <button type="button" class="btn btn-primary btn-xs" id="btnAddAdmin">+ Tambah Admin</button>
            </div>
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>Nama &amp; Email</th><th>Status</th><th>Aksi</th></tr></thead>
                <tbody>
                  ${paged.items.map(a => `<tr>
                    <td><strong>${window.UI.esc(a.Nama)}</strong><div class="field-hint">${window.UI.esc(a.Email)}</div></td>
                    <td>${window.UI.statusBadge(a.Status_Aktif)}</td>
                    <td><button type="button" class="btn btn-light btn-xs btn-reset-adm" data-email="${window.UI.esc(a.Email)}">Reset Sandi</button></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
            <div id="adminsPg"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="card">
              <h3 class="h-serif" style="font-size:18px;margin-bottom:12px;">Ganti Kata Sandi Sendiri</h3>
              <form id="changePassForm" style="display:flex;flex-direction:column;gap:12px;">
                <div><label class="field-label" for="chgOldPass">Kata Sandi Lama</label><input id="chgOldPass" name="oldPassword" type="password" autocomplete="current-password" class="input" required /></div>
                <div><label class="field-label" for="chgNewPass">Kata Sandi Baru (min. 8 karakter)</label><input id="chgNewPass" name="newPassword" type="password" autocomplete="new-password" class="input" required minlength="8" /></div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="submit" class="btn btn-hero btn-sm">Perbarui Kata Sandi</button>
                  <button type="button" class="btn btn-light btn-sm" id="btnRevokeOtherSessions">Keluar Semua Perangkat</button>
                </div>
              </form>
            </div>

            <div class="card card-ivory">
              <h3 class="h-serif" style="font-size:17px;margin-bottom:4px;">Proteksi Anti-Bot Login (Cloudflare Turnstile — Opsional)</h3>
              <p class="field-hint" style="margin:0 0 12px;">Proteksi bawaan (Honeypot, Throttling &amp; Lockout) sudah aktif otomatis. Isi kunci Cloudflare Turnstile di bawah bila ingin verifikasi CAPTCHA tambahan (disimpan aman di Script Properties).</p>
              <form id="turnstileConfigForm" style="display:flex;flex-direction:column;gap:10px;">
                <div>
                  <label class="field-label" for="setTurnstileSite">Turnstile Site Key (Publik)</label>
                  <input id="setTurnstileSite" name="TURNSTILE_SITE_KEY" class="input" style="min-height:38px;" value="${window.UI.esc((window.appState.securityConfig && window.appState.securityConfig.turnstileSiteKey) || '')}" placeholder="0x4AAAAAAA..." />
                </div>
                <div>
                  <label class="field-label" for="setTurnstileSecret">Turnstile Secret Key (Rahasia Server)</label>
                  <input id="setTurnstileSecret" name="TURNSTILE_SECRET_KEY" type="password" autocomplete="off" class="input" style="min-height:38px;" placeholder="${window.UI.esc((window.appState.securityConfig && window.appState.securityConfig.turnstileSecretSet) ? ('Tersimpan: ' + window.appState.securityConfig.turnstileSecretMasked + ' (kosongkan jika tidak diubah)') : 'Belum diisi — isi Secret Key dari Cloudflare')}" />
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="submit" class="btn btn-primary btn-sm">Simpan Kunci Turnstile</button>
                  <button type="button" class="btn btn-ghost btn-sm" id="btnDisableTurnstile">Nonaktifkan Turnstile</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      `;
      const pgBox = document.getElementById('adminsPg');
      pgBox.innerHTML = window.UI.paginationHtml(paged, 'admin', 'admins');
      window.UI.bindPagination(pgBox, p => { pgState.admins = p; renderSettings(); });

      document.getElementById('btnAddAdmin').onclick = () => {
        window.UI.openModal('Tambah Admin Baru', `
          <form id="newAdminForm" style="display:flex;flex-direction:column;gap:12px;">
            <div><label class="field-label" for="newAdmNama">Nama</label><input id="newAdmNama" name="Nama" class="input" required /></div>
            <div><label class="field-label" for="newAdmEmail">Email</label><input id="newAdmEmail" name="Email" type="email" autocomplete="email" class="input" required /></div>
            <div><label class="field-label" for="newAdmPass">Kata Sandi Awal</label><input id="newAdmPass" name="NewPassword" type="password" autocomplete="new-password" class="input" required minlength="8" /></div>
          </form>
        `, `<button type="button" class="btn btn-ghost btn-sm" data-close-modal="1">Batal</button><button type="button" class="btn btn-hero btn-sm" id="btnSaveNewAdm">Simpan</button>`);
        document.getElementById('btnSaveNewAdm').onclick = async () => {
          const fd = Object.fromEntries(new FormData(document.getElementById('newAdminForm')));
          try {
            const res = await window.API.post('saveAdmin', fd);
            if (res.data && Array.isArray(res.data)) window.appState.admins = res.data;
            else window.appState.admins.unshift({ Email: fd.Email, Nama: fd.Nama, Status_Aktif: 'Aktif', Role: 'Admin' });
            window.Store.persistLocal();
            window.UI.closeModal();
            pgState.admins = 1;
            renderSettings();
            window.UI.toast('Admin baru ditambahkan');
          } catch (err) { window.UI.toast(err.message, 'err'); }
        };
      };
      body.querySelectorAll('.btn-reset-adm').forEach(b => {
        b.onclick = async () => {
          const np = prompt(`Masukkan kata sandi baru untuk ${b.dataset.email} (min. 8 karakter):`);
          if (!np || np.length < 8) return;
          try { await window.API.post('saveAdmin', { Email: b.dataset.email, NewPassword: np }); window.UI.toast('Kata sandi admin direset'); }
          catch (err) { window.UI.toast(err.message, 'err'); }
        };
      });
      document.getElementById('changePassForm').onsubmit = async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target));
        try {
          const res = await window.API.post('changePassword', fd);
          if (res && res.token) window.API.setToken(res.token);
          window.UI.toast(res.message || 'Kata sandi berhasil diubah');
          e.target.reset();
        } catch (err) { window.UI.toast(err.message, 'err'); }
      };

      document.getElementById('btnRevokeOtherSessions').onclick = async () => {
        if (!confirm('Cabut semua sesi login akun Anda di seluruh perangkat? Anda perlu login ulang setelah ini.')) return;
        try {
          await window.API.post('revokeAllSessions', {});
          window.API.setToken('');
          window.Store.clearAdminSensitiveState();
          window.UI.toast('Semua sesi dicabut. Silakan login kembali.', 'warn');
          window.location.hash = '#login';
        } catch (err) { window.UI.toast(err.message, 'err'); }
      };

      document.getElementById('turnstileConfigForm').onsubmit = async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target));
        const payload = {};
        if (fd.TURNSTILE_SITE_KEY !== undefined) payload.TURNSTILE_SITE_KEY = fd.TURNSTILE_SITE_KEY.trim() || '__HAPUS__';
        if (fd.TURNSTILE_SECRET_KEY && fd.TURNSTILE_SECRET_KEY.trim()) payload.TURNSTILE_SECRET_KEY = fd.TURNSTILE_SECRET_KEY.trim();
        try {
          const res = await window.API.post('saveSecuritySecrets', payload);
          if (res && res.data) {
            window.appState.securityConfig = Object.assign({}, window.appState.securityConfig, res.data);
            window.appState.authConfig = {
              turnstileSiteKey: res.data.turnstileSiteKey || '',
              turnstileEnabled: !!(res.data.turnstileSiteKey && res.data.turnstileSecretSet)
            };
            window.Store.persistLocal();
          }
          window.UI.toast('Konfigurasi Turnstile disimpan aman di Script Properties');
          renderSettings();
        } catch (err) { window.UI.toast(err.message, 'err'); }
      };

      document.getElementById('btnDisableTurnstile').onclick = async () => {
        if (!confirm('Nonaktifkan Cloudflare Turnstile? (Proteksi bawaan honeypot & lockout tetap aktif)')) return;
        try {
          const res = await window.API.post('saveSecuritySecrets', { TURNSTILE_SITE_KEY: '__HAPUS__', TURNSTILE_SECRET_KEY: '__HAPUS__' });
          window.appState.securityConfig = Object.assign({}, window.appState.securityConfig, res.data || { turnstileSiteKey: '', turnstileSecretSet: false, turnstileSecretMasked: '' });
          window.appState.authConfig = { turnstileSiteKey: '', turnstileEnabled: false };
          window.Store.persistLocal();
          window.UI.toast('Turnstile dinonaktifkan');
          renderSettings();
        } catch (err) { window.UI.toast(err.message, 'err'); }
      };
    } else if (activeSetTab === 'migrasi') {
      const sheets = ['Events', 'Items', 'Members', 'Orders', 'OrderItems', 'Config_Fee', 'Settings'];
      body.innerHTML = `
        <div class="card">
          <h3 class="h-serif" style="font-size:19px;margin-bottom:6px;">Migrasi / Sinkronisasi Database (Sheets &rarr; Sheets)</h3>
          <p class="field-hint" style="margin-bottom:14px;">Spreadsheet sumber <strong>hanya dibaca</strong> (tidak disentuh). Aman diulang (idempoten) dan mendukung delta sync.</p>
          <div class="form-grid">
            <div class="form-full"><label class="field-label" for="migSource">URL atau ID Google Spreadsheet Lama</label><input id="migSource" name="migSource" class="input" placeholder="https://docs.google.com/spreadsheets/d/xxxx/edit atau ID saja" /></div>
            <div class="form-full">
              <div class="field-label">Pilih Sheet yang Akan Diimpor:</div>
              <div style="display:flex;flex-wrap:wrap;gap:12px;">
                ${sheets.map(s => `<label style="display:inline-flex;align-items:center;gap:6px;"><input type="checkbox" id="migSheet_${s}" name="migSheet_${s}" class="mig-sheet" value="${s}" checked /> ${s}</label>`).join('')}
              </div>
            </div>
            <div class="form-full"><label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="migOverwrite" name="migOverwrite" /> <span>Timpa data yang sudah ada di app baru (default OFF)</span></label></div>
          </div>
          <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="btnMigDryRun">Pindai (Dry-Run)</button>
            <button type="button" class="btn btn-hero btn-sm" id="btnMigRun">Jalankan Import</button>
          </div>
          <div id="migReportBox" style="margin-top:18px;"></div>
        </div>
      `;
      async function executeMig(dryRun) {
        const source = document.getElementById('migSource').value.trim();
        if (!source) return window.UI.toast('Masukkan URL atau ID Spreadsheet sumber', 'err');
        if (!dryRun && !confirm('Jalankan import nyata ke database sekarang?')) return;
        const selected = [...document.querySelectorAll('.mig-sheet:checked')].map(c => c.value);
        const overwrite = document.getElementById('migOverwrite').checked;
        const box = document.getElementById('migReportBox');
        box.innerHTML = '<p class="text-sec">Memproses pemindaian spreadsheet...</p>';
        try {
          if (window.API.isDemoMode()) {
            box.innerHTML = '<div class="card-ivory" style="padding:14px;border-radius:12px;">Mode Pratinjau Lokal: Isi <code>GAS_URL</code> di <code>js/config.js</code> untuk migrasi nyata.</div>';
            return;
          }
          const res = await window.API.post('migrateDatabase', { source, sheets: selected, dryRun, overwrite });
          const rep = res.data.report || {};
          box.innerHTML = `
            <div class="card-ivory" style="padding:16px;border-radius:14px;border:1px solid var(--border);">
              <strong>${dryRun ? 'Hasil Pemindaian (Dry-Run)' : 'Hasil Import Selesai'} — Sumber: ${window.UI.esc(res.data.source.name)}</strong>
              <table class="table" style="margin-top:10px;">
                <thead><tr><th>Sheet</th><th>Di App Lama</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead>
                <tbody>${Object.keys(rep).map(k => `<tr><td><strong>${k}</strong></td><td>${rep[k].source}</td><td style="color:var(--st-ok-tx);font-weight:700;">+${rep[k].inserted}</td><td>${rep[k].updated}</td><td>${rep[k].skipped}</td></tr>`).join('')}</tbody>
              </table>
            </div>`;
          if (!dryRun) { await window.Store.refreshAdmin(); window.UI.toast('Migrasi selesai & data diperbarui'); }
        } catch (err) { box.innerHTML = `<div class="login-error">${window.UI.esc(err.message)}</div>`; }
      }
      document.getElementById('btnMigDryRun').onclick = () => executeMig(true);
      document.getElementById('btnMigRun').onclick = () => executeMig(false);
    }
  }

  return {
    renderDashboard, renderEvents, renderCatalogAdmin, renderItemForm, renderImportExcel,
    renderMembers, renderOrders, renderOrderForm, renderPayments,
    renderShipping, renderInvoices, renderFeeRules, renderTemplateNota, renderSettings
  };
})();
