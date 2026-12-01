// ============================================================================
// ADMIN PORTAL PAGES — ZERO-LATENCY SPA + OPTIMISTIC UI
// ============================================================================
window.AdminPages = (function () {
  let chartRefs = [];
  function destroyCharts() { chartRefs.forEach(c => { try { c.destroy(); } catch (e) {} }); chartRefs = []; }

  function currentEventId() { return window.appState.selectedEventId || (window.appState.events[0] && window.appState.events[0].ID_Event) || ''; }
  function eventOrders() { const eid = currentEventId(); return window.appState.orders.filter(o => !eid || o.ID_Event === eid); }
  function eventItems() { const eid = currentEventId(); return window.appState.items.filter(i => !eid || i.ID_Event === eid); }
  function memberById(id) { return window.appState.members.find(m => m.ID_Member === id) || { Nama: '-', Instagram: '', No_WhatsApp: '', Alamat: '' }; }
  function eventById(id) { return window.appState.events.find(e => e.ID_Event === id) || { Nama_Event: '-' }; }

  // ==========================================================================
  // 1. DASHBOARD OPERASIONAL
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
            <input id="dashOrderSearch" class="input" style="min-height:36px;width:220px;" placeholder="Cari member / ID..." />
            <select id="dashPayFilter" class="select" style="min-height:36px;width:auto;">
              <option value="Semua">Bayar: Semua</option><option value="Lunas">Lunas</option><option value="Belum">Belum</option>
            </select>
            <select id="dashShipFilter" class="select" style="min-height:36px;width:auto;">
              <option value="Semua">Kirim: Semua</option><option value="Belum dikirim">Belum dikirim</option><option value="Dikirim">Dikirim</option><option value="Selesai">Selesai</option>
            </select>
          </div>
        </div>
        <div class="table-wrap" id="dashOrdersTable"></div>
      </div>
    `;

    // Render Charts
    if (window.Chart) {
      const evLabels = window.appState.events.map(e => e.Nama_Event.slice(0, 18));
      const evOmzet = window.appState.events.map(e => window.appState.orders.filter(o => o.ID_Event === e.ID_Event).reduce((s, o) => s + Number(o.Total_Harga || 0), 0));
      const evFee = window.appState.events.map(e => window.appState.orders.filter(o => o.ID_Event === e.ID_Event).reduce((s, o) => s + Number(o.Total_Fee || 0), 0));

      chartRefs.push(new Chart(document.getElementById('chartEventOmzet'), {
        type: 'bar',
        data: {
          labels: evLabels,
          datasets: [
            { label: 'Omzet Barang', data: evOmzet, backgroundColor: '#D9A98B', borderRadius: 8 },
            { label: 'Keuntungan Fee', data: evFee, backgroundColor: '#8A5232', borderRadius: 8 }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
      }));

      chartRefs.push(new Chart(document.getElementById('chartPayStatus'), {
        type: 'doughnut',
        data: {
          labels: ['Lunas', 'Belum Lunas'],
          datasets: [{ data: [orders.length - belum.length, belum.length], backgroundColor: ['#2F6B3A', '#D9A98B'], borderWidth: 0 }]
        },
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
      document.getElementById('dashOrdersTable').innerHTML = `
        <table class="table">
          <thead><tr><th>ID Pesanan</th><th>Member</th><th>Barang</th><th>Fee</th><th>Total Bayar</th><th>Bayar</th><th>Kirim</th><th>Aksi</th></tr></thead>
          <tbody>
            ${filtered.length ? filtered.map(o => {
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
    }
    drawTable();
    document.getElementById('dashOrderSearch').oninput = window.UI.debounce(drawTable, 150);
    document.getElementById('dashPayFilter').onchange = drawTable;
    document.getElementById('dashShipFilter').onchange = drawTable;

    document.getElementById('btnExportDashExcel').onclick = () => {
      if (!window.XLSX) return window.UI.toast('Library Excel sedang dimuat...', 'warn');
      const rows = orders.map(o => ({
        ID_Order: o.ID_Order, Event: ev.Nama_Event, Member: memberById(o.ID_Member).Nama,
        Total_Harga: o.Total_Harga, Total_Fee: o.Total_Fee, Total_Bayar: o.Total_Bayar,
        Status_Bayar: o.Status_Bayar, Metode_Kirim: o.Metode_Kirim, Ekspedisi: o.Ekspedisi, No_Resi: o.No_Resi, Status_Kirim: o.Status_Kirim
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Laporan');
      XLSX.writeFile(wb, `Laporan_${ev.ID_Event || 'Jastip'}.xlsx`);
      window.UI.toast('Laporan Excel diunduh');
    };
  }

  // ==========================================================================
  // 2. KELOLA EVENT / TRIP
  // ==========================================================================
  function renderEvents() {
    const main = document.getElementById('adminMain');
    const events = window.appState.events;
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">Manajemen Event / Trip</h1>
          <p>Kelola jadwal event jastip. Satu event berstatus <strong>Aktif</strong> tampil sebagai katalog utama publik.</p>
        </div>
        <button type="button" class="btn btn-hero btn-sm" id="btnAddEvent">+ Tambah Event Baru</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Event</th><th>Lokasi</th><th>Tanggal &amp; Tutup PO</th><th>Status</th><th>Barang</th><th>Omzet</th><th>Aksi</th></tr></thead>
            <tbody>
              ${events.map(ev => {
                const cnt = window.appState.items.filter(i => i.ID_Event === ev.ID_Event).length;
                const omz = window.appState.orders.filter(o => o.ID_Event === ev.ID_Event).reduce((s, o) => s + Number(o.Total_Harga || 0), 0);
                return `<tr>
                  <td><strong>${window.UI.esc(ev.Nama_Event)}</strong><div class="field-hint">${window.UI.esc(ev.ID_Event)}</div></td>
                  <td>${window.UI.esc(ev.Lokasi || '-')}</td>
                  <td>${window.UI.esc(ev.Tanggal || '-')}<div class="field-hint">${ev.Tutup_PO ? 'Tutup PO: ' + window.UI.esc(ev.Tutup_PO) : ''}</div></td>
                  <td>${window.UI.statusBadge(ev.Status)}</td>
                  <td>${cnt} item</td>
                  <td class="tabular"><strong>${window.UI.rp(omz)}</strong></td>
                  <td><button type="button" class="btn btn-light btn-xs btn-edit-ev" data-id="${ev.ID_Event}">Ubah</button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('btnAddEvent').onclick = () => openEventModal(null);
    main.querySelectorAll('.btn-edit-ev').forEach(b => b.onclick = () => openEventModal(events.find(e => e.ID_Event === b.dataset.id)));
  }

  function openEventModal(ev) {
    const isEdit = !!ev;
    const d = ev || { Nama_Event: '', Lokasi: '', Tanggal: '', Status: 'Draft', Tutup_PO: '', Kuota_Bagasi: 50, Target_Omzet: 50000000 };
    window.UI.openModal(
      isEdit ? 'Ubah Event / Trip' : 'Tambah Event Baru',
      `<form id="eventForm" class="form-grid">
        <div class="form-full"><label class="field-label">Nama Event *</label><input name="Nama_Event" class="input" required value="${window.UI.esc(d.Nama_Event)}" placeholder="Contoh: Jakarta X Beauty 2026" /></div>
        <div><label class="field-label">Lokasi</label><input name="Lokasi" class="input" value="${window.UI.esc(d.Lokasi)}" /></div>
        <div><label class="field-label">Tanggal Event</label><input name="Tanggal" class="input" value="${window.UI.esc(d.Tanggal)}" placeholder="3 – 6 Desember 2026" /></div>
        <div><label class="field-label">Batas Tutup PO</label><input name="Tutup_PO" class="input" value="${window.UI.esc(d.Tutup_PO)}" placeholder="2 Des 2026 22:00 WIB" /></div>
        <div><label class="field-label">Status</label>
          <select name="Status" class="select">
            <option value="Draft" ${d.Status === 'Draft' ? 'selected' : ''}>Draft</option>
            <option value="Aktif" ${d.Status === 'Aktif' ? 'selected' : ''}>Aktif (Tampil di Publik)</option>
            <option value="Selesai" ${d.Status === 'Selesai' ? 'selected' : ''}>Selesai / Arsip</option>
          </select>
        </div>
        <div><label class="field-label">Target Omzet (Rp)</label><input name="Target_Omzet" type="number" class="input" value="${d.Target_Omzet || 0}" /></div>
        <div><label class="field-label">Kuota Bagasi (kg)</label><input name="Kuota_Bagasi" type="number" class="input" value="${d.Kuota_Bagasi || 50}" /></div>
      </form>`,
      `<button type="button" class="btn btn-ghost btn-sm" onclick="UI.closeModal()">Batal</button>
       <button type="button" class="btn btn-hero btn-sm" id="btnSaveEvent">Simpan Event</button>`
    );

    document.getElementById('btnSaveEvent').onclick = async () => {
      const fd = Object.fromEntries(new FormData(document.getElementById('eventForm')));
      if (!fd.Nama_Event.trim()) return window.UI.toast('Nama Event wajib diisi', 'err');
      const payload = Object.assign({}, d, fd, { ID_Event: d.ID_Event || ('EVT-' + Date.now().toString().slice(-5)) });

      // Optimistic UI update (0ms)
      if (payload.Status === 'Aktif') window.appState.events.forEach(x => { if (x.ID_Event !== payload.ID_Event && x.Status === 'Aktif') x.Status = 'Selesai'; });
      const idx = window.appState.events.findIndex(x => x.ID_Event === payload.ID_Event);
      if (idx >= 0) window.appState.events[idx] = payload;
      else window.appState.events.unshift(payload);
      window.Store.persistLocal();
      window.UI.closeModal();
      window.App.syncTopEventDropdown();
      renderEvents();
      window.UI.toast('Event disimpan');

      // Background sync
      window.API.post('saveEvent', payload).catch(err => window.UI.toast('Gagal sync server: ' + err.message, 'err'));
    };
  }

  // ==========================================================================
  // 3. KELOLA KATALOG BARANG (OPTIMISTIC TOGGLE + BATCH + IMAGE UPLOAD)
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
          <button type="button" class="btn btn-hero btn-sm" id="btnAddItem">+ Tambah Barang</button>
        </div>
      </div>

      <div id="itemBulkBar" class="bulk-bar ${selectedItemIds.size ? '' : 'hidden'}">
        <span><strong id="bulkCountTxt">${selectedItemIds.size}</strong> barang dipilih</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-light" id="btnBulkAvail">Set Available</button>
          <button type="button" class="btn btn-sm btn-light" id="btnBulkOff">Set Tidak Available</button>
          <button type="button" class="btn btn-sm btn-danger" id="btnBulkDel">Hapus</button>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <input id="catAdminSearch" class="input" style="max-width:300px;min-height:38px;" placeholder="Cari nama, kode, kategori..." />
          <select id="catAdminStatus" class="select" style="width:auto;min-height:38px;">
            <option value="Semua">Status: Semua</option><option value="Available">Available</option><option value="Tidak Available">Tidak Available</option>
          </select>
        </div>
        <div class="table-wrap" id="catAdminTable"></div>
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
      document.getElementById('catAdminTable').innerHTML = `
        <table class="table">
          <thead><tr>
            <th style="width:36px;"><input type="checkbox" id="chkAllItems" /></th>
            <th>Produk</th><th>Kategori</th><th>Harga Barang</th><th>Est. Fee</th><th>Berat &amp; Add-on</th><th>Available</th><th>Aksi</th>
          </tr></thead>
          <tbody>
            ${list.length ? list.map(i => {
              const fee = window.Store.computeUnitFee(i.Harga_Satuan, i.Berat_gram, i.Tipe_AddOn);
              return `<tr>
                <td><input type="checkbox" class="chk-item" data-id="${i.ID_Item}" ${selectedItemIds.has(i.ID_Item) ? 'checked' : ''} /></td>
                <td>
                  <div style="display:flex;align-items:center;gap:10px;">
                    ${i.URL_Gambar ? `<img src="${window.UI.esc(i.URL_Gambar)}" class="thumb-sm" alt="" />` : `<div class="thumb-sm" style="display:grid;place-items:center;font-size:10px;color:var(--primary);">IMG</div>`}
                    <div><strong>${window.UI.esc(i.Nama)}</strong><div class="field-hint">${window.UI.esc(i.Kode)}</div></div>
                  </div>
                </td>
                <td><span class="badge badge-act">${window.UI.esc(i.Kategori || 'Umum')}</span></td>
                <td class="tabular"><strong>${window.UI.rp(i.Harga_Satuan)}</strong></td>
                <td class="tabular" style="color:var(--primary);">+${window.UI.rp(fee.totalUnitFee)}</td>
                <td>${i.Berat_gram || 0} gr ${i.Tipe_AddOn ? `<div class="field-hint">${window.UI.esc(i.Tipe_AddOn)}</div>` : ''}</td>
                <td>
                  <label class="switch" aria-label="Toggle ketersediaan ${window.UI.esc(i.Nama)}">
                    <input type="checkbox" class="toggle-avail" data-id="${i.ID_Item}" ${i.Status === 'Available' ? 'checked' : ''} />
                    <span class="slider"></span>
                  </label>
                </td>
                <td><button type="button" class="btn btn-light btn-xs btn-edit-item" data-id="${i.ID_Item}">Ubah</button></td>
              </tr>`;
            }).join('') : '<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-muted);">Belum ada barang di event ini.</td></tr>'}
          </tbody>
        </table>
      `;

      // Optimistic inline toggle (0ms!)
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
            window.UI.toast('Gagal update server: ' + err.message, 'err');
          });
        };
      });

      document.querySelectorAll('.btn-edit-item').forEach(b => b.onclick = () => openItemModal(window.appState.items.find(x => x.ID_Item === b.dataset.id)));
      document.querySelectorAll('.chk-item').forEach(cb => {
        cb.onchange = () => {
          cb.checked ? selectedItemIds.add(cb.dataset.id) : selectedItemIds.delete(cb.dataset.id);
          updateBulkBar();
        };
      });
      const chkAll = document.getElementById('chkAllItems');
      if (chkAll) chkAll.onchange = () => {
        list.forEach(i => chkAll.checked ? selectedItemIds.add(i.ID_Item) : selectedItemIds.delete(i.ID_Item));
        drawTable(); updateBulkBar();
      };
    }

    function updateBulkBar() {
      const bar = document.getElementById('itemBulkBar');
      document.getElementById('bulkCountTxt').textContent = selectedItemIds.size;
      bar.classList.toggle('hidden', selectedItemIds.size === 0);
    }

    drawTable();
    document.getElementById('catAdminSearch').oninput = window.UI.debounce(drawTable, 150);
    document.getElementById('catAdminStatus').onchange = drawTable;
    document.getElementById('btnAddItem').onclick = () => openItemModal(null);

    document.getElementById('btnBulkAvail').onclick = () => batchUpdateItems('Available');
    document.getElementById('btnBulkOff').onclick = () => batchUpdateItems('Tidak Available');
    document.getElementById('btnBulkDel').onclick = async () => {
      if (!confirm(`Hapus ${selectedItemIds.size} barang terpilih?`)) return;
      const ids = [...selectedItemIds];
      window.appState.items = window.appState.items.filter(i => !selectedItemIds.has(i.ID_Item));
      selectedItemIds.clear();
      window.Store.persistLocal();
      renderCatalogAdmin();
      window.UI.toast(`${ids.length} barang dihapus`);
      window.API.post('deleteItemsBatch', { ids }).catch(err => window.UI.toast(err.message, 'err'));
    };

    function batchUpdateItems(status) {
      const ids = [...selectedItemIds];
      window.appState.items.forEach(i => { if (selectedItemIds.has(i.ID_Item)) i.Status = status; });
      selectedItemIds.clear();
      window.Store.persistLocal();
      renderCatalogAdmin();
      window.UI.toast(`${ids.length} barang diubah ke ${status}`);
      window.API.post('updateItemsStatusBatch', { ids, Status: status }).catch(err => window.UI.toast(err.message, 'err'));
    }
  }

  function openItemModal(item) {
    const d = item || {
      ID_Event: currentEventId(), Kode: 'JXB-' + String(window.appState.items.length + 1).padStart(3, '0'),
      Nama: '', Kategori: 'Skincare', Harga_Satuan: 0, Berat_gram: 100, Tipe_AddOn: '', Status: 'Available', URL_Gambar: '', Keterangan: ''
    };
    window.UI.openModal(
      item ? 'Ubah Barang Katalog' : 'Tambah Barang Katalog',
      `<form id="itemForm" class="form-grid">
        <div><label class="field-label">Kode Barang *</label><input name="Kode" class="input" required value="${window.UI.esc(d.Kode)}" /></div>
        <div><label class="field-label">Kategori / Brand</label><input name="Kategori" class="input" value="${window.UI.esc(d.Kategori)}" placeholder="Skincare / Makeup / Parfum" /></div>
        <div class="form-full"><label class="field-label">Nama Barang *</label><input name="Nama" class="input" required value="${window.UI.esc(d.Nama)}" /></div>
        <div><label class="field-label">Harga Satuan (Rp) *</label><input name="Harga_Satuan" id="inHargaItem" type="number" min="0" class="input" required value="${d.Harga_Satuan}" /></div>
        <div><label class="field-label">Berat (gram)</label><input name="Berat_gram" id="inBeratItem" type="number" min="0" class="input" value="${d.Berat_gram}" /><div class="field-hint">&gt;400gr otomatis kena add-on berat</div></div>
        <div><label class="field-label">Add-on Khusus</label>
          <select name="Tipe_AddOn" id="inAddonItem" class="select">
            <option value="" ${!d.Tipe_AddOn ? 'selected' : ''}>Tanpa Add-on</option>
            <option value="Bundling" ${d.Tipe_AddOn === 'Bundling' ? 'selected' : ''}>Bundling / Big1</option>
            <option value="Flash Sale" ${d.Tipe_AddOn === 'Flash Sale' ? 'selected' : ''}>Flash Sale</option>
          </select>
        </div>
        <div><label class="field-label">Status Ketersediaan</label>
          <select name="Status" class="select">
            <option value="Available" ${d.Status === 'Available' ? 'selected' : ''}>Available</option>
            <option value="Tidak Available" ${d.Status === 'Tidak Available' ? 'selected' : ''}>Tidak Available</option>
          </select>
        </div>
        <div class="form-full card-ivory" style="padding:12px;border-radius:12px;border:1px solid var(--border);">
          <div style="font-size:12px;color:var(--text-secondary);">Simulasi Fee Jastip Otomatis: <strong id="liveItemFee" style="color:var(--primary);">Rp0</strong></div>
        </div>
        <div class="form-full">
          <label class="field-label">Gambar Produk (Unggah ke Drive / Tempel URL)</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input name="URL_Gambar" id="inUrlGambar" class="input" style="flex:1;" value="${window.UI.esc(d.URL_Gambar)}" placeholder="https://..." />
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Unggah Foto<input type="file" id="inFileGambar" accept="image/*" hidden /></label>
          </div>
          <div class="field-hint" id="imgUploadHint">Gambar otomatis dikompres &lt;1MB sebelum diunggah ke folder Katalog_Gambar.</div>
        </div>
        <div class="form-full"><label class="field-label">Keterangan</label><input name="Keterangan" class="input" value="${window.UI.esc(d.Keterangan)}" placeholder="Varian, shade, atau lokasi booth" /></div>
      </form>`,
      `<button type="button" class="btn btn-ghost btn-sm" onclick="UI.closeModal()">Batal</button>
       <button type="button" class="btn btn-hero btn-sm" id="btnSaveItem">Simpan Barang</button>`
    );

    function updFee() {
      const f = window.Store.computeUnitFee(document.getElementById('inHargaItem').value, document.getElementById('inBeratItem').value, document.getElementById('inAddonItem').value);
      document.getElementById('liveItemFee').textContent = window.UI.rp(f.totalUnitFee) + ` (Dasar ${window.UI.rp(f.baseFee)} + Add-on ${window.UI.rp(f.addOnFee)})`;
    }
    updFee();
    ['inHargaItem', 'inBeratItem', 'inAddonItem'].forEach(id => document.getElementById(id).oninput = updFee);

    document.getElementById('inFileGambar').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const hint = document.getElementById('imgUploadHint');
      hint.textContent = 'Mengompres & mengunggah gambar...';
      try {
        const comp = await window.API.compressImage(file);
        if (window.API.isDemoMode()) {
          document.getElementById('inUrlGambar').value = comp.base64;
          hint.textContent = 'Foto siap (pratinjau lokal).';
        } else {
          const res = await window.API.post('uploadImage', { base64: comp.base64, mimeType: comp.mimeType, fileName: comp.fileName, folderType: 'katalog' });
          document.getElementById('inUrlGambar').value = res.data.url;
          hint.textContent = 'Berhasil diunggah ke Google Drive!';
        }
      } catch (err) {
        hint.textContent = 'Gagal unggah: ' + err.message;
      }
    };

    document.getElementById('btnSaveItem').onclick = () => {
      const fd = Object.fromEntries(new FormData(document.getElementById('itemForm')));
      if (!fd.Nama.trim() || !fd.Kode.trim()) return window.UI.toast('Kode & Nama barang wajib diisi', 'err');
      const payload = Object.assign({}, d, fd, {
        ID_Item: d.ID_Item || ('ITM-' + Date.now().toString().slice(-6)),
        ID_Event: d.ID_Event || currentEventId(),
        Harga_Satuan: Number(fd.Harga_Satuan) || 0,
        Berat_gram: Number(fd.Berat_gram) || 0
      });
      const idx = window.appState.items.findIndex(x => x.ID_Item === payload.ID_Item);
      if (idx >= 0) window.appState.items[idx] = payload;
      else window.appState.items.unshift(payload);
      window.Store.persistLocal();
      window.UI.closeModal();
      renderCatalogAdmin();
      window.UI.toast('Barang katalog disimpan');
      window.API.post('saveItem', payload).catch(err => window.UI.toast('Gagal sync server: ' + err.message, 'err'));
    };
  }

  // ==========================================================================
  // 4. IMPOR EXCEL KATALOG (LAMPIRAN A — SHEETJS VALIDATION + BATCH UPSERT)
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
          <label class="btn btn-hero btn-sm" style="cursor:pointer;">Pilih File Excel<input type="file" id="inExcelFile" accept=".xlsx,.xls,.csv" hidden /></label>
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
      const ws = XLSX.utils.json_to_sheet(sample);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Template_Katalog');
      XLSX.writeFile(wb, 'Template_Katalog_Jastip_anissafnr.xlsx');
      window.UI.toast('Template Excel diunduh');
    };

    document.getElementById('inExcelFile').onchange = (e) => {
      const file = e.target.files[0];
      if (!file || !window.XLSX) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
        const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        parsedRows = raw.map((r, i) => {
          const Kode = String(r['Kode'] || r['kode'] || '').trim().toUpperCase();
          const Nama = String(r['Nama Barang'] || r['Nama'] || '').trim();
          const Kategori = String(r['Kategori/Brand'] || r['Kategori'] || 'Umum').trim();
          const Harga_Satuan = Number(String(r['Harga Satuan'] || r['Harga_Satuan'] || '').replace(/[^\d]/g, ''));
          const Berat_gram = Number(r['Berat (gram)'] || r['Berat_gram'] || 0) || 0;
          const Tipe_AddOn = String(r['Add-on'] || r['Tipe_AddOn'] || '').trim();
          const Status = String(r['Status'] || 'Available').trim();
          const URL_Gambar = String(r['Link Gambar'] || r['URL_Gambar'] || '').trim();
          const Keterangan = String(r['Keterangan'] || '').trim();

          const errors = [];
          if (!Kode) errors.push('Kode kosong');
          if (!Nama) errors.push('Nama Barang kosong');
          if (!Harga_Satuan || Harga_Satuan <= 0) errors.push('Harga Satuan tidak valid');
          return { rowNum: i + 2, Kode, Nama, Kategori, Harga_Satuan, Berat_gram, Tipe_AddOn, Status, URL_Gambar, Keterangan, valid: errors.length === 0, reason: errors.join(', ') };
        });

        const validList = parsedRows.filter(r => r.valid);
        const invalidList = parsedRows.filter(r => !r.valid);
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
                ${parsedRows.map(r => `<tr>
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
        `;

        document.getElementById('btnRunImportExcel').onclick = async () => {
          const btn = document.getElementById('btnRunImportExcel');
          btn.disabled = true; btn.textContent = 'Menyimpan batch...';
          const eid = currentEventId();
          try {
            if (window.API.isDemoMode()) {
              validList.forEach(v => {
                const ex = window.appState.items.findIndex(x => x.ID_Event === eid && x.Kode === v.Kode);
                const rec = Object.assign({ ID_Item: ex >= 0 ? window.appState.items[ex].ID_Item : ('ITM-' + Math.random().toString(36).slice(2, 8)), ID_Event: eid }, v);
                if (ex >= 0) window.appState.items[ex] = rec; else window.appState.items.push(rec);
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
      };
      reader.readAsArrayBuffer(file);
    };
  }

  // ==========================================================================
  // 5. KELOLA MEMBER
  // ==========================================================================
  function renderMembers() {
    const main = document.getElementById('adminMain');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">Manajemen Member</h1>
          <p>Kelola data pelanggan setia, nomor WhatsApp, Instagram, dan alamat pengiriman.</p>
        </div>
        <button type="button" class="btn btn-hero btn-sm" id="btnAddMember">+ Tambah Member</button>
      </div>
      <div class="card">
        <input id="mbrSearch" class="input" style="max-width:320px;min-height:38px;margin-bottom:14px;" placeholder="Cari nama, WA, Instagram..." />
        <div class="table-wrap" id="mbrTableWrap"></div>
      </div>
    `;

    function draw() {
      const q = (document.getElementById('mbrSearch').value || '').toLowerCase();
      const list = window.appState.members.filter(m => !q || m.Nama.toLowerCase().includes(q) || String(m.No_WhatsApp).includes(q) || String(m.Instagram).toLowerCase().includes(q));
      document.getElementById('mbrTableWrap').innerHTML = `
        <table class="table">
          <thead><tr><th>Member</th><th>WhatsApp</th><th>Alamat</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${list.map(m => `<tr>
              <td><strong>${window.UI.esc(m.Nama)}</strong><div class="field-hint">${window.UI.esc(m.Instagram || '')}</div></td>
              <td><a href="${window.UI.waLink(m.No_WhatsApp, 'Hai sis ' + m.Nama + ' 💗')}" target="_blank" rel="noopener" style="color:var(--primary);font-weight:600;">${window.UI.esc(m.No_WhatsApp || '-')}</a></td>
              <td style="max-width:260px;">${window.UI.esc(m.Alamat || '-')}</td>
              <td>${window.UI.statusBadge(m.Status_Aktif || 'Aktif')}</td>
              <td><button type="button" class="btn btn-light btn-xs btn-edit-mbr" data-id="${m.ID_Member}">Ubah</button></td>
            </tr>`).join('')}
          </tbody>
        </table>
      `;
      document.querySelectorAll('.btn-edit-mbr').forEach(b => b.onclick = () => openMemberModal(window.appState.members.find(x => x.ID_Member === b.dataset.id), renderMembers));
    }
    draw();
    document.getElementById('mbrSearch').oninput = window.UI.debounce(draw, 150);
    document.getElementById('btnAddMember').onclick = () => openMemberModal(null, renderMembers);
  }

  function openMemberModal(mbr, onSaved) {
    const d = mbr || { Nama: '', No_WhatsApp: '', Instagram: '', Alamat: '', Catatan: '', Status_Aktif: 'Aktif' };
    window.UI.openModal(
      mbr ? 'Ubah Data Member' : 'Tambah Member Baru',
      `<form id="mbrForm" class="form-grid">
        <div class="form-full"><label class="field-label">Nama Lengkap *</label><input name="Nama" class="input" required value="${window.UI.esc(d.Nama)}" /></div>
        <div><label class="field-label">No. WhatsApp</label><input name="No_WhatsApp" class="input" value="${window.UI.esc(d.No_WhatsApp)}" placeholder="0812xxxxxxxx" /></div>
        <div><label class="field-label">Instagram</label><input name="Instagram" class="input" value="${window.UI.esc(d.Instagram)}" placeholder="@username" /></div>
        <div class="form-full"><label class="field-label">Alamat Pengiriman</label><textarea name="Alamat" class="textarea">${window.UI.esc(d.Alamat)}</textarea></div>
        <div><label class="field-label">Catatan</label><input name="Catatan" class="input" value="${window.UI.esc(d.Catatan)}" /></div>
        <div><label class="field-label">Status</label>
          <select name="Status_Aktif" class="select">
            <option value="Aktif" ${d.Status_Aktif !== 'Tidak' ? 'selected' : ''}>Aktif</option>
            <option value="Tidak" ${d.Status_Aktif === 'Tidak' ? 'selected' : ''}>Nonaktif</option>
          </select>
        </div>
      </form>`,
      `<button type="button" class="btn btn-ghost btn-sm" onclick="UI.closeModal()">Batal</button>
       <button type="button" class="btn btn-hero btn-sm" id="btnSaveMbr">Simpan Member</button>`
    );
    document.getElementById('btnSaveMbr').onclick = () => {
      const fd = Object.fromEntries(new FormData(document.getElementById('mbrForm')));
      if (!fd.Nama.trim()) return window.UI.toast('Nama member wajib diisi', 'err');
      const payload = Object.assign({}, d, fd, { ID_Member: d.ID_Member || ('MBR-' + Date.now().toString().slice(-5)) });
      const idx = window.appState.members.findIndex(x => x.ID_Member === payload.ID_Member);
      if (idx >= 0) window.appState.members[idx] = payload;
      else window.appState.members.unshift(payload);
      window.Store.persistLocal();
      window.UI.closeModal();
      window.UI.toast('Member disimpan');
      if (onSaved) onSaved(payload);
      window.API.post('saveMember', payload).catch(err => window.UI.toast(err.message, 'err'));
    };
  }

  // ==========================================================================
  // 6. DAFTAR PESANAN & FORM INPUT / EDIT PESANAN (AUTOSAVE + AUTO FEE)
  // ==========================================================================
  function renderOrders() {
    const main = document.getElementById('adminMain');
    const orders = eventOrders();
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">Daftar Pesanan Jastip</h1>
          <p>${orders.length} pesanan pada event <strong>${window.UI.esc(eventById(currentEventId()).Nama_Event)}</strong>.</p>
        </div>
        <a href="#order-form" class="btn btn-hero btn-sm">+ Input Pesanan Baru</a>
      </div>
      <div class="card">
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <input id="ordSearch" class="input" style="max-width:280px;min-height:38px;" placeholder="Cari member atau ID pesanan..." />
          <select id="ordPayF" class="select" style="width:auto;min-height:38px;"><option value="Semua">Bayar: Semua</option><option value="Lunas">Lunas</option><option value="Belum">Belum</option></select>
          <select id="ordShipF" class="select" style="width:auto;min-height:38px;"><option value="Semua">Kirim: Semua</option><option value="COD">COD</option><option value="Ekspedisi">Ekspedisi</option></select>
        </div>
        <div class="table-wrap" id="ordTableWrap"></div>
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
      document.getElementById('ordTableWrap').innerHTML = `
        <table class="table">
          <thead><tr><th>No. Pesanan</th><th>Member</th><th>Barang</th><th>Fee</th><th>Total</th><th>Bayar</th><th>Kirim</th><th>Aksi</th></tr></thead>
          <tbody>
            ${list.length ? list.map(o => {
              const m = memberById(o.ID_Member);
              return `<tr>
                <td><strong>${window.UI.esc(o.ID_Order)}</strong></td>
                <td><strong>${window.UI.esc(m.Nama)}</strong><div class="field-hint">${window.UI.esc(m.Instagram || '')}</div></td>
                <td class="tabular">${window.UI.rp(o.Total_Harga)}</td>
                <td class="tabular" style="color:var(--primary);">${window.UI.rp(o.Total_Fee)}</td>
                <td class="tabular"><strong>${window.UI.rp(o.Total_Bayar)}</strong></td>
                <td>${window.UI.statusBadge(o.Status_Bayar)}</td>
                <td>${window.UI.statusBadge(o.Status_Kirim)}<div class="field-hint">${window.UI.esc(o.Metode_Kirim)}</div></td>
                <td style="white-space:nowrap;">
                  <a href="#order-form?id=${encodeURIComponent(o.ID_Order)}" class="btn btn-light btn-xs">Edit</a>
                  <a href="#invoices?id=${encodeURIComponent(o.ID_Order)}" class="btn btn-secondary btn-xs">Nota</a>
                  <button type="button" class="btn btn-danger btn-xs btn-del-ord" data-id="${o.ID_Order}">Hapus</button>
                </td>
              </tr>`;
            }).join('') : '<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-muted);">Belum ada pesanan.</td></tr>'}
          </tbody>
        </table>
      `;
      document.querySelectorAll('.btn-del-ord').forEach(b => {
        b.onclick = () => {
          if (!confirm(`Hapus pesanan ${b.dataset.id}?`)) return;
          window.appState.orders = window.appState.orders.filter(x => x.ID_Order !== b.dataset.id);
          window.appState.orderItems = window.appState.orderItems.filter(x => x.ID_Order !== b.dataset.id);
          window.Store.persistLocal();
          renderOrders();
          window.UI.toast('Pesanan dihapus');
          window.API.post('deleteOrder', { ID_Order: b.dataset.id }).catch(err => window.UI.toast(err.message, 'err'));
        };
      });
    }
    draw();
    document.getElementById('ordSearch').oninput = window.UI.debounce(draw, 150);
    document.getElementById('ordPayF').onchange = draw;
    document.getElementById('ordShipF').onchange = draw;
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
      items: window.appState.orderItems.filter(oi => oi.ID_Order === existing.ID_Order).map(x => Object.assign({}, x))
    } : {
      ID_Order: '', ID_Event: currentEventId(), ID_Member: (window.appState.members[0] && window.appState.members[0].ID_Member) || '',
      Status_Bayar: 'Belum', Metode_Kirim: 'Ekspedisi', Ekspedisi: '', No_Resi: '', Catatan: '', items: []
    };

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="h-serif">${existing ? 'Edit Pesanan ' + existing.ID_Order : 'Input Pesanan Baru'}</h1>
          <p>Fee jastip otomatis dihitung per item &times; qty sesuai aturan aktif. Diskon fee bersifat opsional per barang.</p>
        </div>
        <a href="#orders" class="btn btn-light btn-sm">&larr; Kembali ke Daftar</a>
      </div>

      <div class="two-col">
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <h3 class="h-serif" style="font-size:17px;margin-bottom:12px;">1. Info Event &amp; Member</h3>
            <div class="form-grid">
              <div>
                <label class="field-label">Event / Trip</label>
                <select id="ofEvent" class="select">
                  ${window.appState.events.map(e => `<option value="${e.ID_Event}" ${draft.ID_Event === e.ID_Event ? 'selected' : ''}>${window.UI.esc(e.Nama_Event)}</option>`).join('')}
                </select>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <label class="field-label">Member Pemesan</label>
                  <button type="button" class="btn btn-ghost btn-xs" id="btnQuickNewMbr">+ Member Baru</button>
                </div>
                <select id="ofMember" class="select">
                  ${window.appState.members.map(m => `<option value="${m.ID_Member}" ${draft.ID_Member === m.ID_Member ? 'selected' : ''}>${window.UI.esc(m.Nama)} (${window.UI.esc(m.Instagram || m.No_WhatsApp)})</option>`).join('')}
                </select>
              </div>
            </div>
          </div>

          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
              <h3 class="h-serif" style="font-size:17px;">2. Daftar Barang Pesanan</h3>
              <button type="button" class="btn btn-secondary btn-xs" id="btnAddManualLine">+ Ketik Barang Manual</button>
            </div>
            <div style="display:flex;gap:8px;margin-bottom:14px;">
              <select id="ofCatalogPick" class="select" style="flex:1;"></select>
              <button type="button" class="btn btn-primary btn-sm" id="btnAddFromCatalog">Tambah</button>
            </div>
            <div id="ofItemsContainer"></div>
          </div>

          <div class="card">
            <h3 class="h-serif" style="font-size:17px;margin-bottom:12px;">3. Pembayaran &amp; Pengiriman</h3>
            <div class="form-grid">
              <div><label class="field-label">Status Pembayaran</label>
                <select id="ofPay" class="select">
                  <option value="Belum" ${draft.Status_Bayar !== 'Lunas' ? 'selected' : ''}>Belum Lunas</option>
                  <option value="Lunas" ${draft.Status_Bayar === 'Lunas' ? 'selected' : ''}>Lunas</option>
                </select>
              </div>
              <div><label class="field-label">Metode Kirim</label>
                <select id="ofMethod" class="select">
                  <option value="Ekspedisi" ${draft.Metode_Kirim === 'Ekspedisi' ? 'selected' : ''}>Ekspedisi</option>
                  <option value="COD" ${draft.Metode_Kirim === 'COD' ? 'selected' : ''}>COD</option>
                </select>
              </div>
              <div><label class="field-label">Nama Ekspedisi</label><input id="ofExp" class="input" value="${window.UI.esc(draft.Ekspedisi)}" placeholder="Paxel / J&T / SiCepat" /></div>
              <div><label class="field-label">No. Resi</label><input id="ofResi" class="input" value="${window.UI.esc(draft.No_Resi)}" /></div>
              <div class="form-full"><label class="field-label">Catatan Pesanan</label><input id="ofNote" class="input" value="${window.UI.esc(draft.Catatan)}" /></div>
            </div>
          </div>
        </div>

        <div class="card card-ivory" style="position:sticky;top:76px;">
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

    function fillCatalogSelect() {
      const eid = document.getElementById('ofEvent').value;
      const list = window.appState.items.filter(i => i.ID_Event === eid);
      document.getElementById('ofCatalogPick').innerHTML =
        `<option value="">-- Pilih barang dari katalog event --</option>` +
        list.map(i => `<option value="${i.ID_Item}">${window.UI.esc(i.Nama)} — ${window.UI.rp(i.Harga_Satuan)} ${i.Status !== 'Available' ? '(TIDAK AVAILABLE)' : ''}</option>`).join('');
    }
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
          return `
            <div style="border:1px solid var(--border);border-radius:14px;padding:12px;margin-bottom:10px;background:#fff;">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:8px;">
                <input class="input line-name" data-idx="${idx}" style="min-height:36px;font-weight:600;" value="${window.UI.esc(it.Nama_Snapshot)}" />
                <button type="button" class="btn btn-danger btn-xs line-del" data-idx="${idx}">Hapus</button>
              </div>
              <div class="form-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;">
                <div><label class="field-hint">Harga Satuan</label><input type="number" class="input line-price" data-idx="${idx}" style="min-height:36px;" value="${it.Harga_Satuan}" /></div>
                <div><label class="field-hint">Qty</label><input type="number" min="1" class="input line-qty" data-idx="${idx}" style="min-height:36px;" value="${it.Qty}" /></div>
                <div><label class="field-hint">Add-on</label>
                  <select class="select line-addon" data-idx="${idx}" style="min-height:36px;">
                    <option value="" ${!it.AddOn_Snapshot ? 'selected' : ''}>Standar</option>
                    <option value="Bundling" ${it.AddOn_Snapshot === 'Bundling' ? 'selected' : ''}>Bundling</option>
                    <option value="Flash Sale" ${it.AddOn_Snapshot === 'Flash Sale' ? 'selected' : ''}>Flash Sale</option>
                  </select>
                </div>
                <div><label class="field-hint">Berat (gr)</label><input type="number" class="input line-berat" data-idx="${idx}" style="min-height:36px;" value="${it.Berat_Snapshot || 0}" /></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);font-size:13px;">
                <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                  <input type="checkbox" class="line-disc-chk" data-idx="${idx}" ${it.Fee_Diskon === 'Ya' ? 'checked' : ''} />
                  <span>Diskon / Manual Fee</span>
                </label>
                ${it.Fee_Diskon === 'Ya'
                  ? `<input type="number" class="input line-fee-manual" data-idx="${idx}" style="width:120px;min-height:32px;" value="${it.Fee_Final}" />`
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
      const id = document.getElementById('ofCatalogPick').value;
      if (!id) return;
      const item = window.appState.items.find(x => x.ID_Item === id);
      if (!item) return;
      if (item.Status !== 'Available') window.UI.toast(`Peringatan: "${item.Nama}" berstatus Tidak Available!`, 'warn');
      draft.items.push({
        ID_Item: item.ID_Item, Nama_Snapshot: item.Nama, Qty: 1, Harga_Satuan: Number(item.Harga_Satuan) || 0,
        Berat_Snapshot: Number(item.Berat_gram) || 0, AddOn_Snapshot: item.Tipe_AddOn || '', Fee_Diskon: 'Tidak', Fee_Final: 0
      });
      renderLines();
    };

    document.getElementById('btnAddManualLine').onclick = () => {
      draft.items.push({ ID_Item: 'MANUAL', Nama_Snapshot: 'Barang Titipan Manual', Qty: 1, Harga_Satuan: 100000, Berat_Snapshot: 100, AddOn_Snapshot: '', Fee_Diskon: 'Tidak', Fee_Final: 0 });
      renderLines();
    };

    document.getElementById('btnQuickNewMbr').onclick = () => {
      openMemberModal(null, (created) => {
        draft.ID_Member = created.ID_Member;
        document.getElementById('ofMember').innerHTML = window.appState.members.map(m => `<option value="${m.ID_Member}" ${draft.ID_Member === m.ID_Member ? 'selected' : ''}>${window.UI.esc(m.Nama)}</option>`).join('');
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
        items: draft.items
      };

      try {
        if (window.API.isDemoMode()) {
          const oid = payload.ID_Order || ('ORD-' + Date.now().toString().slice(-5));
          const totH = draft.items.reduce((s, i) => s + i.Harga_Satuan * i.Qty, 0);
          const totF = draft.items.reduce((s, i) => s + i.Fee_Final, 0);
          const ordRec = Object.assign({ Status_Kirim: 'Belum dikirim', Tgl_Bayar: payload.Status_Bayar === 'Lunas' ? new Date().toISOString().slice(0, 16) : '', Link_Bukti: '' }, payload, { ID_Order: oid, Total_Harga: totH, Total_Fee: totF, Total_Bayar: totH + totF });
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
        window.location.hash = '#orders';
      } catch (err) {
        window.UI.toast('Gagal menyimpan: ' + err.message, 'err');
        btn.disabled = false; btn.textContent = 'Simpan Pesanan';
      }
    };
  }

  // ==========================================================================
  // 7. REKAP PEMBAYARAN (OPTIMISTIC TANDAI LUNAS + OPSIONAL BUKTI)
  // ==========================================================================
  function renderPayments() {
    const main = document.getElementById('adminMain');
    const orders = eventOrders();
    const totalTertagih = orders.reduce((s, o) => s + Number(o.Total_Bayar || 0), 0);
    const lunasOrders = orders.filter(o => o.Status_Bayar === 'Lunas');
    const totalTerbayar = lunasOrders.reduce((s, o) => s + Number(o.Total_Bayar || 0), 0);

    main.innerHTML = `
      <div class="page-head">
        <div><h1 class="h-serif">Rekap Pembayaran Jastip</h1><p>Tandai lunas instan (dengan atau tanpa unggah bukti transfer).</p></div>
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
              ${orders.map(o => {
                const m = memberById(o.ID_Member);
                return `<tr>
                  <td><strong>${window.UI.esc(m.Nama)}</strong><div class="field-hint">${window.UI.esc(o.ID_Order)}</div></td>
                  <td class="tabular"><strong>${window.UI.rp(o.Total_Bayar)}</strong></td>
                  <td>${window.UI.statusBadge(o.Status_Bayar)}</td>
                  <td>${window.UI.esc(o.Tgl_Bayar || '-')}</td>
                  <td>${o.Link_Bukti ? `<a href="${window.UI.esc(o.Link_Bukti)}" target="_blank" rel="noopener" style="color:var(--primary);font-weight:600;">Lihat Bukti</a>` : '-'}</td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn ${o.Status_Bayar === 'Lunas' ? 'btn-light' : 'btn-primary'} btn-xs btn-toggle-pay" data-id="${o.ID_Order}">
                      ${o.Status_Bayar === 'Lunas' ? 'Ubah ke Belum' : 'Tandai Lunas'}
                    </button>
                    <label class="btn btn-secondary btn-xs" style="cursor:pointer;">Bukti<input type="file" class="in-bukti" data-id="${o.ID_Order}" accept="image/*" hidden /></label>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    main.querySelectorAll('.btn-toggle-pay').forEach(b => {
      b.onclick = () => {
        const o = window.appState.orders.find(x => x.ID_Order === b.dataset.id);
        if (!o) return;
        o.Status_Bayar = o.Status_Bayar === 'Lunas' ? 'Belum' : 'Lunas';
        o.Tgl_Bayar = o.Status_Bayar === 'Lunas' ? new Date().toLocaleString('id-ID') : '';
        window.Store.persistLocal();
        renderPayments();
        window.UI.toast(`${o.ID_Order} → ${o.Status_Bayar}`);
        window.API.post('updatePayment', { ID_Order: o.ID_Order, Status_Bayar: o.Status_Bayar, Tgl_Bayar: o.Tgl_Bayar }).catch(err => window.UI.toast(err.message, 'err'));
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
          window.API.post('updatePayment', { ID_Order: o.ID_Order, Status_Bayar: 'Lunas', Tgl_Bayar: o.Tgl_Bayar, Link_Bukti: url });
        } catch (err) { window.UI.toast(err.message, 'err'); }
      };
    });
  }

  // ==========================================================================
  // 8. REKAP PENGIRIMAN (COD / EKSPEDISI + RESI)
  // ==========================================================================
  function renderShipping() {
    const main = document.getElementById('adminMain');
    const orders = eventOrders();
    main.innerHTML = `
      <div class="page-head">
        <div><h1 class="h-serif">Rekap Pengiriman &amp; Logistik</h1><p>Filter berdasarkan metode COD/Ekspedisi dan perbarui nomor resi secara cepat.</p></div>
      </div>
      <div class="card">
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <select id="shMethodF" class="select" style="width:auto;min-height:38px;"><option value="Semua">Metode: Semua</option><option value="COD">COD</option><option value="Ekspedisi">Ekspedisi</option></select>
          <select id="shStatusF" class="select" style="width:auto;min-height:38px;"><option value="Semua">Status: Semua</option><option value="Belum dikirim">Belum dikirim</option><option value="Dikirim">Dikirim/Diserahkan</option><option value="Selesai">Selesai</option></select>
        </div>
        <div class="table-wrap" id="shipTableWrap"></div>
      </div>
    `;

    function draw() {
      const mf = document.getElementById('shMethodF').value;
      const sf = document.getElementById('shStatusF').value;
      const list = orders.filter(o => (mf === 'Semua' || o.Metode_Kirim === mf) && (sf === 'Semua' || o.Status_Kirim === sf));
      document.getElementById('shipTableWrap').innerHTML = `
        <table class="table">
          <thead><tr><th>Member &amp; Alamat</th><th>Metode</th><th>Ekspedisi &amp; Resi</th><th>Status Kirim</th><th>Aksi</th></tr></thead>
          <tbody>
            ${list.map(o => {
              const m = memberById(o.ID_Member);
              return `<tr>
                <td><strong>${window.UI.esc(m.Nama)}</strong> (${o.ID_Order})<div class="field-hint">${window.UI.esc(m.Alamat || '-')}</div></td>
                <td><span class="badge badge-act">${window.UI.esc(o.Metode_Kirim)}</span></td>
                <td>${window.UI.esc(o.Ekspedisi || '-')}<div class="field-hint">${window.UI.esc(o.No_Resi || '-')}</div></td>
                <td>${window.UI.statusBadge(o.Status_Kirim)}</td>
                <td><button type="button" class="btn btn-light btn-xs btn-edit-ship" data-id="${o.ID_Order}">Update Resi / Status</button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      `;
      document.querySelectorAll('.btn-edit-ship').forEach(b => {
        b.onclick = () => {
          const o = window.appState.orders.find(x => x.ID_Order === b.dataset.id);
          window.UI.openModal(
            `Pengiriman ${o.ID_Order}`,
            `<form id="shipModalForm" class="form-grid">
              <div><label class="field-label">Metode Kirim</label>
                <select name="Metode_Kirim" class="select"><option value="Ekspedisi" ${o.Metode_Kirim === 'Ekspedisi' ? 'selected' : ''}>Ekspedisi</option><option value="COD" ${o.Metode_Kirim === 'COD' ? 'selected' : ''}>COD</option></select>
              </div>
              <div><label class="field-label">Status Kirim</label>
                <select name="Status_Kirim" class="select">
                  <option value="Belum dikirim" ${o.Status_Kirim === 'Belum dikirim' ? 'selected' : ''}>Belum dikirim</option>
                  <option value="Dikirim" ${o.Status_Kirim === 'Dikirim' ? 'selected' : ''}>Dikirim/Diserahkan</option>
                  <option value="Selesai" ${o.Status_Kirim === 'Selesai' ? 'selected' : ''}>Selesai</option>
                </select>
              </div>
              <div><label class="field-label">Ekspedisi</label><input name="Ekspedisi" class="input" value="${window.UI.esc(o.Ekspedisi || '')}" /></div>
              <div><label class="field-label">Nomor Resi</label><input name="No_Resi" class="input" value="${window.UI.esc(o.No_Resi || '')}" /></div>
            </form>`,
            `<button type="button" class="btn btn-ghost btn-sm" onclick="UI.closeModal()">Batal</button>
             <button type="button" class="btn btn-hero btn-sm" id="btnSaveShipModal">Simpan</button>`
          );
          document.getElementById('btnSaveShipModal').onclick = () => {
            const fd = Object.fromEntries(new FormData(document.getElementById('shipModalForm')));
            Object.assign(o, fd);
            window.Store.persistLocal();
            window.UI.closeModal();
            renderShipping();
            window.UI.toast('Pengiriman diperbarui');
            window.API.post('updateShipping', Object.assign({ ID_Order: o.ID_Order }, fd)).catch(err => window.UI.toast(err.message, 'err'));
          };
        };
      });
    }
    draw();
    document.getElementById('shMethodF').onchange = draw;
    document.getElementById('shStatusF').onchange = draw;
  }

  // ==========================================================================
  // 9. NOTA & INVOICE (TEKS WHATSAPP + PDF GOLD RESMI)
  // ==========================================================================
  function renderInvoices(preselectId) {
    const main = document.getElementById('adminMain');
    const orders = eventOrders();
    const selId = preselectId || (orders[0] && orders[0].ID_Order) || '';

    main.innerHTML = `
      <div class="page-head">
        <div><h1 class="h-serif">Nota &amp; Invoice Jastip</h1><p>Salin teks WhatsApp siap kirim atau unduh PDF Nota tema gold elegan.</p></div>
        <select id="invOrderSelect" class="select" style="max-width:340px;">
          ${orders.map(o => `<option value="${o.ID_Order}" ${o.ID_Order === selId ? 'selected' : ''}>${o.ID_Order} — ${window.UI.esc(memberById(o.ID_Member).Nama)} (${window.UI.rp(o.Total_Bayar)})</option>`).join('')}
        </select>
      </div>
      <div id="invoiceContentArea"></div>
    `;

    function drawInvoice(id) {
      const area = document.getElementById('invoiceContentArea');
      const o = window.appState.orders.find(x => x.ID_Order === id);
      if (!o) { area.innerHTML = '<div class="card"><p class="text-sec">Pilih pesanan untuk melihat nota.</p></div>'; return; }
      const m = memberById(o.ID_Member);
      const ev = eventById(o.ID_Event);
      const items = window.appState.orderItems.filter(oi => oi.ID_Order === o.ID_Order);
      const waText = window.Store.renderWhatsAppInvoice(o.ID_Order);
      const st = window.appState.settings;

      area.innerHTML = `
        <div class="two-col-eq">
          <div class="card no-print">
            <h3 class="h-serif" style="font-size:18px;margin-bottom:10px;">Pratinjau Teks WhatsApp</h3>
            <div class="wa-preview"><div class="wa-bubble" id="waBubbleText">${window.UI.esc(waText)}</div></div>
            <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" id="btnCopyWa">Salin Teks WhatsApp</button>
              <a href="${window.UI.waLink(m.No_WhatsApp, waText)}" target="_blank" rel="noopener" class="btn btn-wa btn-sm">Buka WhatsApp</a>
            </div>
          </div>

          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;" class="no-print">
              <h3 class="h-serif" style="font-size:18px;">Pratinjau Faktur PDF (Gold Theme)</h3>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn-hero btn-sm" id="btnDownloadPdf">Unduh PDF Nota</button>
                <button type="button" class="btn btn-light btn-sm" onclick="window.print()">Cetak</button>
              </div>
            </div>
            <div class="invoice-paper">
              <div style="display:flex;justify-content:space-between;border-bottom:2px solid var(--primary);padding-bottom:12px;margin-bottom:14px;">
                <div>
                  <div class="brand-script" style="font-size:30px;">${window.UI.esc(st.Nama_Toko)}</div>
                  <div class="field-hint">${window.UI.esc(st.Tagline)}</div>
                </div>
                <div style="text-align:right;">
                  <strong style="color:var(--primary);">NOTA JASTIP</strong>
                  <div class="field-hint">${window.UI.esc(o.ID_Order)}</div>
                  <div style="margin-top:4px;">${window.UI.statusBadge(o.Status_Bayar)}</div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:14px;">
                <div><div class="field-hint">Kepada:</div><strong>${window.UI.esc(m.Nama)}</strong><div>${window.UI.esc(m.Instagram || m.No_WhatsApp)}</div></div>
                <div style="text-align:right;"><div class="field-hint">Event:</div><strong>${window.UI.esc(ev.Nama_Event)}</strong><div>${window.UI.esc(o.Metode_Kirim)}</div></div>
              </div>
              <table class="table" style="font-size:12.5px;">
                <thead><tr><th>Barang</th><th>Qty</th><th>Harga</th><th>Fee</th><th>Subtotal</th></tr></thead>
                <tbody>
                  ${items.map(it => `<tr>
                    <td><strong>${window.UI.esc(it.Nama_Snapshot)}</strong>${it.Fee_Diskon === 'Ya' ? `<div class="field-hint" style="color:var(--primary);">Fee diskon dari ${window.UI.rp(it.Fee_Hitung)}</div>` : ''}</td>
                    <td>${it.Qty}x</td>
                    <td class="tabular">${window.UI.rp(it.Harga_Satuan * it.Qty)}</td>
                    <td class="tabular">${window.UI.rp(it.Fee_Final)}</td>
                    <td class="tabular"><strong>${window.UI.rp(it.Subtotal)}</strong></td>
                  </tr>`).join('')}
                </tbody>
              </table>
              <div class="card-ivory" style="padding:12px;border-radius:12px;margin-top:14px;border:1px solid var(--border);">
                <div style="display:flex;justify-content:space-between;font-size:13px;"><span>Total Barang</span><span>${window.UI.rp(o.Total_Harga)}</span></div>
                <div style="display:flex;justify-content:space-between;font-size:13px;"><span>Total Fee Jastip</span><span>${window.UI.rp(o.Total_Fee)}</span></div>
                <div style="display:flex;justify-content:space-between;font-weight:700;font-size:17px;color:var(--primary-dark);margin-top:6px;"><span>TOTAL BAYAR</span><span>${window.UI.rp(o.Total_Bayar)}</span></div>
              </div>
              <div style="margin-top:12px;font-size:11.5px;white-space:pre-line;color:var(--text-secondary);">${window.UI.esc(st.Rekening_Info)}</div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('btnCopyWa').onclick = () => {
        navigator.clipboard.writeText(waText).then(() => window.UI.toast('Teks WhatsApp disalin!'));
      };
      document.getElementById('btnDownloadPdf').onclick = async () => {
        if (window.API.isDemoMode()) {
          window.UI.toast('Mode Pratinjau: Gunakan tombol Cetak -> Save as PDF', 'warn');
          window.print();
          return;
        }
        const btn = document.getElementById('btnDownloadPdf');
        btn.disabled = true; btn.textContent = 'Membuat PDF...';
        try {
          const res = await window.API.post('generateInvoicePdf', { ID_Order: o.ID_Order });
          const link = document.createElement('a');
          link.href = 'data:application/pdf;base64,' + res.data.base64Pdf;
          link.download = res.data.fileName;
          link.click();
          window.UI.toast('PDF Nota berhasil diunduh & diarsipkan ke Drive');
        } catch (err) { window.UI.toast(err.message, 'err'); }
        finally { btn.disabled = false; btn.textContent = 'Unduh PDF Nota'; }
      };
    }

    drawInvoice(selId);
    document.getElementById('invOrderSelect').onchange = (e) => drawInvoice(e.target.value);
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
            <h3 class="h-serif" style="font-size:18px;margin-bottom:12px;">Tiering Fee Berdasarkan Harga Barang</h3>
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>Label</th><th>Min (Rp)</th><th>Max (0=&infin;)</th><th>Tipe</th><th>Nilai</th></tr></thead>
                <tbody>
                  ${tiers.map(t => `<tr>
                    <td><input class="input fee-inp" data-id="${t.ID_Rule}" data-f="Label" style="min-height:36px;" value="${window.UI.esc(t.Label)}" /></td>
                    <td><input type="number" class="input fee-inp" data-id="${t.ID_Rule}" data-f="Min_Harga" style="min-height:36px;width:105px;" value="${t.Min_Harga}" /></td>
                    <td><input type="number" class="input fee-inp" data-id="${t.ID_Rule}" data-f="Max_Harga" style="min-height:36px;width:105px;" value="${t.Max_Harga}" /></td>
                    <td><select class="select fee-inp" data-id="${t.ID_Rule}" data-f="Tipe_Fee" style="min-height:36px;width:105px;"><option value="Nominal" ${t.Tipe_Fee === 'Nominal' ? 'selected' : ''}>Nominal</option><option value="Persen" ${t.Tipe_Fee === 'Persen' ? 'selected' : ''}>Persen %</option></select></td>
                    <td><input type="number" class="input fee-inp" data-id="${t.ID_Rule}" data-f="Nilai" style="min-height:36px;width:95px;" value="${t.Nilai}" /></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h3 class="h-serif" style="font-size:18px;margin-bottom:12px;">Add-on Handling</h3>
            <div class="form-grid">
              ${addons.map(a => `
                <div class="card-ivory" style="padding:14px;border-radius:14px;border:1px solid var(--border);">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <strong>${window.UI.esc(a.Label)}</strong>
                    <label class="switch"><input type="checkbox" class="fee-chk" data-id="${a.ID_Rule}" ${a.Aktif !== 'Tidak' ? 'checked' : ''} /><span class="slider"></span></label>
                  </div>
                  <input type="number" class="input fee-inp" data-id="${a.ID_Rule}" data-f="Nilai" style="min-height:36px;" value="${a.Nilai}" />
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
            <div><label class="field-label">Harga Barang (Rp)</label><input id="calcHarga" type="number" class="input" value="85000" /></div>
            <div><label class="field-label">Berat Barang (gram)</label><input id="calcBerat" type="number" class="input" value="250" /></div>
            <div><label class="field-label">Add-on</label>
              <select id="calcAddon" class="select">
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

    document.getElementById('btnSaveFeeAll').onclick = () => {
      window.Store.persistLocal();
      window.UI.toast('Aturan fee disimpan');
      window.API.post('saveFeeRules', { rules: window.appState.feeRules }).catch(err => window.UI.toast(err.message, 'err'));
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
          <label class="field-label">Klik chip untuk menyisipkan kode isian:</label>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${vars.map(v => `<button type="button" class="chip-var" data-v="${v}">${v}</button>`).join('')}
          </div>
          <textarea id="tplTextarea" class="textarea" style="min-height:320px;font-family:monospace;font-size:13px;">${window.UI.esc(st.Template_WA || window.Store.DEFAULT_TEMPLATE_WA)}</textarea>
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
      window.appState.settings.Template_WA = ta.value;
      window.Store.persistLocal();
      window.UI.toast('Template nota disimpan');
      window.API.post('saveSettings', { Template_WA: ta.value }).catch(err => window.UI.toast(err.message, 'err'));
    };
  }

  // ==========================================================================
  // 12. PENGATURAN, KELOLA ADMIN & MODUL MIGRASI DATABASE (GAS-MIGRASI-DATABASE)
  // ==========================================================================
  let activeSetTab = 'profil';

  function renderSettings() {
    const main = document.getElementById('adminMain');
    const st = window.appState.settings;

    main.innerHTML = `
      <div class="page-head">
        <div><h1 class="h-serif">Pengaturan &amp; Manajemen Admin</h1><p>Kelola profil toko, rekening pembayaran, tim admin, dan utilitas migrasi database.</p></div>
      </div>
      <div class="tab-bar">
        <button type="button" class="tab-pill ${activeSetTab === 'profil' ? 'active' : ''}" data-tab="profil">Profil &amp; Rekening</button>
        <button type="button" class="tab-pill ${activeSetTab === 'admins' ? 'active' : ''}" data-tab="admins">Kelola Admin &amp; Sandi</button>
        <button type="button" class="tab-pill ${activeSetTab === 'migrasi' ? 'active' : ''}" data-tab="migrasi">Migrasi Database</button>
      </div>
      <div id="settingsTabBody"></div>
    `;

    main.querySelectorAll('.tab-pill').forEach(p => {
      p.onclick = () => { activeSetTab = p.dataset.tab; renderSettings(); };
    });

    const body = document.getElementById('settingsTabBody');

    if (activeSetTab === 'profil') {
      body.innerHTML = `
        <div class="card">
          <form id="settingsProfilForm" class="form-grid">
            <div><label class="field-label">Nama Toko / Brand</label><input name="Nama_Toko" class="input" value="${window.UI.esc(st.Nama_Toko)}" /></div>
            <div><label class="field-label">Tagline</label><input name="Tagline" class="input" value="${window.UI.esc(st.Tagline)}" /></div>
            <div><label class="field-label">Instagram</label><input name="Instagram" class="input" value="${window.UI.esc(st.Instagram)}" /></div>
            <div><label class="field-label">WhatsApp Utama</label><input name="WhatsApp" class="input" value="${window.UI.esc(st.WhatsApp)}" /></div>
            <div class="form-full"><label class="field-label">Alamat Hub Pengiriman</label><input name="Alamat" class="input" value="${window.UI.esc(st.Alamat)}" /></div>
            <div class="form-full"><label class="field-label">Info Rekening Bank / E-Wallet / QRIS</label><textarea name="Rekening_Info" class="textarea">${window.UI.esc(st.Rekening_Info)}</textarea></div>
            <div class="form-full"><label class="field-label">Teks Penutup Nota</label><textarea name="Teks_Penutup" class="textarea">${window.UI.esc(st.Teks_Penutup)}</textarea></div>
            <div class="form-full"><button type="submit" class="btn btn-hero">Simpan Pengaturan</button></div>
          </form>
        </div>
      `;
      document.getElementById('settingsProfilForm').onsubmit = (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target));
        Object.assign(window.appState.settings, fd);
        window.Store.persistLocal();
        window.UI.toast('Pengaturan profil disimpan');
        window.API.post('saveSettings', fd).catch(err => window.UI.toast(err.message, 'err'));
      };
    } else if (activeSetTab === 'admins') {
      body.innerHTML = `
        <div class="two-col-eq">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <h3 class="h-serif" style="font-size:18px;">Daftar Akun Admin</h3>
              <button type="button" class="btn btn-primary btn-xs" id="btnAddAdmin">+ Tambah Admin</button>
            </div>
            <table class="table">
              <thead><tr><th>Nama &amp; Email</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                ${(window.appState.admins || []).map(a => `<tr>
                  <td><strong>${window.UI.esc(a.Nama)}</strong><div class="field-hint">${window.UI.esc(a.Email)}</div></td>
                  <td>${window.UI.statusBadge(a.Status_Aktif)}</td>
                  <td><button type="button" class="btn btn-light btn-xs btn-reset-adm" data-email="${window.UI.esc(a.Email)}">Reset Sandi</button></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
          <div class="card">
            <h3 class="h-serif" style="font-size:18px;margin-bottom:12px;">Ganti Kata Sandi Sendiri</h3>
            <form id="changePassForm" style="display:flex;flex-direction:column;gap:12px;">
              <div><label class="field-label">Kata Sandi Lama</label><input name="oldPassword" type="password" class="input" required /></div>
              <div><label class="field-label">Kata Sandi Baru (min. 6 karakter)</label><input name="newPassword" type="password" class="input" required minlength="6" /></div>
              <button type="submit" class="btn btn-hero btn-sm">Perbarui Kata Sandi</button>
            </form>
          </div>
        </div>
      `;
      document.getElementById('btnAddAdmin').onclick = () => {
        window.UI.openModal('Tambah Admin Baru', `
          <form id="newAdminForm" style="display:flex;flex-direction:column;gap:12px;">
            <div><label class="field-label">Nama</label><input name="Nama" class="input" required /></div>
            <div><label class="field-label">Email</label><input name="Email" type="email" class="input" required /></div>
            <div><label class="field-label">Kata Sandi Awal</label><input name="NewPassword" type="password" class="input" required minlength="6" /></div>
          </form>
        `, `<button type="button" class="btn btn-ghost btn-sm" onclick="UI.closeModal()">Batal</button><button type="button" class="btn btn-hero btn-sm" id="btnSaveNewAdm">Simpan</button>`);
        document.getElementById('btnSaveNewAdm').onclick = async () => {
          const fd = Object.fromEntries(new FormData(document.getElementById('newAdminForm')));
          try {
            const res = await window.API.post('saveAdmin', fd);
            if (res.data && Array.isArray(res.data)) window.appState.admins = res.data;
            else window.appState.admins.push({ Email: fd.Email, Nama: fd.Nama, Status_Aktif: 'Aktif', Role: 'Admin' });
            window.Store.persistLocal();
            window.UI.closeModal();
            renderSettings();
            window.UI.toast('Admin baru ditambahkan');
          } catch (err) { window.UI.toast(err.message, 'err'); }
        };
      };
      body.querySelectorAll('.btn-reset-adm').forEach(b => {
        b.onclick = async () => {
          const np = prompt(`Masukkan kata sandi baru untuk ${b.dataset.email} (min. 6 karakter):`);
          if (!np || np.length < 6) return;
          try { await window.API.post('saveAdmin', { Email: b.dataset.email, NewPassword: np }); window.UI.toast('Kata sandi admin direset'); }
          catch (err) { window.UI.toast(err.message, 'err'); }
        };
      });
      document.getElementById('changePassForm').onsubmit = async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target));
        try { await window.API.post('changePassword', fd); window.UI.toast('Kata sandi berhasil diubah'); e.target.reset(); }
        catch (err) { window.UI.toast(err.message, 'err'); }
      };
    } else if (activeSetTab === 'migrasi') {
      const sheets = ['Events', 'Items', 'Members', 'Orders', 'OrderItems', 'Config_Fee', 'Settings'];
      body.innerHTML = `
        <div class="card">
          <h3 class="h-serif" style="font-size:19px;margin-bottom:6px;">Migrasi / Sinkronisasi Database (Sheets &rarr; Sheets)</h3>
          <p class="field-hint" style="margin-bottom:14px;">Spreadsheet sumber <strong>hanya dibaca</strong> (tidak disentuh). Aman diulang (idempoten) dan mendukung delta sync. Pastikan spreadsheet lama milik akun Google yang sama.</p>
          <div class="form-grid">
            <div class="form-full">
              <label class="field-label">URL atau ID Google Spreadsheet Lama</label>
              <input id="migSource" class="input" placeholder="https://docs.google.com/spreadsheets/d/xxxx/edit atau ID saja" />
            </div>
            <div class="form-full">
              <label class="field-label">Pilih Sheet yang Akan Diimpor:</label>
              <div style="display:flex;flex-wrap:wrap;gap:12px;">
                ${sheets.map(s => `<label style="display:inline-flex;align-items:center;gap:6px;"><input type="checkbox" class="mig-sheet" value="${s}" checked /> ${s}</label>`).join('')}
              </div>
            </div>
            <div class="form-full">
              <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;">
                <input type="checkbox" id="migOverwrite" /> <span>Timpa data yang sudah ada di app baru (default OFF agar keputusan baru tidak tertimpa)</span>
              </label>
            </div>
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
            box.innerHTML = '<div class="card-ivory" style="padding:14px;border-radius:12px;">Mode Pratinjau Lokal: Deploy backend GAS &amp; isi <code>GAS_URL</code> di <code>js/config.js</code> untuk menjalankan migrasi Spreadsheet nyata.</div>';
            return;
          }
          const res = await window.API.post('migrateDatabase', { source, sheets: selected, dryRun, overwrite });
          const rep = res.data.report || {};
          box.innerHTML = `
            <div class="card-ivory" style="padding:16px;border-radius:14px;border:1px solid var(--border);">
              <strong>${dryRun ? 'Hasil Pemindaian (Dry-Run — Belum Menulis)' : 'Hasil Import Selesai'} — Sumber: ${window.UI.esc(res.data.source.name)}</strong>
              <table class="table" style="margin-top:10px;">
                <thead><tr><th>Sheet</th><th>Di App Lama</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead>
                <tbody>
                  ${Object.keys(rep).map(k => `<tr><td><strong>${k}</strong></td><td>${rep[k].source}</td><td style="color:var(--st-ok-tx);font-weight:700;">+${rep[k].inserted}</td><td>${rep[k].updated}</td><td>${rep[k].skipped}</td></tr>`).join('')}
                </tbody>
              </table>
              ${(res.data.warnings || []).length ? `<div class="field-hint" style="margin-top:10px;">Catatan: ${res.data.warnings.map(window.UI.esc).join(' • ')}</div>` : ''}
            </div>
          `;
          if (!dryRun) { await window.Store.refreshAdmin(); window.UI.toast('Migrasi selesai & data diperbarui'); }
        } catch (err) {
          box.innerHTML = `<div class="login-error">${window.UI.esc(err.message)}</div>`;
        }
      }
      document.getElementById('btnMigDryRun').onclick = () => executeMig(true);
      document.getElementById('btnMigRun').onclick = () => executeMig(false);
    }
  }

  return {
    renderDashboard, renderEvents, renderCatalogAdmin, renderImportExcel,
    renderMembers, renderOrders, renderOrderForm, renderPayments,
    renderShipping, renderInvoices, renderFeeRules, renderTemplateNota, renderSettings
  };
})();
