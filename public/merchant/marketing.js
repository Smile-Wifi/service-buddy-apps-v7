/* Service Buddy AI - Merchant AI Marketing wiring
   Loads after app.js. Expects the #mk* elements from the README. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const API = '/api/';

  function me() { return window.me || {}; }
  function merchantId() {
    return me().id || localStorage.getItem('sb_merchant_id') || 'anonymous';
  }
  function serviceType() {
    const el = $('mks');
    return el && el.value ? el.value : (me().service_type || '');
  }
  function payload() {
    return {
      service_type: serviceType(),
      business_name: me().business_name || '',
      location: me().service_area || me().location || '',
      merchant_id: merchantId()
    };
  }

  async function api(path, body) {
    const r = await fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.success === false) throw new Error(j.error || ('Request failed (' + r.status + ')'));
    return j;
  }

  function busy(btn, isBusy, busyText) {
    if (!btn) return;
    if (isBusy) {
      btn.dataset.orig = btn.textContent;
      btn.textContent = busyText;
      btn.disabled = true;
    } else {
      btn.textContent = btn.dataset.orig || btn.textContent;
      btn.disabled = false;
    }
  }

  function showError(msg) {
    const p = $('mkp');
    if (p) p.innerHTML = '<p style="color:#c0392b">' + msg + '</p>';
  }

  // ---- Caption ----
  async function generateCaption() {
    const btn = $('mkg'), ta = $('mkc');
    try {
      busy(btn, true, 'Generating caption...');
      const j = await api('generate-caption', payload());
      const caption = j.short + '\n\n' + j.long + '\n\n' + j.hashtags.join(' ');
      if (ta) { ta.value = caption; ta.hidden = false; }
      const cp = $('mkcp'); if (cp) cp.hidden = false;
    } catch (e) { showError(e.message); }
    finally { busy(btn, false); }
  }

  async function copyCaption() {
    const ta = $('mkc');
    if (!ta || !ta.value) return;
    try { await navigator.clipboard.writeText(ta.value); }
    catch (e) { ta.select(); document.execCommand('copy'); }
    const cp = $('mkcp');
    if (cp) { const o = cp.textContent; cp.textContent = 'Copied!'; setTimeout(() => { cp.textContent = o; }, 1500); }
  }

  // ---- Poster ----
  async function generatePoster() {
    const btn = $('mkpb');
    try {
      busy(btn, true, 'Creating poster (10-30s)...');
      const j = await api('generate-image', payload());
      renderAsset('poster', j.url);
      loadHistory();
    } catch (e) { showError(e.message); }
    finally { busy(btn, false); }
  }

  // ---- Video ----
  async function generateVideo() {
    const btn = $('mkvb');
    try {
      busy(btn, true, 'Creating video (30-90s)...');
      const j = await api('generate-video', payload());
      renderAsset('video', j.url);
      loadHistory();
    } catch (e) { showError(e.message); }
    finally { busy(btn, false); }
  }

  function renderAsset(type, url) {
    const p = $('mkp');
    if (!p) return;
    const media = type === 'video'
      ? '<video controls autoplay muted loop style="max-width:100%;border-radius:8px" src="' + url + '"></video>'
      : '<img style="max-width:100%;border-radius:8px" src="' + url + '" alt="poster">';
    p.innerHTML = media +
      '<p style="margin-top:8px"><a href="' + url + '" download target="_blank">Download ' + type + '</a></p>';
  }

  // ---- History ----
  async function loadHistory() {
    const p = $('mkp');
    if (!p) return;
    try {
      const r = await fetch(API + 'marketing-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchant_id: merchantId() })
      });
      const j = await r.json();
      if (!j.success || !j.assets || !j.assets.length) return;
      let html = '<h4 style="margin-top:16px">Your assets</h4><div style="display:flex;gap:8px;flex-wrap:wrap">';
      j.assets.forEach(a => {
        const thumb = a.type === 'video'
          ? '<video muted style="width:96px;height:96px;object-fit:cover;border-radius:6px" src="' + a.url + '"></video>'
          : '<img style="width:96px;height:96px;object-fit:cover;border-radius:6px" src="' + a.url + '">';
        html += '<a href="' + a.url + '" target="_blank" title="' + a.type + '">' + thumb + '</a>';
      });
      p.insertAdjacentHTML('beforeend', html + '</div>');
    } catch (e) { /* history is non-critical */ }
  }

  // ---- Wire up ----
  document.addEventListener('DOMContentLoaded', () => {
    if ($('mkg')) $('mkg').addEventListener('click', generateCaption);
    if ($('mkcp')) $('mkcp').addEventListener('click', copyCaption);
    if ($('mkpb')) $('mkpb').addEventListener('click', generatePoster);
    if ($('mkvb')) $('mkvb').addEventListener('click', generateVideo);
    loadHistory();
  });
})();