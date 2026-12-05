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