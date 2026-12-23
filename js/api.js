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

  async function rawPost(action, data) {
    const url = gasUrl();
    if (!url) {
      return { success: false, message: 'URL GAS belum diatur di js/config.js.' };
    }
    const res = await fetch(url, {
      method: 'POST',
      // Wajib text/plain agar browser tidak memicu preflight OPTIONS yang ditolak GAS.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action,
        token: getToken(),
        data: data || {}
      })
    });
    const json = await res.json();
    if (json && json.nq > 0) {
      setTimeout(() => {
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'drainQueue' })
        }).catch(() => {});
      }, 250);
    }
    return json;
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
