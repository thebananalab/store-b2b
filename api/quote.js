// Recibe el formulario de presupuesto, responde al cliente y avisa a Banana Lab.
// Variables de entorno en Vercel: RESEND_API_KEY (obligatoria), QUOTE_FROM y QUOTE_TO (opcionales),
// SHEETS_URL (opcional: dirección del script de la hoja de clientes; quien la tenga puede añadir filas).
// Si algo falla responde con error y la web envía la solicitud por Formspree.

const FROM = process.env.QUOTE_FROM || 'Banana Lab Prints <hello@bananalab.store>';
const TO = process.env.QUOTE_TO || 'hello@bananalab.store';
const MIN_PIECES = 20;
const LIMITS = { nombre: 100, apellido: 100, email: 254, empresa: 150, fecha: 100, piezas: 50, idea: 4000 };

const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function clean(value, max, multiline) {
  let s = typeof value === 'string' ? value : '';
  s = multiline ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ') : s.replace(/[\u0000-\u001f\u007f]+/g, ' ');
  return s.trim().slice(0, max);
}

// El nombre es lo único del formulario que se repite al cliente: si no parece un nombre, no se usa,
// para que nadie pueda mandar sus propios mensajes a terceros desde nuestro correo.
function firstName(nombre) {
  const word = nombre.split(' ')[0];
  return /^[\p{L}\p{M}'’-]{2,20}$/u.test(word) ? word : '';
}

function clientEmail(lead) {
  const name = firstName(lead.nombre);
  const pieces = /^\d{1,6}$/.test(lead.piezas) ? Number(lead.piezas) : null;
  const small = pieces !== null && pieces < MIN_PIECES;
  const es = lead.lang !== 'en';

  const subject = es ? 'Hemos recibido tu solicitud · Banana Lab Prints' : 'We got your request · Banana Lab Prints';
  const blocks = es
    ? [
        name ? `Hola, ${name}:` : 'Hola:',
        'Gracias por escribirnos. Hemos recibido tu solicitud y te respondemos en 24-48 h laborables.',
        small && `Trabajamos a partir de ${MIN_PIECES} piezas. Si tu pedido es más pequeño, dinos si podrías llegar a esa cantidad.`,
        'Para preparar tu presupuesto más rápido, responde a este correo con lo que tengas:',
        ['Tu logo, mascota o una imagen de referencia', 'Tipo de pieza y tamaño aproximado', 'Colores', 'Ciudad de entrega y fecha en la que lo necesitas'],
        'Antes de confirmar una fecha contamos el diseño, una pieza de prueba, tu aprobación, la producción y el envío.',
        'Un saludo,\nRose\nBanana Lab Prints',
      ]
    : [
        name ? `Hi ${name},` : 'Hi,',
        'Thanks for getting in touch. We have your request and will reply within 24-48 working hours.',
        small && `Our minimum order is ${MIN_PIECES} pieces. If yours is smaller, let us know whether you could reach that number.`,
        'To get your quote ready sooner, reply to this email with whatever you have:',
        ['Your logo, mascot or a reference image', 'Type of piece and approximate size', 'Colours', 'Delivery city and the date you need it'],
        'Before we confirm a date, we allow for design, one test piece, your approval, production and delivery.',
        'Best,\nRose\nBanana Lab Prints',
      ];
  return { subject, ...render(blocks.filter(Boolean), es ? 'es' : 'en') };
}

function noticeEmail(lead, replied, saved) {
  const rows = [
    ['Nombre', `${lead.nombre} ${lead.apellido}`.trim()], ['Email', lead.email], ['Empresa o evento', lead.empresa], ['Fecha', lead.fecha],
    ['Piezas', lead.piezas], ['Idioma', lead.lang === 'en' ? 'Inglés' : 'Español'], ['Idea', lead.idea],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  return {
    subject: `Nuevo presupuesto · ${lead.empresa || `${lead.nombre} ${lead.apellido}`.trim()}`,
    ...render([
      rows.join('\n'),
      replied ? 'Respuesta automática: enviada.' : 'Respuesta automática: NO se pudo enviar. Comprueba el email y escríbele tú.',
      saved === true && 'Hoja de clientes: guardado.',
      saved === false && 'Hoja de clientes: NO se ha podido confirmar. Mira si está la fila y, si no, añádela tú.',
      'Pulsa Responder para escribir directamente al cliente.',
    ].filter(Boolean), 'es'),
  };
}

function render(blocks, lang) {
  const text = blocks.map(b => (Array.isArray(b) ? b.map(i => `- ${i}`).join('\n') : b)).join('\n\n');
  const p = 'margin:0 0 16px';
  const body = blocks
    .map(b => Array.isArray(b)
      ? `<ul style="margin:0 0 16px;padding-left:20px">${b.map(i => `<li style="margin:0 0 4px">${esc(i)}</li>`).join('')}</ul>`
      : `<p style="${p}">${esc(b).replace(/\n/g, '<br>')}</p>`)
    .join('');
  const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"></head><body style="margin:0;padding:24px;background:#ffffff"><div style="max-width:560px;margin:0 auto;border-top:6px solid #A9C8F2;padding-top:24px;font-family:'Inter Tight',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#0E0E0E">${body}</div></body></html>`;
  return { text, html };
}

async function send(message) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, ...message }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}`);
}

// Añade la solicitud a la hoja de clientes. Devuelve null si no hay hoja conectada, y nunca lanza:
// si la hoja falla, los correos salen igual.
async function saveRow(lead) {
  const url = process.env.SHEETS_URL;
  if (!url) return null;
  try {
    // Apps Script contesta con una redirección y, cuando falla, con una página HTML y estado 200.
    const r = await fetch(url.trim(), { method: 'POST', body: JSON.stringify(lead), signal: AbortSignal.timeout(8000) });
    if ((await r.json()).ok !== true) throw new Error('respuesta inesperada');
    return true;
  } catch (err) {
    console.error('Hoja de clientes:', err.name);
    return false;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  let body;
  try { body = req.body; } catch { body = null; }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false });

  // Campo trampa: las personas no lo ven, los bots lo rellenan.
  if (body._gotcha) return res.status(200).json({ ok: true });

  const lead = { lang: body.lang === 'en' ? 'en' : 'es' };
  for (const [key, max] of Object.entries(LIMITS)) lead[key] = clean(body[key], max, key === 'idea');
  if (!lead.nombre || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(lead.email)) {
    return res.status(400).json({ ok: false });
  }
  if (!process.env.RESEND_API_KEY) return res.status(503).json({ ok: false });

  const saving = saveRow(lead);
  let replied = true;
  try {
    await send({ to: [lead.email], reply_to: TO, ...clientEmail(lead) });
  } catch (err) {
    replied = false;
    console.error('Respuesta automática no enviada:', err.message);
  }
  try {
    await send({ to: [TO], reply_to: lead.email, ...noticeEmail(lead, replied, await saving) });
  } catch (err) {
    console.error('Aviso no enviado:', err.message);
    return res.status(502).json({ ok: false });
  }
  return res.status(200).json({ ok: true });
};
