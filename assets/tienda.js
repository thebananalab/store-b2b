import { TIENDA, PRODUCTOS, limpiarBolsa } from '/tienda/catalogo.mjs';

const CLAVE = 'banana-bolsa';
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const euros = c => (c / 100).toLocaleString('es-ES', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';

// Datos que salen del catálogo. Lo que falta por decidir se marca en amarillo.
const { envio } = TIENDA;
const plazo = envio.plazo && (envio.plazo[0] === envio.plazo[1] ? `${envio.plazo[0]}` : `${envio.plazo[0]}-${envio.plazo[1]}`);
function poner(el, valor, falta) {
  el.classList.toggle('pte', valor == null);
  el.textContent = valor ?? falta;
}
const ponerPrecio = (el, c) => poner(el, c == null ? null : euros(c), 'precio por decidir');
$$('[data-precio]').forEach(el => ponerPrecio(el, PRODUCTOS[el.dataset.precio].precio));
$$('[data-dato=envio]').forEach(el => poner(el, envio.precio == null ? null : euros(envio.precio), 'coste por decidir'));
$$('[data-dato=plazo]').forEach(el => poner(el, plazo && `${plazo} días laborables`, 'plazo por decidir'));

// Bolsa: se guarda en el navegador del cliente.
let bolsa = [];
try { bolsa = limpiarBolsa(JSON.parse(localStorage.getItem(CLAVE))); } catch {}
function guardar(nueva) {
  bolsa = limpiarBolsa(nueva);
  try { localStorage.setItem(CLAVE, JSON.stringify(bolsa)); } catch {}
  pintar();
}
const unidades = () => bolsa.reduce((n, l) => n + l.cantidad, 0);
// null si falta el precio de algún producto
const subtotal = () => bolsa.reduce((t, l) => {
  const { precio } = PRODUCTOS[l.id];
  return t == null || precio == null ? null : t + precio * l.cantidad;
}, 0);

const cajon = document.createElement('dialog');
cajon.className = 'cajon';
cajon.setAttribute('aria-label', 'Tu bolsa');
cajon.innerHTML = `<div class="cj">
  <div class="cj-t"><h2>Tu bolsa<sup data-n></sup></h2><button type="button" class="x" aria-label="Cerrar">×</button></div>
  <div data-lineas></div>
  <div class="cj-e"><span class="lbl rosa">¿Es para tu empresa o evento?</span><p>Desde 20 piezas te hacemos presupuesto con tu logo. <a href="/#contacto">Pedir presupuesto →</a></p></div>
  <div class="cj-f" data-llena><p class="nota">IVA incluido. El envío se elige en el siguiente paso.</p><a class="big" href="/tienda/pago/">Seguir con el pedido · <span data-total></span></a></div>
</div>`;
document.body.append(cajon);
cajon.addEventListener('click', e => { if (e.target === cajon || e.target.closest('.x')) cajon.close(); });
$$('[data-abrir-bolsa]').forEach(b => b.addEventListener('click', () => cajon.showModal()));

function linea(l, i) {
  const p = PRODUCTOS[l.id], v = p.variantes[l.variante];
  const el = document.createElement('div');
  el.className = 'it';
  el.innerHTML = `<a class="thumb"><img alt="" width="96" height="96"></a>
    <div><a class="nm"></a><div class="meta">Color: <span></span></div>
    <div class="qty"><button type="button" data-d="-1">−</button><b></b><button type="button" data-d="1">+</button></div></div>
    <div class="it-d"><strong></strong><button type="button" class="quitar">Quitar</button></div>`;
  $$('a', el).forEach(a => { a.href = p.url; });
  $('img', el).src = v.foto;
  $('.thumb', el).setAttribute('aria-label', p.nombre);
  $('a.nm', el).textContent = p.nombre;
  $('.meta span', el).textContent = v.nombre;
  $('.qty b', el).textContent = l.cantidad;
  ponerPrecio($('strong', el), p.precio == null ? null : p.precio * l.cantidad);
  $$('.qty button', el).forEach(b => {
    const d = Number(b.dataset.d);
    b.dataset.foco = `${l.id}/${l.variante}/${d}`;
    b.setAttribute('aria-label', `${d > 0 ? 'Añadir' : 'Quitar'} una unidad de ${p.nombre}, ${v.nombre}`);
    b.disabled = d > 0 && l.cantidad >= TIENDA.maxUnidades;
    b.addEventListener('click', () => guardar(bolsa.map((o, k) => (k === i ? { ...o, cantidad: o.cantidad + d } : o))));
  });
  const q = $('.quitar', el);
  q.setAttribute('aria-label', `Quitar ${p.nombre}, ${v.nombre}`);
  q.addEventListener('click', () => guardar(bolsa.filter((_, k) => k !== i)));
  return el;
}

function pintar() {
  const foco = document.activeElement?.dataset?.foco, enCajon = cajon.contains(document.activeElement);
  const n = unidades();
  $$('[data-n]').forEach(el => { el.textContent = `(${n})`; });
  $$('[data-lineas]').forEach(c => {
    if (n) return c.replaceChildren(...bolsa.map(linea));
    c.innerHTML = '<p class="vacia">Aún no hay nada por aquí. <a href="/tienda/#catalogo">Ver el catálogo →</a></p>';
  });
  $$('[data-llena]').forEach(el => { el.hidden = !n; });
  const sub = subtotal();
  $$('[data-total]').forEach(el => ponerPrecio(el, sub));

  const recogida = $('input[name=entrega][value=recogida]')?.checked;
  const porte = recogida ? 0 : envio.precio;
  $$('[data-envio]').forEach(el => poner(el, porte == null ? null : euros(porte), 'coste por decidir'));
  $$('[data-final]').forEach(el => ponerPrecio(el, sub == null || porte == null ? null : sub + porte));

  // Al repintar no se pierde el foco del teclado.
  if (foco) $$('[data-foco]', enCajon ? cajon : document).find(b => b.dataset.foco === foco && !b.disabled)?.focus();
}

// Ficha: galería y color
const ficha = $('[data-ficha]');
if (ficha) {
  const grande = $('[data-grande]', ficha), minis = $$('.th', ficha), colores = $$('input[name=color]', ficha);
  const ver = b => {
    grande.src = $('img', b).src;
    grande.alt = b.getAttribute('aria-label');
    minis.forEach(m => m.setAttribute('aria-pressed', m === b));
  };
  const color = v => {
    const c = colores.find(x => x.value === v);
    if (!c) return;
    c.checked = true;
    $('[data-color]', ficha).textContent = PRODUCTOS[ficha.dataset.ficha].variantes[v].nombre;
    ver(minis.find(m => m.dataset.color === v));
  };
  minis.forEach(m => m.addEventListener('click', () => (m.dataset.color ? color(m.dataset.color) : ver(m))));
  colores.forEach(c => c.addEventListener('change', () => color(c.value)));
  color(new URLSearchParams(location.search).get('color'));
  $('[data-anadir]', ficha).addEventListener('click', () => {
    const variante = colores.find(c => c.checked)?.value || Object.keys(PRODUCTOS[ficha.dataset.ficha].variantes)[0];
    guardar([...bolsa, { id: ficha.dataset.ficha, variante, cantidad: 1 }]);
    cajon.showModal();
  });
}

// Pago
const pago = $('#pago');
if (pago) {
  const msg = $('#msg'), btn = $('button[type=submit]', pago);
  $$('input[name=entrega]', pago).forEach(r => r.addEventListener('change', pintar));
  pago.addEventListener('submit', async e => {
    e.preventDefault();
    if (!bolsa.length) { msg.textContent = 'Tu bolsa está vacía.'; return; }
    btn.disabled = true;
    msg.textContent = 'Abriendo la página de pago…';
    let error;
    try {
      const r = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bolsa, entrega: new FormData(pago).get('entrega'), acepta: $('#acepta').checked }),
      });
      const d = await r.json();
      if (r.ok) { location.href = d.url; return; }
      error = d.error;
    } catch {}
    msg.textContent = ['cerrada', 'precio', 'envio'].includes(error)
      ? 'La tienda todavía no acepta pedidos. Escríbenos a hello@bananalab.store y te avisamos cuando abra.'
      : 'No se ha podido abrir el pago y no te hemos cobrado nada. Prueba otra vez o escríbenos a hello@bananalab.store.';
    btn.disabled = false;
  });
  // Al volver atrás desde Stripe el botón vuelve a funcionar.
  addEventListener('pageshow', () => { btn.disabled = false; msg.textContent = ''; });
}

if (document.body.dataset.pagina === 'gracias' && new URLSearchParams(location.search).get('pedido')) bolsa = [];
guardar(bolsa);
addEventListener('storage', e => {
  if (e.key !== CLAVE) return;
  try { bolsa = limpiarBolsa(JSON.parse(e.newValue)); } catch { bolsa = []; }
  pintar();
});
