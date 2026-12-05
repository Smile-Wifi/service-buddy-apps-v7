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