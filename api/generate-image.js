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