// Vercel serverless function: the AI matcher's only route to Gemini.
//
// The Gemini key lives here, in the server's environment (GEMINI_API_KEY), and
// never reaches the browser. Only members signed in with Google can use it:
// the caller's Supabase access token is checked with Supabase first, and
// anonymous accounts are turned away, since anyone can make one of those for
// free. Add a per-user rate limit before opening it wider.
//
// Server environment (Vercel → Settings → Environment Variables):
//   GEMINI_API_KEY      a key on Google's paid tier, so prompts aren't used
//                       for training (the Privacy Policy promises this)
//   SUPABASE_URL        same value as VITE_SUPABASE_URL
//   SUPABASE_ANON_KEY   same value as VITE_SUPABASE_ANON_KEY

const MODEL = 'gemini-2.5-flash';
const MAX_PROMPT = 200_000; // characters

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST only' });
  }
  const { GEMINI_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  if (!GEMINI_API_KEY || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(503).json({ error: 'AI matching is not configured' });
  }

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Sign in first' });
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY },
  });
  if (!who.ok) return res.status(401).json({ error: 'Sign in first' });
  const user = await who.json().catch(() => null);
  if (!user?.id || user.is_anonymous) return res.status(403).json({ error: 'AI matching needs a Google sign-in' });

  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt : '';
  if (!prompt || prompt.length > MAX_PROMPT) return res.status(400).json({ error: 'Bad request' });

  const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
    }),
  });
  if (!upstream.ok) return res.status(502).json({ error: `Gemini returned ${upstream.status}` });
  return res.status(200).json(await upstream.json());
}
