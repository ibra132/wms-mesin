// Grafik SVG ringan tanpa CDN pemblokir render.
window.WMS_CHARTS = {
  barLocators(container, items, labels) {
    if (!container) return;
    if (!items.length) {
      container.innerHTML = `<div class="empty-state"><p>${labels.empty || 'Belum ada data lokator.'}</p></div>`;
      return;
    }
    const max = Math.max(1, ...items.map(i => i.qty));
    const rows = items.map(item => {
      const pct = item.qty > 0 ? Math.max(2, Math.round((item.qty / max) * 100)) : 0;
      const color = item.kategori === 'Rusak' ? '#dc2626' : item.kategori === 'Eksternal' ? '#d97706' : '#2563eb';
      return `
        <div style="display:grid;grid-template-columns:120px 1fr 48px;align-items:center;gap:8px;margin-bottom:8px;">
          <span style="font-size:12px;font-weight:600;color:#334155;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeAttr(item.label)}">${escapeHtml(item.label)}</span>
          <div style="height:12px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
            <div style="height:100%;width:${pct}%;background:${color};border-radius:999px;"></div>
          </div>
          <span class="tabular" style="font-size:12px;font-weight:700;text-align:right;color:#0f172a;">${item.qty}</span>
        </div>
      `;
    }).join('');
    container.innerHTML = `<div>${rows}</div>`;
  },

  donutStatus(container, aktif, rusak, solo, labels, tidakDipakai) {
    if (!container) return;
    const idle = Number(tidakDipakai) || 0;
    const total = aktif + rusak + solo + idle;
    if (!total) {
      container.innerHTML = `<div class="empty-state"><p>${labels.empty || 'Belum ada unit mesin.'}</p></div>`;
      return;
    }
    const r = 60;
    const c = 2 * Math.PI * r;
    const pAktif = (aktif / total) * c;
    const pRusak = (rusak / total) * c;
    const pSolo = (solo / total) * c;
    const pIdle = (idle / total) * c;
    const offRusak = -pAktif;
    const offSolo = -(pAktif + pRusak);
    const offIdle = -(pAktif + pRusak + pSolo);
    const pct = v => ((v / total) * 100).toFixed(1);

    container.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:14px;">
        <svg width="156" height="156" viewBox="0 0 156 156" role="img" aria-label="Grafik proporsi status mesin">
          <circle cx="78" cy="78" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="20"></circle>
          <circle cx="78" cy="78" r="${r}" fill="none" stroke="#059669" stroke-width="20" stroke-dasharray="${pAktif} ${c}" transform="rotate(-90 78 78)"></circle>
          <circle cx="78" cy="78" r="${r}" fill="none" stroke="#dc2626" stroke-width="20" stroke-dasharray="${pRusak} ${c}" stroke-dashoffset="${offRusak}" transform="rotate(-90 78 78)"></circle>
          <circle cx="78" cy="78" r="${r}" fill="none" stroke="#d97706" stroke-width="20" stroke-dasharray="${pSolo} ${c}" stroke-dashoffset="${offSolo}" transform="rotate(-90 78 78)"></circle>
          <circle cx="78" cy="78" r="${r}" fill="none" stroke="#475569" stroke-width="20" stroke-dasharray="${pIdle} ${c}" stroke-dashoffset="${offIdle}" transform="rotate(-90 78 78)"></circle>
          <text x="78" y="75" text-anchor="middle" font-size="22" font-weight="700" fill="#0f172a">${total}</text>
          <text x="78" y="94" text-anchor="middle" font-size="11" fill="#64748b">${escapeHtml(labels.unit || 'Unit')}</text>
        </svg>
        <div style="width:100%;display:flex;flex-direction:column;gap:6px;font-size:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;border-radius:50%;background:#059669;"></span>${escapeHtml(labels.aktif)}</span>
            <strong class="tabular">${aktif} (${pct(aktif)}%)</strong>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;border-radius:50%;background:#dc2626;"></span>${escapeHtml(labels.rusak)}</span>
            <strong class="tabular">${rusak} (${pct(rusak)}%)</strong>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;border-radius:50%;background:#d97706;"></span>${escapeHtml(labels.solo)}</span>
            <strong class="tabular">${solo} (${pct(solo)}%)</strong>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;border-radius:50%;background:#475569;"></span>${escapeHtml(labels.tidakDipakai || 'Tidak Dipakai')}</span>
            <strong class="tabular">${idle} (${pct(idle)}%)</strong>
          </div>
        </div>
      </div>
    `;
  },

  trendBars(container, series, labels) {
    if (!container) return;
    if (!series.length) {
      container.innerHTML = `<div class="empty-state"><p>${labels.empty || 'Belum ada riwayat transaksi.'}</p></div>`;
      return;
    }
    const max = Math.max(1, ...series.flatMap(s => [s.masuk, s.keluar]));
    const cols = series.map(s => {
      const hIn = Math.round((s.masuk / max) * 110);
      const hOut = Math.round((s.keluar / max) * 110);
      return `
        <div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;min-width:44px;">
          <div style="height:118px;display:flex;align-items:flex-end;gap:4px;">
            <div title="${labels.masuk}: ${s.masuk}" style="width:14px;height:${Math.max(2, hIn)}px;background:#2563eb;border-radius:4px 4px 0 0;"></div>
            <div title="${labels.keluar}: ${s.keluar}" style="width:14px;height:${Math.max(2, hOut)}px;background:#64748b;border-radius:4px 4px 0 0;"></div>
          </div>
          <span style="font-size:11px;color:#475569;font-weight:600;">${escapeHtml(s.label)}</span>
        </div>
      `;
    }).join('');
    container.innerHTML = `
      <div>
        <div style="display:flex;gap:12px;margin-bottom:10px;font-size:12px;">
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;background:#2563eb;border-radius:2px;"></span>${escapeHtml(labels.masuk)}</span>
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;background:#64748b;border-radius:2px;"></span>${escapeHtml(labels.keluar)}</span>
        </div>
        <div style="display:flex;align-items:flex-end;gap:8px;overflow-x:auto;padding-bottom:4px;border-bottom:1px solid #e2e8f0;">${cols}</div>
      </div>
    `;
  },

  assetCompare(container, bc23Count, bc23Usd, bc23Idr, bc40Count, bc40Idr) {
    if (!container) return;
    const totalUnit = Math.max(1, (bc23Count || 0) + (bc40Count || 0));
    const pct23 = Math.round(((bc23Count || 0) / totalUnit) * 100);
    const pct40 = Math.round(((bc40Count || 0) / totalUnit) * 100);
    container.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div>
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;font-size:12px;margin-bottom:4px;">
            <strong style="color:#1e40af;">BC 2.3 Import (USD &amp; IDR)</strong>
            <span class="tabular">$${Number(bc23Usd || 0).toLocaleString('en-US', { maximumFractionDigits: 4 })} / Rp ${Number(bc23Idr || 0).toLocaleString('id-ID', { maximumFractionDigits: 4 })} (${bc23Count || 0} unit)</span>
          </div>
          <div style="height:14px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
            <div style="width:${pct23}%;height:100%;background:#2563eb;"></div>
          </div>
        </div>
        <div>
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;font-size:12px;margin-bottom:4px;">
            <strong style="color:#0f172a;">BC 4.0 (IDR)</strong>
            <span class="tabular">Rp ${Number(bc40Idr || 0).toLocaleString('id-ID', { maximumFractionDigits: 4 })} (${bc40Count || 0} unit)</span>
          </div>
          <div style="height:14px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
            <div style="width:${pct40}%;height:100%;background:#0f172a;"></div>
          </div>
        </div>
      </div>
    `;
  }
};

function escapeHtml(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str) {
  return escapeHtml(str);
}
