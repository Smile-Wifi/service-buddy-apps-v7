const { json, readBody, checkQuota, incrementQuota, saveAsset, uploadToStorage } = require('./_lib/helpers');

const MODEL = process.env.HF_VIDEO_MODEL || 'Wan-AI/Wan2.2-TI2V-5B';

function videoPrompt(b) {
  return `Cinematic 6-second promotional video for a local ${b.service_type} service.
A skilled professional confidently performing the service in a clean, modern home or commercial setting.
Smooth camera movement, natural lighting, realistic details, high quality, professional look.
Warm and trustworthy atmosphere. No text overlays.`;
}

// Returns { url } or { base64 } â€” polls HF while the model warms up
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