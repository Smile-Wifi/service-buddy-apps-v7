# ============================================================
# Service Buddy AI - AI Marketing setup script
# Creates: API routes, quota + storage schema, frontend wiring
# Run from project root:
#   powershell -ExecutionPolicy Bypass -File .\setup-ai-marketing.ps1
# ============================================================
$ErrorActionPreference = 'Stop'
$root = Get-Location

function Write-File($relPath, $content) {
  $full = Join-Path $root $relPath
  $dir  = Split-Path $full -Parent
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  [System.IO.File]::WriteAllText($full, $content)
  Write-Host "created  $relPath"
}

# ------------------------------------------------------------
# 1. Shared helpers (Supabase client, quota, storage)
# ------------------------------------------------------------
Write-File 'api/_lib/helpers.js' @'
const { createClient } = require('@supabase/supabase-js');

const supabase = () => createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Monthly quotas per premium merchant (tweak as needed)
const QUOTAS = { captions: 100, posters: 20, videos: 5 };

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7); // '2026-12'
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch (e) { reject(new Error('Invalid JSON body')); }
    });
    req.on('error', reject);
  });
}

// Returns { ok, usage, quotas }
async function checkQuota(merchantId, kind) {
  const month = currentMonth();
  const { data, error } = await supabase()
    .from('ai_marketing_usage')
    .select('*')
    .eq('merchant_id', merchantId)
    .eq('month', month)
    .single();
  if (error && error.code !== 'PGRST116') throw error; // PGRST116 = row not found
  const row = data || { captions: 0, posters: 0, videos: 0 };
  return {
    ok: (row[kind] || 0) < (QUOTAS[kind] || 0),
    usage: { ...row, month },
    quotas: QUOTAS
  };
}

async function incrementQuota(merchantId, kind) {
  const month = currentMonth();
  const { data } = await supabase()
    .from('ai_marketing_usage')
    .select('*')
    .eq('merchant_id', merchantId)
    .eq('month', month)
    .single();
  const row = data || { merchant_id: merchantId, month, captions: 0, posters: 0, videos: 0 };
  row[kind] = (row[kind] || 0) + 1;
  row.updated_at = new Date().toISOString();
  const { error } = await supabase()
    .from('ai_marketing_usage')
    .upsert(row, { onConflict: 'merchant_id,month' });
  if (error) throw error;
  return row;
}

async function saveAsset(merchantId, type, url, prompt) {
  const { data, error } = await supabase()
    .from('marketing_assets')
    .insert({ merchant_id: merchantId, type, url, prompt })
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function uploadToStorage(path, base64, contentType) {
  const buf = Buffer.from(base64, 'base64');
  const { error } = await supabase().storage
    .from('marketing-assets')
    .upload(path, buf, { contentType, upsert: true });
  if (error) throw error;
  const { data } = supabase().storage.from('marketing-assets').getPublicUrl(path);
  return data.publicUrl;
}

module.exports = {
  supabase, QUOTAS, json, readBody,
  checkQuota, incrementQuota, saveAsset, uploadToStorage, currentMonth
};
'@

# ------------------------------------------------------------
# 2. Caption route (Meta LLM)
# ------------------------------------------------------------
Write-File 'api/generate-caption.js' @'
const { json, readBody, checkQuota, incrementQuota } = require('./_lib/helpers');

function captionPrompt(b) {
  return `You are an expert social media marketer for local service businesses in the Philippines.

Business type: ${b.service_type}
Business name: ${b.business_name || 'N/A'}
Location: ${b.location || 'Philippines'}
Tone: friendly, professional, trustworthy, slightly energetic

Write:
1. One short, catchy Instagram/Facebook caption (max 120 characters) that encourages booking.
2. One slightly longer caption (max 220 characters) with a soft call-to-action.
3. 8-12 relevant hashtags (mix of high-volume + local + niche).

Return ONLY in this exact JSON format:
{
  "short": "...",
  "long": "...",
  "hashtags": ["#tag1", "#tag2"]
}`;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { success: false, error: 'POST only' });
  try {
    const body = await readBody(req);
    const { service_type, merchant_id } = body;
    if (!service_type) return json(res, 400, { success: false, error: 'service_type is required' });
    const mid = merchant_id || 'anonymous';

    const q = await checkQuota(mid, 'captions');
    if (!q.ok) return json(res, 429, { success: false, error: 'Monthly caption quota reached', quotas: q.quotas, usage: q.usage });

    const model = process.env.META_TEXT_MODEL || 'meta-llama-3.3-70b-instruct';
    const r = await fetch('https://api.meta.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.MODEL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: captionPrompt(body) }]
      })
    });
    if (!r.ok) return json(res, 502, { success: false, error: 'Caption model error: ' + (await r.text()).slice(0, 300) });

    const data = await r.json();
    let raw = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '{}';
    raw = raw.replace(/```json|```/g, '').trim();

    let parsed;
    try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
    if (!parsed || !parsed.short || !Array.isArray(parsed.hashtags)) {
      return json(res, 502, { success: false, error: 'Model returned invalid JSON', raw: raw.slice(0, 300) });
    }

    await incrementQuota(mid, 'captions');
    return json(res, 200, { success: true, short: parsed.short, long: parsed.long, hashtags: parsed.hashtags });
  } catch (e) {
    return json(res, 500, { success: false, error: e.message });
  }
};
'@

