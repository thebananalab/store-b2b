// Crea el pago en Stripe Checkout. Solo usa estándares web: sirve igual en Vercel y en Cloudflare.
// Variable secreta: STRIPE_SECRET_KEY. Con una clave de prueba (sk_test_ o rk_test_) funciona aunque la tienda esté cerrada.
import { TIENDA, PRODUCTOS, limpiarBolsa } from '../tienda/catalogo.mjs';

const json = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

export async function handleCheckout(request, env, tienda = TIENDA, productos = PRODUCTOS) {
  if (request.method !== 'POST') return json(405, { error: 'metodo' });
  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'datos' }); }

  const bolsa = limpiarBolsa(body?.bolsa);
  const entrega = body?.entrega;
  if (!bolsa.length || !['envio', 'recogida'].includes(entrega) || body?.acepta !== true) return json(400, { error: 'datos' });

  const key = env.STRIPE_SECRET_KEY || '';
  if (!key || !(tienda.abierta || /^[sr]k_test_/.test(key))) return json(503, { error: 'cerrada' });
  // Los precios salen siempre del catálogo, nunca de lo que envía el navegador.
  if (bolsa.some(l => !Number.isInteger(productos[l.id].precio))) return json(503, { error: 'precio' });
  if (entrega === 'envio' && !Number.isInteger(tienda.envio.precio)) return json(503, { error: 'envio' });

  const { origin } = new URL(request.url);
  const p = new URLSearchParams({
    mode: 'payment',
    locale: 'es',
    success_url: `${origin}/tienda/gracias/?pedido={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/tienda/pago/`,
    'phone_number_collection[enabled]': 'true',
    'metadata[entrega]': entrega,
  });
  bolsa.forEach((l, i) => {
    const prod = productos[l.id], v = prod.variantes[l.variante], k = `line_items[${i}]`;
    p.set(`${k}[quantity]`, l.cantidad);
    p.set(`${k}[price_data][currency]`, 'eur');
    p.set(`${k}[price_data][unit_amount]`, prod.precio);
    p.set(`${k}[price_data][product_data][name]`, `${prod.nombre} · ${v.nombre}`);
    p.set(`${k}[price_data][product_data][images][0]`, origin + v.foto);
  });
  const resumen = bolsa.map(l => `${l.cantidad} × ${productos[l.id].nombre} (${productos[l.id].variantes[l.variante].nombre})`).join(', ');
  p.set('payment_intent_data[description]', `${entrega === 'envio' ? 'Envío' : 'Recogida en Barcelona'}: ${resumen}`);

  if (entrega === 'envio') {
    tienda.paises.forEach((c, i) => p.set(`shipping_address_collection[allowed_countries][${i}]`, c));
    const s = 'shipping_options[0][shipping_rate_data]';
    p.set(`${s}[type]`, 'fixed_amount');
    p.set(`${s}[display_name]`, 'Envío estándar (península)');
    p.set(`${s}[fixed_amount][amount]`, tienda.envio.precio);
    p.set(`${s}[fixed_amount][currency]`, 'eur');
    tienda.envio.plazo?.forEach((dias, i) => {
      const d = `${s}[delivery_estimate][${i ? 'maximum' : 'minimum'}]`;
      p.set(`${d}[unit]`, 'business_day');
      p.set(`${d}[value]`, dias);
    });
  }

  try {
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Stripe-Version': '2026-12-16.endive' },
      body: p,
      signal: AbortSignal.timeout(10000),
    });
    const data = await r.json();
    if (!r.ok || !data.url) throw new Error(`Stripe ${r.status} ${data.error?.code || ''} ${data.error?.param || ''}`);
    return json(200, { url: data.url });
  } catch (err) {
    console.error('Pago no creado:', err.message);
    return json(502, { error: 'stripe' });
  }
}
