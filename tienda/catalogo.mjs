// Productos, precios y envío de la tienda. Es la única fuente: la usan las páginas y el pago.
// Precios en céntimos, IVA incluido. null = Rose aún no lo ha decidido (se marca en amarillo y no se puede cobrar).
export const TIENDA = {
  abierta: false, // pasar a true para aceptar pedidos de verdad
  envio: { precio: null, plazo: null }, // plazo en días laborables, p. ej. [5, 8]
  paises: ['ES'],
  maxUnidades: 10,
};

export const PRODUCTOS = {
  bloom: {
    nombre: 'Set Bloom',
    url: '/tienda/bloom/',
    precio: 4500,
    variantes: { set: { nombre: 'Naranja, lila y rosa', foto: '/assets/bloom-catalogo.jpg' } },
  },
  'soporte-ojitos': {
    nombre: 'Soporte 13" · Ojitos',
    url: '/tienda/soporte-ojitos/',
    precio: null,
    variantes: {
      verde: { nombre: 'Verde', foto: '/assets/soporte-ojos-verde.jpg' },
      rosa: { nombre: 'Rosa', foto: '/assets/soporte-ojos-rosa.jpg' },
      lila: { nombre: 'Lila', foto: '/assets/soporte-ojos-lila.jpg' },
    },
  },
  'soporte-topos': {
    nombre: 'Soporte 13" · Topos',
    url: '/tienda/soporte-topos/',
    precio: null,
    variantes: { lila: { nombre: 'Lila con topos verdes', foto: '/assets/soporte-topos-lila.jpg' } },
  },
};

// Deja solo líneas válidas y junta las repetidas. Vale para la bolsa del navegador y para el servidor.
export function limpiarBolsa(lineas) {
  const out = [];
  for (const l of Array.isArray(lineas) ? lineas.slice(0, 50) : []) {
    const id = l?.id, variante = l?.variante, n = Math.floor(Number(l?.cantidad));
    if (!Object.hasOwn(PRODUCTOS, id) || !Object.hasOwn(PRODUCTOS[id].variantes, variante) || !(n >= 1)) continue;
    const ya = out.find(o => o.id === id && o.variante === variante);
    const cantidad = Math.min(TIENDA.maxUnidades, n + (ya ? ya.cantidad : 0));
    if (ya) ya.cantidad = cantidad; else out.push({ id, variante, cantidad });
  }
  return out;
}
