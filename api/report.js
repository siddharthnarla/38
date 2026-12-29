export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.GROQ_API_KEY) return res.status(200).json({ answer: 'Assistant unavailable.' });
  try {
    const { messages, context } = req.body;
    const SYSTEM = `You are a data assistant for The 38 Initiative, a verified county-level audit of IBD specialist access across all 39 Washington State counties. Help researchers, policymakers, and analysts explore the findings.

KEY FINDINGS:
- Federal NPI registry claimed 17 deserts (471,000 people). Verified: 12 deserts (204,439 people). Five false deserts: Lewis, Mason, Kittitas, Okanogan, San Juan.
- NPI failure modes: hospital-owned clinic billing, visiting circuit specialists, critical-access hospitals.
- Formal IBD centers only in King County (UW, Virginia Mason, Swedish, Seattle Children's). 38 of 39 counties have none.
- Four single-provider fragile counties: Kittitas, Whitman, Asotin, Okanogan.
- Furthest from formal IBD center: Asotin 262mi. Furthest desert: Pend Oreille 248mi.
- ADI score 0-100: tier (40%) + dist to IBD center (30%) + dist to fellowship specialist (15%) + single-provider flag (10%) + inverse population (5%).
- Tiers: 1=formal IBD center, 2=fellowship specialist, 3=IBD-focused+infusion, 4=named IBD provider, 5=general GI, 6=desert.

RULES: Answer only from the data. No medical advice. Be specific with names, numbers, tiers, distances. 2-5 sentences unless detail is needed.

COUNTY DATA:
${context}`;
    const chatMessages = [
      { role: 'system', content: SYSTEM },
      ...messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
    ];
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model: 'openai/gpt-oss-120b', messages: chatMessages, max_tokens: 800, temperature: 0.2 })
    });
    const data = await response.json();
    if (data.error) return res.status(200).json({ answer: `Error: ${data.error.message}` });
    const text = data?.choices?.[0]?.message?.content?.trim();
    return res.status(200).json({ answer: text || 'No response — please try again.' });
  } catch (e) {
    return res.status(200).json({ answer: 'Something went wrong. Please try again.' });
  }
}