# ------------------------------------------------------------
# 3. Poster route (Meta Muse Image)
# ------------------------------------------------------------
Write-File 'api/generate-image.js' @'
const { json, readBody, checkQuota, incrementQuota, saveAsset, uploadToStorage } = require('./_lib/helpers');

function posterPrompt(b) {
  return `Professional marketing poster for a local ${b.service_type} business called "${b.business_name || 'our service'}" in ${b.location || 'the Philippines'}.

Style: clean modern commercial photography, bright natural lighting, high contrast, realistic, 4k quality.
Composition: vertical 4:5 aspect ratio, room for text overlay at the bottom.
Mood: trustworthy, skilled, friendly, professional.
Include subtle Filipino local context if it fits naturally (but keep it universal).
No text, no logos, no watermarks in the image itself.`;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { success: false, error: 'POST only' });
  try {
    const body = await readBody(req);
    const { service_type, merchant_id } = body;
    if (!service_type) return json(res, 400, { success: false, error: 'service_type is required' });
    const mid = merchant_id || 'anonymous';

    const q = await checkQuota(mid, 'posters');
    if (!q.ok) return json(res, 429, { success: false, error: 'Monthly poster quota reached', quotas: q.quotas, usage: q.usage });

    const prompt = posterPrompt(body);
    const r = await fetch('https://api.meta.ai/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.MODEL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'muse-image-1.0',
        prompt,
        size: '1024x1280', // 4:5 vertical
        response_format: 'b64_json'
      })
    });
    if (!r.ok) return json(res, 502, { success: false, error: 'Image model error: ' + (await r.text()).slice(0, 300) });

    const data = await r.json();
    const item = data.data && data.data[0];
    if (!item) return json(res, 502, { success: false, error: 'No image returned' });

    let url = item.url || null;
    if (item.b64_json) {
      url = await uploadToStorage(`${mid}/${Date.now()}-poster.png`, item.b64_json, 'image/png');
    }
    if (!url) return json(res, 502, { success: false, error: 'No image URL or data returned' });

    const asset = await saveAsset(mid, 'poster', url, prompt);
    await incrementQuota(mid, 'posters');
    return json(res, 200, { success: true, url, id: asset.id });
  } catch (e) {
    return json(res, 500, { success: false, error: e.message });
  }
};
'@

# ------------------------------------------------------------
# 4. Video route (Hugging Face, with polling)
# ------------------------------------------------------------
Write-File 'api/generate-video.js' @'
const { json, readBody, checkQuota, incrementQuota, saveAsset, uploadToStorage } = require('./_lib/helpers');

