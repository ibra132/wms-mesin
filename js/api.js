// Klien REST API GAS anti-CORS dengan dedup in-flight, epoch tulis, SWR cache, dan batcher.
window.WMS_API = (function () {
  const TOKEN_KEY = 'wms_session_token';
  const SWR_PREFIX = 'wms_swr_';
  const _inflight = {};
  let _writeEpoch = 0;

  function gasUrl() {
    return String((window.WMS_CONFIG && window.WMS_CONFIG.GAS_URL) || '').trim();
  }

  function isConfigured() {
    return /^https:\/\/script\.google\.com\/macros\/s\//.test(gasUrl());
  }

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || '';
  }

  function setToken(token) {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  function readSwr(key) {
    try {
      const raw = localStorage.getItem(SWR_PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeSwr(key, value) {
    try {
      localStorage.setItem(SWR_PREFIX + key, JSON.stringify({ t: Date.now(), v: value }));
    } catch (e) {
      // Abaikan jika localStorage penuh.
    }
  }

  function clearSwr() {
    Object.keys(localStorage).forEach(k => {
      if (k.startsWith(SWR_PREFIX)) localStorage.removeItem(k);
    });
  }

  async function rawPost(action, data, attempt) {
    const url = gasUrl();
    if (!url) {
      return { success: false, message: 'URL GAS belum diatur di js/config.js.' };
    }
    const isRead = /^(boot|get|list|ping)/i.test(action);
    const timeoutMs = /^(uploadFoto|importCommit|boot)/i.test(action) ? 45000 : 25000;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, {
        method: 'POST',
        // Wajib text/plain agar browser tidak memicu preflight OPTIONS yang ditolak GAS.
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action,
          token: getToken(),
          data: data || {}
        }),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) {
        if (isRead && !attempt) {
          await new Promise(r => setTimeout(r, 700));
          return rawPost(action, data, 1);
        }
        return { success: false, message: 'Server merespons status ' + res.status + '. Coba lagi sebentar.' };
      }
      const text = await res.text();
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch (parseErr) {
        if (isRead && !attempt) {
          await new Promise(r => setTimeout(r, 700));
          return rawPost(action, data, 1);
        }
        return { success: false, message: 'Respons server tidak valid. Pastikan koneksi stabil lalu coba lagi.' };
      }
      if (!json || typeof json !== 'object') {
        return { success: false, message: 'Respons server kosong. Coba lagi.' };
      }
      if (json.nq > 0) {
        setTimeout(() => {
          fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'drainQueue' })
          }).catch(() => {});
        }, 250);
      }
      return json;
    } catch (err) {
      const isAbort = err && err.name === 'AbortError';
      if (isRead && !attempt && !isAbort) {
        await new Promise(r => setTimeout(r, 800));
        return rawPost(action, data, 1);
      }
      return {
        success: false,
        message: isAbort
          ? 'Koneksi ke server melebihi batas waktu. Periksa sinyal internet lalu coba lagi.'
          : 'Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.'
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function call(action, data) {
    const isRead = /^(boot|get|list|ping)/i.test(action);
    if (!isRead) {
      _writeEpoch++;
      return rawPost(action, data);
    }
    const key = _writeEpoch + '|' + action + '|' + JSON.stringify(data || {});
    if (_inflight[key]) return _inflight[key];
    const p = rawPost(action, data);
    _inflight[key] = p;
    p.finally(() => { delete _inflight[key]; });
    return p;
  }

  return {
    isConfigured,
    getToken,
    setToken,
    readSwr,
    writeSwr,
    clearSwr,
    call
  };
})();
