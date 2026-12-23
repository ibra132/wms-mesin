// Dialog pratinjau cetak barcode lokator dan label mesin.
window.StrukUI = {
  pratinjau({ kodeTemplate, data, judul }) {
    const tpl = window.StrukPrinter.getTemplate(kodeTemplate || 'LOKATOR_BARCODE');
    let paper = window.StrukPrinter.getPaper();

    const bodyHtml = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;" class="no-print">
          <div class="lang-toggle" role="group" aria-label="Lebar kertas">
            <button type="button" class="lang-btn ${paper === 58 ? 'active' : ''}" data-paper="58">58 mm</button>
            <button type="button" class="lang-btn ${paper === 80 ? 'active' : ''}" data-paper="80">80 mm</button>
          </div>
          <span style="font-size:12px;color:#64748b;">Template: ${escapeHtml(tpl.nama)}</span>
        </div>

        <div id="struk-stage" style="background:#f1f5f9;padding:16px;border-radius:10px;border:1px solid #e2e8f0;">
          ${window.StrukEngine.renderHtml(tpl.isi, data, paper)}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;" class="no-print">
          <button type="button" class="btn btn-secondary" id="btn-print-rawbt">RawBT Android</button>
          <button type="button" class="btn btn-secondary" id="btn-print-bt">Web Bluetooth</button>
          <button type="button" class="btn btn-primary" id="btn-print-browser">Cetak Browser</button>
        </div>
      </div>
    `;

    window.WMS_APP.openModal(judul || 'Pratinjau Cetak Barcode', bodyHtml);
    const stage = document.getElementById('struk-stage');
    window.StrukEngine.hydrateQrNodes(stage);

    document.querySelectorAll('[data-paper]').forEach(btn => {
      btn.addEventListener('click', () => {
        paper = Number(btn.dataset.paper);
        window.StrukPrinter.setLocalPaper(paper);
        document.querySelectorAll('[data-paper]').forEach(b => b.classList.toggle('active', b === btn));
        stage.innerHTML = window.StrukEngine.renderHtml(tpl.isi, data, paper);
        window.StrukEngine.hydrateQrNodes(stage);
      });
    });

    document.getElementById('btn-print-browser').addEventListener('click', () => {
      window.StrukPrinter.printBrowser(stage.innerHTML, paper);
    });

    document.getElementById('btn-print-rawbt').addEventListener('click', () => {
      try {
        window.StrukPrinter.printRawBt(tpl.isi, data);
      } catch (err) {
        window.WMS_APP.toast('RawBT tidak tersedia, gunakan Cetak Browser.', 'warning');
      }
    });

    document.getElementById('btn-print-bt').addEventListener('click', async () => {
      try {
        await window.StrukPrinter.printWebBluetooth(tpl.isi, data);
        window.WMS_APP.toast('Label dikirim ke printer Bluetooth.', 'success');
      } catch (err) {
        window.WMS_APP.toast(err.message || 'Gagal konek Bluetooth. Dialihkan ke dialog browser.', 'warning');
        window.StrukPrinter.printBrowser(stage.innerHTML, paper);
      }
    });
  }
};