const MODEL = process.env.HF_VIDEO_MODEL || 'Wan-AI/Wan2.2-TI2V-5B';

function videoPrompt(b) {
  return `Cinematic 6-second promotional video for a local ${b.service_type} service.
A skilled professional confidently performing the service in a clean, modern home or commercial setting.
Smooth camera movement, natural lighting, realistic details, high quality, professional look.
Warm and trustworthy atmosphere. No text overlays.`;
}

// Returns { url } or { base64 } — polls HF while the model warms up
async function hfGenerate(prompt) {
  const url = `https://api-inference.huggingface.co/models/${MODEL}`;
  for (let attempt = 0; attempt < 12; attempt++) {
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ inputs: prompt })
    });

    if (r.status === 503) { // model loading -> wait and retry
      const j = await r.json().catch(() => ({}));
      const waitMs = Math.min((j.estimated_time || 10) * 1000, 20000);
      await new Promise(res => setTimeout(res, waitMs));
      continue;
    }
    if (!r.ok) throw new Error('Video model error: ' + (await r.text()).slice(0, 300));

    const ct = r.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const j = await r.json();
      const videoUrl = j.url || (j.video && j.video.url);
      if (videoUrl) return { url: videoUrl, base64: null };
    }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 1000) throw new Error('Video model returned an empty payload');
    return { url: null, base64: buf.toString('base64') };
  }
  throw new Error('Video generation timed out on the provider side. Please try again.');
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { success: false, error: 'POST only' });
  try {
    const body = await readBody(req);
    const { service_type, merchant_id } = body;
    if (!service_type) return json(res, 400, { success: false, error: 'service_type is required' });
    const mid = merchant_id || 'anonymous';

    const q = await checkQuota(mid, 'videos');
    if (!q.ok) return json(res, 429, { success: false, error: 'Monthly video quota reached', quotas: q.quotas, usage: q.usage });

    const prompt = videoPrompt(body);
    const out = await hfGenerate(prompt);

    let url = out.url;
    if (out.base64) {
      url = await uploadToStorage(`${mid}/${Date.now()}-video.mp4`, out.base64, 'video/mp4');
    }
    if (!url) return json(res, 502, { success: false, error: 'No video returned' });

    const asset = await saveAsset(mid, 'video', url, prompt);
    await incrementQuota(mid, 'videos');
    return json(res, 200, { success: true, url, id: asset.id });
  } catch (e) {
    return json(res, 500, { success: false, error: e.message });
  }
};
'@

# ------------------------------------------------------------
# 5. Asset history route
# ------------------------------------------------------------
Write-File 'api/marketing-history.js' @'
const { json, readBody, supabase } = require('./_lib/helpers');

