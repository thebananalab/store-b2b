// Chat de la web. Se abre con el botón flotante o con cualquier elemento [data-chat].
(function () {
  const es = document.documentElement.lang !== 'en';
  const T = es ? {
    open: 'Habla con Banana', title: 'Banana', sub: 'Empleada nº 1, en periodo de prueba', tag: 'Asistente con IA', close: 'Cerrar chat',
    hello: 'Hola, soy Banana, empleada nº 1 de Banana Lab Prints y su asistente con IA. Encantada de anunciar que hoy atiendo yo.\n\nCuéntame qué quieres imprimir y le preparo tu solicitud a Rose, mi jefa. Estoy en periodo de prueba, así que me lo voy a tomar muy en serio.',
    chips: ['Quiero llaveros con nuestro logo', 'Es para un evento', '¿Cuánto cuesta?'],
    ph: 'Escribe aquí…', send: 'Enviar', typing: 'Banana está escribiendo…',
    note: 'Las respuestas las genera una IA y pueden tener errores. Rose, la jefa, revisa cada solicitud.',
    fail: 'He tenido un problema técnico y no puedo responder. Usa el formulario o escríbenos a hello@bananalab.store.', retry: 'Reintentar', form: 'Ir al formulario',
    max: 'Hasta aquí llegan mis competencias. Déjale el resto a Rose con el formulario.',
    card: 'Informe para mi jefa', cardSub: 'Tu solicitud. Corrige lo que quieras. Los campos con * son obligatorios.', nombre: 'Nombre', apellido: 'Apellido', email: 'Email', empresa: 'Empresa o evento', fecha: 'Fecha', piezas: 'Nº de piezas', idea: 'Tu idea',
    submit: 'Enviar a Rose →', sending: 'Enviando…', bad: 'No se pudo enviar. Prueba otra vez o escríbenos a hello@bananalab.store.',
    done: 'Enviado. Encantada de anunciar mi primera gestión del día.\n\nRose te responde en 24-48 h laborables. Te llega ahora un correo: contéstalo con tu logo o una imagen de referencia.',
    via: 'Solicitud recogida por Banana en el chat de la web.',
  } : {
    open: 'Talk to Banana', title: 'Banana', sub: 'Employee no. 1, on probation', tag: 'AI assistant', close: 'Close chat',
    hello: 'Hi, I’m Banana, employee no. 1 at Banana Lab Prints and its AI assistant. I’m thrilled to announce that I’m on duty today.\n\nTell me what you’d like printed and I’ll prepare your request for Rose, my boss. I’m on probation, so I’ll be taking this very seriously.',
    chips: ['We want keyrings with our logo', 'It’s for an event', 'How much is it?'],
    ph: 'Type here…', send: 'Send', typing: 'Banana is typing…',
    note: 'Answers are written by AI and can be wrong. Rose, the boss, reviews every request.',
    fail: 'I’ve had a technical problem and can’t reply. Use the form or email us at hello@bananalab.store.', retry: 'Try again', form: 'Go to the form',
    max: 'This is where my responsibilities end. Leave the rest to Rose with the form.',
    card: 'Report for my boss', cardSub: 'Your quote request. Edit as you like. Fields with * are required.', nombre: 'First name', apellido: 'Last name', email: 'Email', empresa: 'Company or event', fecha: 'Date', piezas: 'No. of pieces', idea: 'Your idea',
    submit: 'Send to Rose →', sending: 'Sending…', bad: 'It could not be sent. Try again or email us at hello@bananalab.store.',
    done: 'Sent. Thrilled to announce my first achievement of the day.\n\nRose will reply within 24-48 working hours. You’ll get an email now: answer it with your logo or a reference image.',
    via: 'Solicitud recogida por Banana en el chat de la web.',
  };
  // Al final de la temporada de LinkedIn (4 de marzo de 2027) Banana pasa a ser fija: cambiar aquí "sub" y "hello", y lib/bot.js.
  const MAX_TURNS = 39;
  const DIR = document.currentScript.src.replace(/[^/]*$/, '');
  const STILL = DIR + 'banana.png';
  const JUMP = matchMedia('(prefers-reduced-motion:reduce)').matches ? STILL : DIR + 'banana-salta.gif';

  // La demo sustituye estas dos funciones para no pasar por el servidor.
  const api = Object.assign({
    async ask(messages) {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }) });
      if (!r.ok) throw new Error(r.status);
      return r.json();
    },
    async quote(lead) {
      const r = await fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) });
      if (!r.ok) throw new Error(r.status);
    },
  }, window.bananaChat);

  const css = document.createElement('style');
  css.textContent = `
.bc-fab{position:fixed;right:16px;bottom:16px;z-index:50;display:flex;flex-direction:column;align-items:center;background:none;color:#fff;border:0;padding:0;font:700 15px 'Inter Tight',sans-serif;cursor:pointer}
.bc-fab span{background:var(--ink);padding:9px 14px}
.bc img{image-rendering:pixelated;display:block}
.bc-fab img{height:150px;width:auto;margin:0 -10px -10px;image-rendering:pixelated}
.bc-fab:hover span{background:var(--blue);color:var(--ink)}
.bc-fab.bc-off{visibility:hidden}
.bc-fab[hidden],.bc[hidden]{display:none}
.bc{position:fixed;right:20px;bottom:20px;z-index:51;color-scheme:light;width:390px;height:min(640px,calc(100dvh - 40px));display:flex;flex-direction:column;background:#fff;border:2px solid var(--ink);font:15px/1.4 'Inter Tight',sans-serif;color:var(--ink)}
.bc-top{position:relative;display:flex;align-items:flex-end;gap:14px;background:var(--lilac);padding:12px 12px 0 16px;border-bottom:2px solid var(--ink)}
.bc-top img{height:92px;width:auto}
.bc-top div{padding:0 34px 13px 0;min-width:0}
.bc-top b{display:block;font-size:30px;font-weight:900;letter-spacing:-.05em;line-height:1}
.bc-top span{display:block;font-size:14px;font-weight:600;line-height:1.25;margin-top:4px}
.bc-top .bc-ai{display:inline-block;background:var(--ink);color:#fff;font-size:12px;padding:2px 7px;margin-top:7px}
.bc-x{position:absolute;top:2px;right:2px;width:44px;height:44px;border:0;background:none;font-size:26px;line-height:1;cursor:pointer;color:inherit}
.bc-log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px;display:flex;flex-direction:column;gap:10px}
.bc-m{max-width:86%;padding:10px 13px;white-space:pre-wrap;overflow-wrap:anywhere;background:#f2f2f2;align-self:flex-start;margin:0}
.bc-m.me{background:var(--ink);color:#fff;align-self:flex-end}
.bc-chips{display:flex;flex-wrap:wrap;gap:8px}
.bc-chips button{font:600 14px 'Inter Tight',sans-serif;color:var(--ink);background:#fff;border:1px solid var(--ink);padding:9px 12px;cursor:pointer;text-align:left}
.bc-chips button:hover{background:var(--blue)}
.bc-wait{display:flex;align-items:center;gap:6px;font-size:14px;color:#555;margin:0}
.bc-wait img{height:64px;width:auto;margin:-6px -8px -4px -14px}
.bc form{all:unset;box-sizing:border-box}
.bc .bc-card{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px;background:var(--pinkbg);border-top:6px solid var(--pink);padding:14px}
.bc-card h3{margin:0;font-size:22px;font-weight:900;letter-spacing:-.04em;line-height:1.1}
.bc-card .bc-sub{margin-top:-6px;font-weight:500}
.bc-card h3,.bc-card .f,.bc-card p{grid-column:1/-1}
.bc-card label{font-size:13px;text-transform:none}
.bc-card .in{font-size:16px;color:var(--ink)}
.bc-card textarea.in{min-height:64px}
.bc-card p{margin:0;font-size:14px;font-weight:600}
.bc-card p:empty{display:none}
.bc .bc-bar{display:flex;border-top:2px solid var(--ink)}
.bc-bar textarea{flex:1;min-width:0;border:0;resize:none;font:16px/1.35 'Inter Tight',sans-serif;color:inherit;background:#fff;padding:13px 14px;height:48px;max-height:120px;border-radius:0}
.bc-bar textarea:focus{outline:none;box-shadow:inset 0 0 0 2px var(--blue)}
.bc-bar button{border:0;background:var(--ink);color:#fff;font:700 14px 'Inter Tight',sans-serif;padding:0 18px;cursor:pointer}
.bc button:disabled{opacity:.45;cursor:default}
.bc button:focus-visible,.bc-fab:focus-visible{outline:3px solid #2f6fd0;outline-offset:2px}
.bc-note{font-size:12px;padding:6px 14px 8px;margin:0;color:#555}
@media (max-width:520px){.bc-fab{right:8px;bottom:10px;font-size:14px}.bc-fab span{padding:7px 10px}.bc-fab img{height:84px;margin-bottom:-6px}.bc{inset:auto 0 0 0;width:auto;height:min(88dvh,680px);border-width:2px 0 0}}`;
  document.head.append(css);

  function el(tag, props, ...kids) {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  }

  const fab = el('button', { className: 'bc-fab', type: 'button' });
  fab.append(el('img', { src: JUMP, alt: '', width: 172, height: 163 }), el('span', { textContent: T.open }));

  const log = el('div', { className: 'bc-log' });
  log.setAttribute('role', 'log');
  const input = el('textarea', { placeholder: T.ph, maxLength: 1000, rows: 1 });
  input.setAttribute('aria-label', T.ph);
  const sendBtn = el('button', { type: 'submit', textContent: T.send });
  const bar = el('form', { className: 'bc-bar' }, input, sendBtn);
  const closeBtn = el('button', { className: 'bc-x', type: 'button', textContent: '×' });
  closeBtn.setAttribute('aria-label', T.close);
  const top = el('div', { className: 'bc-top' });
  top.append(el('img', { src: STILL, alt: '', width: 83, height: 139 }),
    el('div', {}, el('b', { textContent: T.title }), el('span', { textContent: T.sub }), el('span', { className: 'bc-ai', textContent: T.tag })), closeBtn);
  const box = el('section', { className: 'bc', hidden: true }, top, log, bar, el('p', { className: 'bc-note', textContent: T.note }));
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', T.title);
  document.body.append(fab, box);

  const shortForm = document.querySelector('details.corto');
  const history = [];
  let busy = false, card = null, filled = {}, chips = null, opener = fab, sent = false;

  const toEnd = () => { log.scrollTop = log.scrollHeight; };
  // El final se ve entero si cabe; si la ficha es más alta que el chat, se empieza por su principio.
  function reveal(node) {
    toEnd();
    const gap = node.getBoundingClientRect().top - log.getBoundingClientRect().top;
    if (gap < 0) log.scrollTop += gap - 12;
  }
  function say(text, me) {
    const n = el('p', { className: me ? 'bc-m me' : 'bc-m', textContent: text });
    log.append(n);
    return n;
  }
  function showChips(items) {
    if (chips) chips.remove();
    chips = null;
    if (!items.length) return;
    chips = el('div', { className: 'bc-chips' }, ...items.map(([label, run]) => el('button', { type: 'button', textContent: label, onclick: run })));
    log.append(chips);
  }
  const answers = list => list.map(t => [t, () => send(t)]);

  function setBusy(on) {
    busy = on;
    sendBtn.disabled = on;
  }

  function goToForm() {
    close();
    if (shortForm) shortForm.open = true;
    document.getElementById('contacto').scrollIntoView();
    document.getElementById('nombre').focus({ preventScroll: true });
  }

  async function ask() {
    setBusy(true);
    showChips([]);
    const dots = el('p', { className: 'bc-wait' }, el('img', { src: JUMP, alt: '', width: 172, height: 163 }), T.typing);
    log.append(dots);
    toEnd();
    try {
      const a = await api.ask(history.slice());
      if (!a || typeof a.respuesta !== 'string' || !a.respuesta.trim()) throw new Error('empty');
      const reply = a.respuesta.trim().slice(0, 1500);
      dots.remove();
      history.push({ role: 'assistant', content: reply });
      const bubble = say(reply);
      if (a.lista && !sent) {
        showCard(a.solicitud || {});
        reveal(bubble);
      } else {
        showChips(answers((Array.isArray(a.opciones) ? a.opciones : []).filter(o => typeof o === 'string' && o).slice(0, 4)));
        toEnd();
      }
    } catch (err) {
      dots.remove();
      say(T.fail);
      showChips([[T.retry, ask], [T.form, goToForm]]);
      toEnd();
    }
    setBusy(false);
  }

  function send(text) {
    text = text.trim();
    if (!text || busy) return;
    say(text, true);
    if (history.length > MAX_TURNS) {
      say(T.max);
      showChips([[T.form, goToForm]]);
      return toEnd();
    }
    // Si la respuesta anterior falló, el último turno ya es de la persona: se amplía.
    const last = history[history.length - 1];
    if (last && last.role === 'user') last.content = `${last.content}\n${text}`.slice(-3000);
    else history.push({ role: 'user', content: text });
    ask();
  }

  function showCard(s) {
    const old = card ? Object.fromEntries(new FormData(card)) : {};
    if (card) card.remove();
    // Lo que la persona haya corregido a mano en la ficha manda sobre lo que propone el bot.
    const next = {};
    for (const k of ['empresa', 'fecha', 'piezas', 'idea']) {
      const proposed = typeof s[k] === 'string' ? s[k] : '';
      next[k] = k in old && old[k] !== filled[k] ? old[k] : proposed;
    }
    filled = next;
    const field = (name, tag, props, wide) => {
      const i = el(tag, { className: 'in', name, ...props });
      return el('label', { className: wide ? 'f' : '' }, props.required ? `${T[name]} *` : T[name], i);
    };
    const status = el('p');
    status.setAttribute('role', 'status');
    const go = el('button', { className: 'btn', type: 'submit', textContent: T.submit });
    card = el('form', { className: 'bc-card' },
      el('h3', { textContent: T.card }), el('p', { className: 'bc-sub', textContent: T.cardSub }),
      field('nombre', 'input', { required: true, autocomplete: 'given-name', value: old.nombre || '', maxLength: 100 }),
      field('apellido', 'input', { required: true, autocomplete: 'family-name', value: old.apellido || '', maxLength: 100 }),
      field('email', 'input', { required: true, type: 'email', autocomplete: 'email', value: old.email || '', maxLength: 254 }, true),
      field('empresa', 'input', { value: next.empresa, maxLength: 150 }, true),
      field('fecha', 'input', { value: next.fecha, maxLength: 100 }),
      field('piezas', 'input', { value: next.piezas, maxLength: 50 }),
      field('idea', 'textarea', { value: next.idea, maxLength: 3000 }, true),
      el('div', { className: 'f' }, go), status);
    card.addEventListener('submit', async e => {
      e.preventDefault();
      const lead = { ...Object.fromEntries(new FormData(card)), lang: document.documentElement.lang };
      lead.idea = `${lead.idea}\n\n${T.via}`.trim();
      go.disabled = true;
      status.textContent = T.sending;
      try {
        await api.quote(lead);
        sent = true;
        card.remove();
        card = null;
        say(T.done);
        toEnd();
        input.focus();
      } catch (err) {
        status.textContent = T.bad;
        go.disabled = false;
      }
    });
    log.append(card);
  }

  function open(from) {
    opener = from;
    box.hidden = false;
    fab.hidden = true;
    if (!log.childElementCount) {
      say(T.hello);
      showChips(answers(T.chips));
    }
    input.focus();
  }
  function close() {
    box.hidden = true;
    fab.hidden = false;
    opener.focus({ preventScroll: true });
  }

  fab.addEventListener('click', () => open(fab));
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });
  // Enlaces y botones de la página: abren el chat y, si llevan texto en data-chat, lo mandan.
  document.querySelectorAll('[data-chat]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    open(b);
    send(b.dataset.chat);
  }));
  // Banana es la forma principal de pedir presupuesto. Sin este script se ve solo el formulario.
  const start = document.querySelector('[data-chat-form]');
  if (start) {
    start.hidden = false;
    if (shortForm) shortForm.open = false;
    const field = start.querySelector('textarea');
    start.addEventListener('submit', e => {
      e.preventDefault();
      open(start.querySelector('[type=submit]'));
      if (busy) return;
      send(field.value);
      field.value = '';
    });
    field.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); start.requestSubmit(); }
    });
    // Con la zona de contacto a la vista el botón flotante sobra.
    new IntersectionObserver(([e]) => fab.classList.toggle('bc-off', e.isIntersecting), { threshold: 0.1 }).observe(start.closest('section'));
  }
  bar.addEventListener('submit', e => {
    e.preventDefault();
    if (busy) return;
    const text = input.value;
    input.value = '';
    send(text);
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); bar.requestSubmit(); }
  });
})();
