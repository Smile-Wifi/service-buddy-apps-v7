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