module.exports = async (req, res) => {
  try {
    let merchant_id = null;
    if (req.method === 'POST') {
      merchant_id = (await readBody(req)).merchant_id;
    } else {
      merchant_id = (req.query && req.query.merchant_id) || null;
    }
    if (!merchant_id) return json(res, 400, { success: false, error: 'merchant_id is required' });

    const { data, error } = await supabase()
      .from('marketing_assets')
      .select('*')
      .eq('merchant_id', merchant_id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;

    return json(res, 200, { success: true, assets: data });
  } catch (e) {
    return json(res, 500, { success: false, error: e.message });
  }
};
'@

# ------------------------------------------------------------
# 6. Supabase schema (quota tables + storage bucket)
# ------------------------------------------------------------
Write-File 'supabase/migrations/20261205000000_ai_marketing.sql' @'
-- AI Marketing: monthly usage quotas + generated asset history

create table if not exists public.ai_marketing_usage (
  merchant_id text not null,
  month text not null,                 -- e.g. '2026-12'
  captions int not null default 0,
  posters int not null default 0,
  videos int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (merchant_id, month)
);

create table if not exists public.marketing_assets (
  id uuid primary key default gen_random_uuid(),
  merchant_id text not null,
  type text not null check (type in ('poster','video')),
  url text not null,
  prompt text,
  created_at timestamptz not null default now()
);

create index if not exists marketing_assets_merchant_idx
  on public.marketing_assets (merchant_id, created_at desc);

-- Storage bucket for generated posters/videos (public read, service-role write)
insert into storage.buckets (id, name, public)
values ('marketing-assets', 'marketing-assets', true)
on conflict (id) do nothing;
'@

# ------------------------------------------------------------
# 7. Frontend wiring
# ------------------------------------------------------------
Write-File 'public/merchant/marketing.js' @'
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
'@

# ------------------------------------------------------------
# 8. Inject <script src="marketing.js"> into merchant index.html
# ------------------------------------------------------------
$idx = Join-Path $root 'public\merchant\index.html'
if (Test-Path $idx) {
  $html = [System.IO.File]::ReadAllText($idx)
  if ($html -notmatch 'marketing\.js') {
    $html = $html -replace '(?i)</body>', "  <script src=`"marketing.js`"></script>`r`n</body>"
    [System.IO.File]::WriteAllText($idx, $html)
    Write-Host 'updated    public\merchant\index.html (added marketing.js)'
  } else {
    Write-Host 'skipped    index.html already loads marketing.js'
  }
} else {
  Write-Host "WARN: $idx not found - add <script src=\"marketing.js\"></script> before </body> manually"
}

# ------------------------------------------------------------
# 9. env variables (placeholders only - fill .env.local yourself)
# ------------------------------------------------------------
$envLines = "`nSUPABASE_URL=https://YOUR-PROJECT.supabase.co`nSUPABASE_SERVICE_ROLE_KEY=your-service-role-key`nMETA_TEXT_MODEL=meta-llama-3.3-70b-instruct`nHF_VIDEO_MODEL=Wan-AI/Wan2.2-TI2V-5B"

foreach ($f in '.env.example', '.env.local') {
  $p = Join-Path $root $f
  if (Test-Path $p) {
    $t = [System.IO.File]::ReadAllText($p)
    if ($t -notmatch 'SUPABASE_URL') {
      [System.IO.File]::AppendAllText($p, $envLines)
      Write-Host "updated    $f"
    }
  } elseif ($f -eq '.env.example') {
    [System.IO.File]::WriteAllText($p, ("MODEL_API_KEY=your_meta_model_api_key`nHUGGINGFACE_API_KEY=hf_xxxxxxxxxxxxxxxxxxxx" + $envLines))
    Write-Host "created    $f"
  }
}

# ------------------------------------------------------------
# 10. vercel.json - raise function timeouts for generation
# ------------------------------------------------------------
$vPath = Join-Path $root 'vercel.json'
if (Test-Path $vPath) {
  try {
    $v = Get-Content $vPath -Raw | ConvertFrom-Json
    $v | Add-Member -NotePropertyName functions -NotePropertyValue ([pscustomobject]@{
      'api/generate-caption.js' = ([pscustomobject]@{ maxDuration = 30 })
      'api/generate-image.js'   = ([pscustomobject]@{ maxDuration = 60 })
      'api/generate-video.js'   = ([pscustomobject]@{ maxDuration = 120 })
    }) -Force
    ($v | ConvertTo-Json -Depth 6) | Set-Content $vPath -Encoding UTF8
    Write-Host 'updated    vercel.json (function maxDuration)'
  } catch {
    Write-Host "WARN: could not auto-update vercel.json - add a `functions` block manually"
  }
}

Write-Host ''
Write-Host '=== Done. Next steps: ===' -ForegroundColor Green
Write-Host '1. Fill in .env.local:  SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, MODEL_API_KEY, HUGGINGFACE_API_KEY'
Write-Host '2. Run supabase/migrations/20261205000000_ai_marketing.sql in the Supabase SQL editor'
Write-Host '3. Deploy:  vercel --prod   (or git push if auto-deployed)'
Write-Host '4. Test the checklist from the README (premium gating, caption, poster, video)'
