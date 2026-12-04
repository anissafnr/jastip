// ============================================================================
// UI TOOLKIT — PAGINATION, DESC SORT, TOAST, MODAL, FORMATTERS, SVG ICONS
// ============================================================================
window.UI = (function () {
  function rp(n) { return 'Rp' + Math.round(Number(n || 0)).toLocaleString('id-ID'); }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;').replace(/`/g, '&#96;');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // F-06: Sanitasi nilai string sebelum diekspor ke XLSX agar formula (=, +, -, @) tidak dieksekusi Excel
  function safeSheetValue(val) {
    if (typeof val !== 'string') return val;
    if (/^[=+\-@\t\r]/.test(val)) return "'" + val;
    return val;
  }

  function sanitizeSheetRow(obj) {
    const clean = {};
    Object.keys(obj || {}).forEach(k => {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      clean[k] = safeSheetValue(obj[k]);
    });
    return clean;
  }

  function extractDriveId(url) {
    let s = String(url || '').trim();
    if (!s) return '';
    const hyp = s.match(/^=?HYPERLINK\(\s*"([^"]+)"/i);
    if (hyp) s = hyp[1].trim();
    let m = s.match(/drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/|open\?[^#]*id=|uc\?[^#]*id=|thumbnail\?[^#]*id=)([A-Za-z0-9_-]{20,})/);
    if (m) return m[1];
    m = s.match(/drive\.usercontent\.google\.com\/download\?[^#]*id=([A-Za-z0-9_-]{20,})/);
    if (m) return m[1];
    m = s.match(/docs\.google\.com\/uc\?[^#]*id=([A-Za-z0-9_-]{20,})/);
    if (m) return m[1];
    m = s.match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{20,})/);
    if (m) return m[1];
    return '';
  }

  function imgUrl(url) {
    let s = String(url || '').trim();
    if (!s) return '';
    const hyp = s.match(/^=?HYPERLINK\(\s*"([^"]+)"/i);
    if (hyp) s = hyp[1].trim();
    if (s.startsWith('data:image/') || s.startsWith('blob:')) return s;
    const id = extractDriveId(s);
    if (id) return 'https://lh3.googleusercontent.com/d/' + id + '=w1000';
    return s;
  }

  // F-08 & Image Resilience: Auto-retry 3 endpoint Google Drive + fallback placeholder tanpa inline handler
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    const rawSrc = t.dataset.origSrc || t.getAttribute('src') || '';
    const driveId = extractDriveId(rawSrc);
    const step = Number(t.dataset.imgTry || '0');
    if (driveId && step < 2) {
      t.dataset.origSrc = rawSrc;
      t.dataset.imgTry = String(step + 1);
      t.referrerPolicy = 'no-referrer';
      t.src = step === 0
        ? ('https://drive.google.com/thumbnail?id=' + driveId + '&sz=w1000')
        : ('https://drive.google.com/uc?export=view&id=' + driveId);
      return;
    }
    if (t.classList.contains('js-img-fallback')) {
      t.style.display = 'none';
      if (t.nextElementSibling) {
        t.nextElementSibling.style.display = t.dataset.fallbackDisplay || 'flex';
      }
    }
  }, true);

  function toast(msg, type = 'ok') {
    const c = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 220); }, 3200);
  }

  function openModal(title, bodyHtml, footerHtml = '') {
    const ov = document.getElementById('modalOverlay');
    const card = document.getElementById('modalCard');
    card.innerHTML = `
      <div class="modal-head">
        <h3 class="h-serif" style="font-size:20px;">${esc(title)}</h3>
        <button type="button" class="icon-btn" id="btnCloseModal" aria-label="Tutup">&times;</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-foot">${footerHtml}</div>` : ''}
    `;
    ov.classList.remove('hidden');
    document.getElementById('btnCloseModal').onclick = closeModal;
    card.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', closeModal);
    });
    ov.onclick = (e) => { if (e.target === ov) closeModal(); };
  }

  function closeModal() { document.getElementById('modalOverlay').classList.add('hidden'); }

  function debounce(fn, wait = 180) {
    let t;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), wait); };
  }

  function waLink(phone, text) {
    let p = String(phone || '').replace(/[^\d]/g, '');
    if (p.startsWith('0')) p = '62' + p.slice(1);
    return `https://wa.me/${p}?text=${encodeURIComponent(text || '')}`;
  }

  function statusBadge(status) {
    const s = String(status || '');
    if (['Available', 'Lunas', 'Selesai', 'Aktif', 'Valid'].includes(s)) return `<span class="badge badge-ok">${esc(s)}</span>`;
    if (['Dikirim', 'Dikirim/Diserahkan'].includes(s)) return `<span class="badge badge-ship">${esc(s)}</span>`;
    if (['Belum', 'Belum Lunas', 'Belum dikirim', 'Warning'].includes(s)) return `<span class="badge badge-warn">${esc(s)}</span>`;
    if (['Tidak Available', 'Draft', 'Tidak'].includes(s)) return `<span class="badge badge-off">${esc(s)}</span>`;
    return `<span class="badge badge-act">${esc(s)}</span>`;
  }

  // Sort DESC: konten terakhir diinput tampil paling atas
  function sortDesc(arr) {
    return [...(arr || [])].map((item, idx) => ({ item, idx })).sort((a, b) => {
      const ta = a.item && a.item.Created_At ? Date.parse(a.item.Created_At) : NaN;
      const tb = b.item && b.item.Created_At ? Date.parse(b.item.Created_At) : NaN;
      if (!isNaN(ta) && !isNaN(tb) && ta !== tb) return tb - ta;
      if (!isNaN(ta) && isNaN(tb)) return -1;
      if (isNaN(ta) && !isNaN(tb)) return 1;
      return a.idx - b.idx; // pertahankan urutan terbaru (unshift) jika belum ada Created_At
    }).map(x => x.item);
  }

  function paginate(list, currentPage = 1, pageSize = 10) {
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(Math.max(1, Number(currentPage) || 1), totalPages);
    const startIdx = (page - 1) * pageSize;
    const items = list.slice(startIdx, startIdx + pageSize);
    return {
      items, page, pageSize, total, totalPages,
      start: total ? startIdx + 1 : 0,
      end: Math.min(startIdx + pageSize, total)
    };
  }

  function paginationHtml(meta, label = 'data', idAttr = 'pgWrap') {
    if (!meta || meta.total === 0) return '';
    const { page, totalPages, start, end, total } = meta;
    const pages = [];
    for (let p = 1; p <= totalPages; p++) {
      if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
      else if (pages[pages.length - 1] !== '...') pages.push('...');
    }
    return `
      <div class="pagination-bar" data-pg-wrap="${idAttr}">
        <span>Menampilkan <strong>${start}–${end}</strong> dari <strong>${total}</strong> ${esc(label)}</span>
        ${totalPages > 1 ? `
          <div class="pagination-pages">
            <button type="button" class="pg-btn" data-pg="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Halaman Sebelumnya">&lsaquo;</button>
            ${pages.map(p => p === '...'
              ? `<span class="pg-ellipsis">&hellip;</span>`
              : `<button type="button" class="pg-btn ${p === page ? 'active' : ''}" data-pg="${p}">${p}</button>`
            ).join('')}
            <button type="button" class="pg-btn" data-pg="${page + 1}" ${page >= totalPages ? 'disabled' : ''} aria-label="Halaman Berikutnya">&rsaquo;</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function bindPagination(containerEl, onChange) {
    if (!containerEl) return;
    containerEl.querySelectorAll('.pg-btn[data-pg]').forEach(btn => {
      btn.onclick = () => {
        if (btn.disabled) return;
        const nextPage = Number(btn.dataset.pg);
        if (!isNaN(nextPage)) onChange(nextPage);
      };
    });
  }

  const ICONS = {
    dashboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>',
    events: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    catalog: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    import: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="m9 15 3-3 3 3"/></svg>',
    members: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    orders: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>',
    payments: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
    shipping: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
    invoices: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/></svg>',
    fee: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1"/><path d="M12 6v2"/><path d="M12 16v2"/></svg>',
    template: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    settings: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
  };

  return { rp, esc, clone, extractDriveId, imgUrl, safeSheetValue, sanitizeSheetRow, toast, openModal, closeModal, debounce, waLink, statusBadge, sortDesc, paginate, paginationHtml, bindPagination, ICONS };
})();
