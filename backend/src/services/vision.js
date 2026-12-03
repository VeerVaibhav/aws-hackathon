/**
 * backend/src/services/vision.js
 *
 * AI vision pipeline for product recognition.
 * Strategy: Groq (llama-4-scout) → Gemini (gemini-1.5-flash) fallback
 *
 * Both providers return the same contract:
 *   [{ name, brand, quantity, category }]
 */

const Groq = require('groq-sdk');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// ─── Lazy clients ─────────────────────────────────────────────────────────────

let _groq = null;
let _gemini = null;

function getGroq() {
  if (_groq) return _groq;
  const key = process.env.GROQ_API_KEY;
  if (!key) { console.warn('[vision] GROQ_API_KEY missing'); return null; }
  _groq = new Groq({ apiKey: key });
  return _groq;
}

function getGemini() {
  if (_gemini) return _gemini;
  const key = process.env.GEMINI_API_KEY;
  if (!key) { console.warn('[vision] GEMINI_API_KEY missing'); return null; }
  _gemini = new GoogleGenerativeAI(key);
  return _gemini;
}

// ─── Shared prompt ────────────────────────────────────────────────────────────

const VISION_PROMPT = `You are scanning a physical space (like a shop shelf, room, or table).
Identify ANY products or distinct objects you clearly see (e.g. bananas, bottles, snacks, gadgets, etc.).
If you see multiple of the SAME item, return it as ONE item and increase the quantity count. DO NOT return duplicates.

Return ONLY a valid JSON array with no markdown, no explanation, no extra text.
Each object must have exactly these keys:
  name     - product name (string, e.g. "Maggi 2-Minute Noodles")
  brand    - brand name (string, e.g. "Nestlé") — use "" if unknown
  quantity - total count of this exact item seen (string, e.g. "3")
  category - one of: grocery, beverage, snack, dairy, personal_care, household, medicine, other

If no products are clearly visible, return: []

Example response:
[{"name":"Amul Milk 500ml","brand":"Amul","quantity":"500ml","category":"dairy"},{"name":"Lay's Classic Salted","brand":"Lay's","quantity":"26g","category":"snack"}]`;

// ─── Groq Vision (primary) ────────────────────────────────────────────────────

async function analyzeWithGroq(base64ImageString) {
  const groq = getGroq();
  if (!groq) throw new Error('Groq not configured');

  console.log('[vision] trying Groq llama-4-scout...');

  const response = await groq.chat.completions.create({
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    max_tokens: 1024,
    temperature: 0.1,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image_url',
          image_url: {
            url: `data:image/jpeg;base64,${base64ImageString}`,
            detail: 'low',  // faster + cheaper, still good enough for shelf scanning
          },
        },
        { type: 'text', text: VISION_PROMPT },
      ],
    }],
  });

  const raw = response.choices[0]?.message?.content ?? '[]';
  console.log('[vision] Groq raw response:', raw.slice(0, 200));
  return parseProductList(raw);
}

// ─── Gemini Vision (fallback) ─────────────────────────────────────────────────

async function analyzeWithGemini(base64ImageString) {
  const genAI = getGemini();
  if (!genAI) throw new Error('Gemini not configured');

  console.log('[vision] trying Gemini gemini-2.5-flash...');

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const result = await model.generateContent([
    VISION_PROMPT,
    {
      inlineData: {
        data: base64ImageString,
        mimeType: 'image/jpeg',
      },
    },
  ]);

  const raw = result.response.text();
  console.log('[vision] Gemini raw response:', raw.slice(0, 200));
  return parseProductList(raw);
}

// ─── JSON parser ──────────────────────────────────────────────────────────────

function parseProductList(raw) {
  try {
    // Strip markdown code fences if present
    const cleaned = raw
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();

    // Find the first '[' and last ']' — handle models that add preamble text
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start === -1 || end === -1) {
      console.warn('[vision] No JSON array found in response');
      return [];
    }

    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    if (!Array.isArray(parsed)) return [];

    // Validate and normalise each product
    let finalProducts = parsed
      .filter(p => p && typeof p.name === 'string' && p.name.trim())
      .map(p => ({
        name: String(p.name).trim(),
        brand: String(p.brand ?? '').trim(),
        quantity: String(p.quantity ?? '1').trim(),
        category: validateCategory(p.category),
      }));

    // Deduplicate the array by name (case-insensitive) just in case the AI lists the same item twice
    const deduped = [];
    for (const p of finalProducts) {
      const existing = deduped.find(e => e.name.toLowerCase() === p.name.toLowerCase());
      if (existing) {
        existing.quantity = String(parseInt(existing.quantity || '0', 10) + parseInt(p.quantity || '1', 10));
      } else {
        deduped.push(p);
      }
    }
    
    return deduped;
  } catch (err) {
    console.error('[vision] JSON parse failed:', err.message, '| raw:', raw.slice(0, 300));
    return [];
  }
}

const VALID_CATEGORIES = new Set([
  'grocery', 'beverage', 'snack', 'dairy',
  'personal_care', 'household', 'medicine', 'other',
]);

function validateCategory(cat) {
  const c = String(cat ?? '').toLowerCase().replace(/\s+/g, '_');
  return VALID_CATEGORIES.has(c) ? c : 'other';
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * analyzeFrame — tries Groq first, falls back to Gemini.
 * @param {string} base64ImageString — raw base64 JPEG, no data URI prefix
 * @returns {Promise<Array>} detected products
 */
async function analyzeFrame(base64ImageString) {
  // Groq attempt
  try {
    const products = await analyzeWithGroq(base64ImageString);
    console.log(`[vision] Groq success: ${products.length} products`);
    return products;
  } catch (groqErr) {
    console.error('[vision] Groq failed:', groqErr.message);
  }

  // Gemini fallback
  try {
    const products = await analyzeWithGemini(base64ImageString);
    console.log(`[vision] Gemini fallback success: ${products.length} products`);
    return products;
  } catch (geminiErr) {
    console.error('[vision] Gemini fallback also failed:', geminiErr.message);
  }

  return [];
}

/**
 * extractProductInfo — uses Groq text model (llama3-70b) to extract
 * structured price/specs from scraped markdown.
 * @param {string} scrapedMarkdown
 * @param {string} productName
 * @returns {Promise<Object>} { price, unit, specs, source }
 */
async function extractProductInfo(scrapedMarkdown, productName) {
  try {
    const groq = getGroq();
    if (!groq) return { price: null, unit: null, specs: null, source: 'JioMart' };

    const response = await groq.chat.completions.create({
      model: 'llama3-70b-8192',
      max_tokens: 200,
      temperature: 0.1,
      messages: [{
        role: 'user',
        content: `Extract product info for "${productName}" from this content:

${scrapedMarkdown.slice(0, 3000)}

Return ONLY valid JSON (no markdown):
{"price":"₹XX or null","unit":"XXg or null","specs":"max 100 chars or null","source":"JioMart"}`,
      }],
    });

    const raw = response.choices[0].message.content;
    const cleaned = raw.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (err) {
    console.error('[vision] extractProductInfo failed:', err.message);
    return { price: null, unit: null, specs: null, source: 'JioMart' };
  }
}

module.exports = { analyzeFrame, extractProductInfo };
