// Mesin render direktif template label termal (58mm/80mm) + barcode Code128B mandiri.
window.StrukEngine = (function () {
  // Tabel pola Code 128 Set B untuk pencetakan barcode langsung tanpa pustaka eksternal.
  const CODE128_PATTERNS = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112'
  ];

  function code128Svg(text, height, opts) {
    const options = opts || {};
    const clean = String(text || 'LOK').replace(/[^\x20-\x7E]/g, '-');
    const codes = [104]; // Start Code B
    let checksum = 104;
    for (let i = 0; i < clean.length; i++) {
      const code = clean.charCodeAt(i) - 32;
      codes.push(code);
      checksum += code * (i + 1);
    }
    codes.push(checksum % 103);
    codes.push(106); // Stop

    let x = 10;
    const h = height || 48;
    const barW = options.barWidth || 2;
    const rects = [];
    codes.forEach(c => {
      const pat = CODE128_PATTERNS[c];
      for (let i = 0; i < pat.length; i++) {
        const w = Number(pat[i]) * barW;
        if (i % 2 === 0) {
          rects.push(`<rect x="${x}" y="4" width="${w}" height="${h}" fill="#000000"></rect>`);
        }
        x += w;
      }
    });
    const totalW = x + 10;
    const textH = options.showText ? 18 : 4;
    const totalH = h + 4 + textH;
    const textEl = options.showText
      ? `<text x="${totalW / 2}" y="${h + 18}" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="13" font-weight="700" fill="#000000">${escapeHtml(clean)}</text>`
      : '';
    const maxW = options.fullWidth ? '100%' : `${Math.min(280, totalW)}px`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}" role="img" aria-label="Barcode ${escapeAttr(clean)}" style="max-width:${maxW};width:100%;height:auto;background:#ffffff;">`
      + `<rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#ffffff"></rect>`
      + rects.join('') + textEl + `</svg>`;
  }

  function downloadBarcodeSvg(text, filename) {
    const clean = String(text || '').trim();
    if (!clean) return;
    const svg = code128Svg(clean, 64, { showText: true, barWidth: 2 });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (filename || ('Barcode_' + clean.replace(/[^a-zA-Z0-9_-]/g, '_'))) + '.svg';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  function downloadBarcodePng(text, filename, subtitle) {
    const clean = String(text || '').trim();
    if (!clean) return Promise.resolve();
    const svg = code128Svg(clean, 72, { showText: true, barWidth: 3 });
    return new Promise(resolve => {
      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const extraTop = subtitle ? 28 : 12;
        const pad = 16;
        const canvas = document.createElement('canvas');
        canvas.width = img.width + pad * 2;
        canvas.height = img.height + extraTop + pad;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (subtitle) {
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 14px Inter, Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(subtitle).slice(0, 42), canvas.width / 2, 22);
        }
        ctx.drawImage(img, pad, extraTop);
        URL.revokeObjectURL(url);
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = (filename || ('Barcode_' + clean.replace(/[^a-zA-Z0-9_-]/g, '_'))) + '.png';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => a.remove(), 200);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        downloadBarcodeSvg(clean, filename);
        resolve();
      };
      img.src = url;
    });
  }

  function applyModifiers(val, mod) {
    let out = val === undefined || val === null ? '' : String(val);
    if (!mod) return out;
    mod.split('|').forEach(raw => {
      const m = raw.trim().toLowerCase();
      if (m === 'kapital') out = out.toUpperCase();
      else if (m === 'kecil') out = out.toLowerCase();
      else if (m === 'angka') out = Number(out || 0).toLocaleString('id-ID');
      else if (m === 'rp') out = 'Rp ' + Number(out || 0).toLocaleString('id-ID');
    });
    return out;
  }

  function interpolate(line, data) {
    return String(line).replace(/\{\{\s*([A-Za-z0-9_]+)(?:\s*\|\s*([^}]+))?\s*\}\}/g, (_, key, mod) => {
      return applyModifiers(data[key] !== undefined ? data[key] : '', mod);
    });
  }

  function renderHtml(templateText, data, widthMm) {
    const lines = String(templateText || '').split(/\r?\n/);
    const html = [];
    const safeData = data || {};
    lines.forEach(rawLine => {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith('//')) return;
      if (trimmed === '[-]') { html.push('<hr class="thermal-hr">'); return; }
      if (trimmed === '[=]') { html.push('<hr class="thermal-eq">'); return; }
      if (trimmed === '[FEED]') { html.push('<div style="height:10px;"></div>'); return; }
      if (trimmed === '[CUT]') return;

      let line = trimmed;
      const cls = [];
      let isBar = false;
      let isQr = false;
      let isLr = false;

      if (line.startsWith('[BAR]')) { isBar = true; line = line.slice(5); }
      else if (line.startsWith('[QR]')) { isQr = true; line = line.slice(4); }
      else {
        while (/^\[(C|L|R|B|2|LR|BOX)\]/.test(line)) {
          const m = line.match(/^\[(C|L|R|B|2|LR|BOX)\]/);
          const tag = m[1];
          if (tag === 'C') cls.push('thermal-c');
          else if (tag === 'L') cls.push('thermal-l');
          else if (tag === 'R') cls.push('thermal-r');
          else if (tag === 'B') cls.push('thermal-b');
          else if (tag === '2') cls.push('thermal-2');
          else if (tag === 'LR') isLr = true;
          else if (tag === 'BOX') cls.push('thermal-b');
          line = line.slice(m[0].length);
        }
      }

      const value = interpolate(line, safeData);
      if (isBar) {
        html.push(`<div class="thermal-code">${code128Svg(value || safeData.BARCODE_VALUE, 44)}</div>`);
        return;
      }
      if (isQr) {
        const qrContent = value || safeData.QR_VALUE || '';
        html.push(`<div class="thermal-code" data-qr="${escapeAttr(qrContent)}"></div>`);
        return;
      }
      if (isLr) {
        const parts = value.split('||');
        html.push(`<div class="thermal-lr"><span>${escapeHtml(parts[0] || '')}</span><strong>${escapeHtml(parts[1] || '')}</strong></div>`);
        return;
      }
      html.push(`<div class="${cls.join(' ')}">${escapeHtml(value)}</div>`);
    });

    const wClass = Number(widthMm) === 80 ? 'w80' : 'w58';
    return `<div class="thermal-paper ${wClass}" id="thermal-preview-node">${html.join('')}</div>`;
  }

  function hydrateQrNodes(root) {
    if (!root) return;
    const nodes = root.querySelectorAll('[data-qr]');
    if (!nodes.length) return;
    if (typeof window.qrcode === 'function') {
      nodes.forEach(node => {
        const text = node.getAttribute('data-qr') || 'WMS';
        const qr = window.qrcode(0, 'M');
        qr.addData(text);
        qr.make();
        node.innerHTML = qr.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
        const svg = node.querySelector('svg');
        if (svg) { svg.setAttribute('width', '96'); svg.setAttribute('height', '96'); }
      });
      return;
    }
    // Muat qrcode-generator saat dialog cetak dibuka agar tidak memblokir muatan awal.
    if (!window._qrLoading) {
      window._qrLoading = true;
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
      s.async = true;
      s.onload = () => hydrateQrNodes(document.getElementById('modal-root') || document.body);
      document.head.appendChild(s);
    }
    nodes.forEach(node => {
      const val = node.getAttribute('data-qr') || 'WMS';
      node.innerHTML = `<div style="border:1px solid #0f172a;padding:6px 8px;font-size:10px;border-radius:4px;">QR: ${escapeHtml(val.slice(0, 26))}</div>`;
    });
  }

  function toEscPosText(templateText, data) {
    const out = [0x1b, 0x40]; // ESC @ init
    const encoder = new TextEncoder();
    String(templateText || '').split(/\r?\n/).forEach(raw => {
      const t = raw.trim();
      if (!t || t.startsWith('//') || t.startsWith('[QR]') || t.startsWith('[BAR]')) return;
      if (t === '[CUT]') { out.push(0x1d, 0x56, 0x00); return; }
      if (t === '[FEED]') { out.push(0x0a, 0x0a); return; }
      if (t === '[-]') { out.push(...encoder.encode('--------------------------------\n')); return; }
      if (t === '[=]') { out.push(...encoder.encode('================================\n')); return; }
      const clean = interpolate(t.replace(/\[(C|L|R|B|2|LR|BOX)\]/g, '').replace('||', ': '), data || {});
      out.push(...encoder.encode(clean + '\n'));
    });
    return new Uint8Array(out);
  }

  return {
    code128Svg,
    downloadBarcodeSvg,
    downloadBarcodePng,
    renderHtml,
    hydrateQrNodes,
    toEscPosText
  };
})();
