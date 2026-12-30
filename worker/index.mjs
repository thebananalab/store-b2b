// Entrada en Cloudflare. Reutiliza las funciones de api/ tal como están escritas para Vercel (req, res),
// así la misma web funciona en los dos sitios durante la mudanza.
// Para añadir una función: importarla y ponerla en ROUTES (las de estilo Vercel, con fromVercel).

import quote from '../api/quote.js';

const ROUTES = {
  '/api/quote': fromVercel(quote),
};

function fromVercel(handler) {
  return async request => {
    const url = new URL(request.url);
    const headers = Object.fromEntries(request.headers);
    headers.host = url.host;
    headers['x-real-ip'] = request.headers.get('cf-connecting-ip') || '';

    let body;
    if ((headers['content-type'] || '').includes('application/json')) {
      try { body = await request.json(); } catch { body = undefined; }
    }

    let status = 200;
    let payload = null;
    const out = new Headers();
    const res = {
      setHeader(name, value) { out.set(name, value); return res; },
      status(code) { status = code; return res; },
      json(data) { out.set('Content-Type', 'application/json; charset=utf-8'); payload = JSON.stringify(data); return res; },
    };
    await handler({ method: request.method, url: url.pathname + url.search, headers, body }, res);
    return new Response(payload, { status, headers: out });
  };
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const route = Object.hasOwn(ROUTES, path) && ROUTES[path];
    if (!route) return new Response('404 · Página no encontrada / Page not found', { status: 404 });
    try {
      return await route(request, env);
    } catch (err) {
      console.error('Error en', path, err.message);
      return Response.json({ ok: false }, { status: 500 });
    }
  },
};
