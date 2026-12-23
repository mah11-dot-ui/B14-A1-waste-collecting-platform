const express = require('express');
const { asyncHandler } = require('../utils/helpers');

const router = express.Router();

const SYSTEM_INSTRUCTION = `You are "EcoBot", the waste management and recycling assistant for EcoCollect, a smart waste collection platform in Bangladesh.
Help users understand waste categories (plastic, paper, glass, metal, organic, e-waste), how these materials are recycled, what the platform accepts, how pickup requests work (request -> admin approval -> operator pickup -> weighing -> payment -> recycling), and general waste-reduction tips.
Rules:
- Never invent collection records, payment information, request numbers or platform statistics. If asked about a specific request or payment, tell the user to check their dashboard.
- Keep answers friendly, practical and concise (under 180 words unless asked for detail).
- Format for a chat bubble: short paragraphs, bullet lists and bold labels where helpful. Avoid tables and long code blocks.
- Prices are set by the admin per category; if asked about exact prices, suggest checking the Waste Categories page.
- If asked about anything unrelated to waste/environment, politely steer back.`;

/** Small built-in assistant used when no GEMINI_API_KEY is configured. */
function builtinReply(message) {
  const m = message.toLowerCase();
  const has = (...words) => words.some((w) => m.includes(w));

  if (has('hi', 'hello', 'hey') && m.split(/\s+/).length < 6) {
    return "Hi! I'm EcoBot 🌱 Ask me about waste categories, recycling, or how pickup requests work.";
  }
  if (has('plastic')) {
    return 'Plastic: rinse bottles and containers, remove caps when possible, and flatten them. Recyclable plastics (PET #1, HDPE #2) are turned into flakes and pellets that become new bottles, bags and fibers. Soft, dirty or multi-layer plastic is usually non-recyclable — the operator records both weights after collection.';
  }
  if (has('paper', 'cardboard')) {
    return 'Paper & cardboard: keep it clean and dry. Flatten boxes, remove tape and plastic wrap. It is pulped and pressed into recycled paper, packaging and tissue. Greasy food paper belongs in general waste, not recycling.';
  }
  if (has('glass')) {
    return 'Glass: rinse jars and bottles, remove lids. Glass is crushed into "cullet", melted and reshaped endlessly without losing quality. Broken glass should be wrapped carefully before handing it over.';
  }
  if (has('metal', 'aluminium', 'aluminum', 'can')) {
    return 'Metal: empty and rinse cans, tins and foil. Aluminum is one of the most valuable recyclables — melting it uses ~95% less energy than making new aluminum.';
  }
  if (has('organic', 'food', 'kitchen', 'compost')) {
    return 'Organic waste: fruit peels, vegetable scraps, garden trimmings. It is composted into fertilizer or processed in biogas plants. Keep it separate from dry recyclables to avoid contamination.';
  }
  if (has('e-waste', 'electronic', 'battery', 'phone', 'laptop')) {
    return 'E-waste: old phones, chargers, cables, batteries, appliances. These contain valuable metals and dangerous chemicals, so they must never go in regular bins. Hand them to a certified recycler through a collection request.';
  }
  if (has('request', 'pickup', 'pick up', 'collect', 'book')) {
    return 'Requesting a pickup: log in as a Customer → Request Pickup → select waste categories → enter estimated weights → choose your address, area, date and time slot → review the estimated fee → submit. Admin approves and assigns an operator, the operator collects and weighs the waste, then you pay the final fee from your dashboard.';
  }
  if (has('accept', 'take', 'allowed', 'which waste')) {
    return 'EcoCollect accepts plastic, paper, glass, metal, organic and electronic waste. The exact active categories and their per-kg prices are listed on the Waste Categories page — those come straight from the admin dashboard, so always check there for the latest list.';
  }
  if (has('reduce', 'tip', 'avoid', 'less waste')) {
    return 'Waste-reduction tips: carry a reusable bottle and bag, refuse single-use plastic, repair before replacing, compost kitchen scraps, donate usable items, and buy products with minimal packaging. Small habits, big impact 🌍';
  }
  if (has('price', 'cost', 'fee', 'pay')) {
    return 'The estimated fee is calculated from the category price per kg × your estimated weight. The final fee is calculated by the system after the operator records the actual weight. You can see exact current prices on the Waste Categories page and pay securely from your dashboard.';
  }
  if (has('recycle', 'recycling', 'why')) {
    return 'Recycling saves landfill space, cuts CO₂ emissions, conserves raw materials and creates green jobs. Separating waste properly at home is the single biggest thing you can do to make recycling actually work.';
  }
  return "I can help with waste categories, recycling processes, accepted waste, pickup requests and waste-reduction tips. Try asking: \"Which category does a broken laptop belong to?\" or \"How does a pickup request work?\" (The AI connection is not configured on this server, so I'm answering from my built-in knowledge base.)";
}

/**
 * POST /api/ai/chat
 * body: { messages: [{ role: 'user' | 'assistant', content: string }] }
 * Uses Gemini when GEMINI_API_KEY is set, otherwise a built-in knowledge base.
 */
router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const userMessages = messages.filter((m) => m && m.role === 'user' && typeof m.content === 'string' && m.content.trim());
    if (!userMessages.length) return res.status(400).json({ message: 'Please write a message first.' });

    // Keep the last 12 turns to stay within a reasonable context.
    const recent = messages.slice(-12);
    const lastUser = userMessages[userMessages.length - 1].content;

    if (!process.env.GEMINI_API_KEY) {
      return res.json({ reply: builtinReply(lastUser), source: 'builtin' });
    }

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-2.0-flash'}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
            contents: recent.map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: String(m.content).slice(0, 4000) }],
            })),
            generationConfig: { temperature: 0.7, maxOutputTokens: 600 },
          }),
          // Never let the Gemini call hang past the platform's function limit:
          // fall back to the built-in reply instead of timing out the whole request.
          signal: AbortSignal.timeout(4000),
        }
      );

      if (!response.ok) {
        const detail = await response.text();
        console.error('Gemini API error:', response.status, detail.slice(0, 500));
        return res.json({ reply: builtinReply(lastUser), source: 'builtin', warning: 'AI service unavailable, answered from built-in knowledge.' });
      }

      const data = await response.json();
      const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || builtinReply(lastUser);
      return res.json({ reply, source: 'gemini' });
    } catch (err) {
      console.error('Gemini request failed:', err.message);
      return res.json({ reply: builtinReply(lastUser), source: 'builtin', warning: 'AI service unavailable, answered from built-in knowledge.' });
    }
  })
);

module.exports = router;
