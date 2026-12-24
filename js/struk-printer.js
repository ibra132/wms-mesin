// Adapter multi-metode cetak: Web Bluetooth ESC/POS, RawBT Android, dan dialog cetak browser.
window.StrukPrinter = (function () {
  const DEFAULT_LOKATOR_TPL = [
    '[C][B]WMS MESIN',
    '[C]LABEL LOKATOR AREA',
    '[=]',
    '[C][2][B]{{KODE_LOKATOR}}',
    '[C][B]{{NAMA_LOKATOR}}',
    '[C]{{NAMA_LOKATOR_ZH}}',
    '[-]',
    '[LR]Kategori||{{KATEGORI}}',
    '[LR]Total Unit||{{JUMLAH_MESIN}} unit',
    '[-]',
    '[BAR]{{BARCODE_VALUE}}',
    '[C]{{BARCODE_VALUE}}',
    '[QR]{{QR_VALUE}}',
    '[C]Scan untuk cek stok lokator',
    '[FEED]',
    '[CUT]'
  ].join('\n');

  const DEFAULT_MESIN_TPL = [
    '[C][B]WMS MESIN',
    '[LR]DOK BC||{{JENIS_BC}}',
    '[=]',
    '[QR]{{QR_VALUE}}',
    '[C][B]{{KODE_BARANG}}',
    '[C]{{NAMA_INDONESIA}}',
    '[-]',
    '[LR]SN Int||{{SN_INTERNAL}}',
    '[LR]SN Org||{{SN_ORIGINAL}}',
    '[LR]Lokator||{{LOKATOR_NAMA}}',
    '[LR]Status||{{STATUS}}',
    '[BAR]{{SN_INTERNAL}}',
    '[C]{{TIPE}} / {{MEREK}}',
    '[FEED]',
    '[CUT]'
  ].join('\n');

  const DEFAULT_SN_BARCODE_TPL = [
    '[C][B]WMS MESIN',
    '[C]BARCODE BARANG (SN INTERNAL)',
    '[=]',
    '[C][B]{{NAMA_INDONESIA}}',
    '[LR]Kode||{{KODE_BARANG}}',
    '[LR]Lokator||{{LOKATOR_NAMA}}',
    '[-]',
    '[BAR]{{SN_INTERNAL}}',
    '[C][B]{{SN_INTERNAL}}',
    '[FEED]',
    '[CUT]'
  ].join('\n');

  const state = {
    templates: {
      LOKATOR_BARCODE: { kode: 'LOKATOR_BARCODE', nama: 'Label Barcode Lokator', jenis: 'LOKATOR', isi: DEFAULT_LOKATOR_TPL },
      MESIN_LABEL: { kode: 'MESIN_LABEL', nama: 'Label QR & Barcode Mesin', jenis: 'MESIN', isi: DEFAULT_MESIN_TPL },
      SN_BARCODE: { kode: 'SN_BARCODE', nama: 'Label Barcode Barang (SN Internal)', jenis: 'MESIN', isi: DEFAULT_SN_BARCODE_TPL }
    },
    config: { lebarKertas: 58, rangkap: 1, otomatisPotong: true }
  };

  function pasang(opts) {
    if (opts && Array.isArray(opts.templates)) {
      opts.templates.forEach(t => {
        if (t && t.kode && t.isi) state.templates[t.kode] = t;
      });
    }
    if (opts && opts.server) {
      state.config = Object.assign({}, state.config, opts.server);
    }
    try {
      const local = JSON.parse(localStorage.getItem('wms_printer_cfg') || '{}');
      if (local.lebarKertas) state.config.lebarKertas = local.lebarKertas;
    } catch (e) {}
  }

  function getTemplate(kode) {
    return state.templates[kode] || state.templates.LOKATOR_BARCODE;
  }

  function getAllTemplates() {
    return Object.values(state.templates);
  }

  function setLocalPaper(mm) {
    state.config.lebarKertas = Number(mm) === 80 ? 80 : 58;
    localStorage.setItem('wms_printer_cfg', JSON.stringify({ lebarKertas: state.config.lebarKertas }));
  }

  function getPaper() {
    return Number(state.config.lebarKertas) === 80 ? 80 : 58;
  }

  async function printWebBluetooth(templateText, data) {
    if (!navigator.bluetooth) {
      throw new Error('Browser tidak mendukung Web Bluetooth. Dialihkan ke dialog cetak browser.');
    }
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb']
    });
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb');
    const char = await service.getCharacteristic('00002af1-0000-1000-8000-00805f9b34fb');
    const bytes = window.StrukEngine.toEscPosText(templateText, data);
    for (let i = 0; i < bytes.length; i += 100) {
      await char.writeValue(bytes.slice(i, i + 100));
    }
  }

  function printRawBt(templateText, data) {
    const bytes = window.StrukEngine.toEscPosText(templateText, data);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    const b64 = btoa(bin);
    window.location.href = 'rawbt:base64,' + b64;
  }

  function printBrowser(htmlContent, widthMm) {
    const win = window.open('', '_blank', 'width=420,height=640');
    if (!win) {
      window.print();
      return;
    }
    const w = Number(widthMm) === 80 ? '80mm' : '58mm';
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Cetak Label</title>
      <style>
        @page { size: ${w} auto; margin: 0; }
        body { margin: 0; padding: 6px; font-family: monospace; font-size: 12px; background: #fff; color: #000; }
        .thermal-paper { width: 100%; border: 0; padding: 0; }
        .thermal-c { text-align: center; }
        .thermal-b { font-weight: 700; }
        .thermal-2 { font-size: 18px; font-weight: 700; }
        .thermal-lr { display: flex; justify-content: space-between; gap: 6px; }
        .thermal-hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
        .thermal-eq { border: 0; border-top: 2px solid #000; margin: 6px 0; }
        .thermal-code { display: flex; justify-content: center; margin: 6px 0; }
      </style></head><body>${htmlContent}<script>window.onload=function(){window.print();};<\/script></body></html>`);
    win.document.close();
  }

  return {
    pasang,
    getTemplate,
    getAllTemplates,
    getPaper,
    setLocalPaper,
    printWebBluetooth,
    printRawBt,
    printBrowser
  };
})();
