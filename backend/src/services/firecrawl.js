const axios = require('axios');

const FIRECRAWL_URL = 'https://api.firecrawl.dev/v1/scrape';

/**
 * Scrape product price from Indian e-commerce sites.
 * Strategy:
 *  1. Try JioMart search page
 *  2. Try BigBasket search page
 *  3. Try Blinkit search page
 * Returns raw markdown string for Groq to extract price from.
 * Never throws.
 */
async function scrapeProduct(productName) {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) {
    console.warn('[firecrawl] FIRECRAWL_API_KEY missing');
    return '';
  }

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  const encoded = encodeURIComponent(productName);

  // Ordered list of URLs to try — most reliable first
  const targets = [
    {
      name: 'JioMart',
      url: `https://www.jiomart.com/search#q=${encoded}&t=all`,
    },
    {
      name: 'BigBasket',
      url: `https://www.bigbasket.com/ps/?q=${encoded}&nc=as`,
    },
    {
      name: 'Blinkit',
      url: `https://blinkit.com/s/?q=${encoded}`,
    },
  ];

  for (const target of targets) {
    try {
      console.log(`[firecrawl] scraping ${target.name} for "${productName}"...`);

      const res = await axios.post(
        FIRECRAWL_URL,
        {
          url: target.url,
          formats: ['markdown', 'extract'],
          onlyMainContent: true,
          waitFor: 3000,
          // Ask Firecrawl to only extract pricing data — reduces noise
          extract: {
            prompt: `Extract product name, price in INR (₹), and pack size/quantity for "${productName}". Return all price listings you find.`,
            schema: {
              type: 'object',
              properties: {
                products: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      price: { type: 'string' },
                      quantity: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
        { headers, timeout: 20000 }
      );

      // Prefer structured extract over raw markdown
      const extracted = res.data?.data?.extract;
      if (extracted?.products?.length > 0) {
        const summary = extracted.products
          .slice(0, 5)
          .map(p => `${p.name} | ${p.price} | ${p.quantity}`)
          .join('\n');
        console.log(`[firecrawl] ${target.name} structured result:\n${summary}`);
        return `Source: ${target.name}\n${summary}`;
      }

      // Fallback to raw markdown
      const markdown = res.data?.data?.markdown ?? '';
      if (markdown.trim().length > 100) {
        console.log(`[firecrawl] ${target.name} markdown (${markdown.length} chars)`);
        // Return only first 4000 chars — enough for price extraction
        return `Source: ${target.name}\n${markdown.slice(0, 4000)}`;
      }

      console.warn(`[firecrawl] ${target.name} returned empty content`);
    } catch (err) {
      const status = err.response?.status ?? 'network';
      console.error(`[firecrawl] ${target.name} failed (${status}):`, err.message);
    }
  }

  return '';
}

module.exports = { scrapeProduct };
