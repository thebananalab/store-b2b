// Bot de la web: recibe la conversación, pregunta a Claude y devuelve la siguiente respuesta.
// No guarda nada ni envía correos: la solicitud la manda la persona desde la ficha, por /api/quote.
// Variables de entorno en Vercel: ANTHROPIC_API_KEY (obligatoria) y CHAT_MODEL (opcional).

const Anthropic = require('@anthropic-ai/sdk').default;
const { INSTRUCCIONES, ESQUEMA } = require('../lib/bot.js');

const MODEL = process.env.CHAT_MODEL || 'claude-opus-5-6';
const MAX_MESSAGES = 40;
const MAX_CHARS = 3000;

// Freno sencillo contra abusos: cuenta por visitante en la memoria de cada servidor, así que es aproximado.
// El tope de gasto de verdad es el saldo de la cuenta de Claude.
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 30;
const seen = new Map();

function tooMany(ip) {
  const now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.until < now) seen.delete(k);
  const entry = seen.get(ip);
  if (!entry || entry.until < now) {
    seen.set(ip, { count: 1, until: now + WINDOW_MS });
    return false;
  }
  return ++entry.count > MAX_PER_WINDOW;
}

let client;

// La conversación llega del navegador: solo se aceptan turnos alternos de texto que empiezan y acaban en la persona.
function readMessages(value) {
  if (!Array.isArray(value) || !value.length || value.length > MAX_MESSAGES || value.length % 2 === 0) return null;
  const messages = [];
  for (const [i, m] of value.entries()) {
    const role = i % 2 ? 'assistant' : 'user';
    if (!m || m.role !== role || typeof m.content !== 'string') return null;
    const content = m.content.trim();
    if (!content || content.length > MAX_CHARS) return null;
    messages.push({ role, content });
  }
  return messages;
}

function sameSite(req) {
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  if (!sameSite(req)) return res.status(403).json({ ok: false });
  let body;
  try { body = req.body; } catch { body = null; }
  const messages = readMessages(body && body.messages);
  if (!messages) return res.status(400).json({ ok: false });
  if (tooMany(req.headers['x-real-ip'] || '')) return res.status(429).json({ ok: false });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ ok: false });

  try {
    client ||= new Anthropic({ timeout: 25_000, maxRetries: 1 });
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      system: INSTRUCCIONES,
      messages,
      cache_control: { type: 'ephemeral' },
      output_config: { effort: 'low', format: { type: 'json_schema', schema: ESQUEMA } },
      // Si el modelo rechaza un mensaje por seguridad, otro modelo lo intenta en la misma llamada.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    if (response.stop_reason !== 'end_turn') throw new Error(`stop_reason ${response.stop_reason}`);
    const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
    return res.status(200).json({ ok: true, ...JSON.parse(text) });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      console.error('Bot: límite de uso alcanzado');
      return res.status(429).json({ ok: false });
    }
    console.error('Bot sin respuesta:', err instanceof Anthropic.APIError ? `API ${err.status}` : err.message);
    return res.status(502).json({ ok: false });
  }
};
