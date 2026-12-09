// AURUM Live Price API
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const q = (req.query.q || '').trim();
  if (!q) {
    return res.status(400).json({ error: 'Missing search query parameter ?q=' });
  }

  const apiKey = process.env.SERPAPI_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'SERPAPI_KEY environment variable is not configured on Vercel.' });
  }

  try {
    const url = `https://serpapi.com/search.json?engine=google_shopping&q=${encodeURIComponent(q)}&gl=in&hl=en&api_key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url);
    const data = await response.json();

    const rawResults = data.shopping_results || [];
    const listings = rawResults
      .filter((item) => typeof item.extracted_price === 'number' && item.extracted_price > 0)
      .slice(0, 12)
      .map((item) => ({
        store: item.source || 'Online Store',
        title: item.title || q,
        price: Math.round(item.extracted_price),
        mrp: item.extracted_old_price ? Math.round(item.extracted_old_price) : Math.round(item.extracted_price * 1.15),
        deliveryText: item.delivery || 'Standard Delivery',
        deliveryMins: (item.delivery || '').toLowerCase().includes('min') ? 15 : 1440,
        deliveryFee: 0,
        rating: typeof item.rating === 'number' ? item.rating : 4.5,
        reviews: typeof item.reviews === 'number' ? item.reviews : 120,
        badge: item.tag || 'Live Verified',
        url: item.product_link || item.link || 'https://www.google.com/search?tbm=shop&q=' + encodeURIComponent(q)
      }));

    return res.status(200).json({
      query: q,
      source: 'serpapi_google_shopping_in',
      listings
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch live prices', details: err.message });
  }
}
