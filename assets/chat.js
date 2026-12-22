// Chat de la web. Se abre con el botón flotante o con cualquier elemento [data-chat].
(function () {
  const es = document.documentElement.lang !== 'en';
  const T = es ? {
    open: '¿Hablamos?', title: 'Banana Bot', sub: 'Asistente automático', close: 'Cerrar chat',
    hello: '¡Hola! Soy el asistente automático de Banana Lab Prints. Cuéntame qué tienes en mente y preparo tu solicitud de presupuesto para Rose.',
    chips: ['Quiero llaveros con nuestro logo', 'Es para un evento', '¿Cuánto cuesta?'],
    ph: 'Escribe aquí…', send: 'Enviar', typing: 'Escribiendo…',
    note: 'Las respuestas las genera una IA y pueden tener errores. Rose revisa cada solicitud.',
    fail: 'Ahora mismo no puedo responder. Usa el formulario o escríbenos a hello@bananalab.store.', retry: 'Reintentar', form: 'Ir al formulario',
    max: 'Hasta aquí llego por chat. Déjale el resto a Rose con el formulario.',
    card: 'Tu solicitud', nombre: 'Nombre', email: 'Email', empresa: 'Empresa o evento', fecha: 'Fecha', piezas: 'Nº de piezas', idea: 'Tu idea',
    submit: 'Enviar a Rose →', sending: 'Enviando…', bad: 'No se pudo enviar. Prueba otra vez o escríbenos a hello@bananalab.store.',
    done: '¡Enviado! Rose te responde en 24-48 h laborables. Te llega ahora un correo: contéstalo con tu logo o una imagen de referencia.',
    via: 'Solicitud hecha desde el chat de la web.',
  } : {
    open: 'Chat with us', title: 'Banana Bot', sub: 'Automated assistant', close: 'Close chat',
    hello: 'Hi! I’m the automated assistant at Banana Lab Prints. Tell me what you have in mind and I’ll put together your quote request for Rose.',
    chips: ['We want keyrings with our logo', 'It’s for an event', 'How much is it?'],
    ph: 'Type here…', send: 'Send', typing: 'Typing…',
    note: 'Answers are written by AI and can be wrong. Rose reviews every request.',
    fail: 'I can’t reply right now. Use the form or email us at hello@bananalab.store.', retry: 'Try again', form: 'Go to the form',
    max: 'That’s as far as I can go in chat. Leave the rest to Rose with the form.',
    card: 'Your request', nombre: 'Name', email: 'Email', empresa: 'Company or event', fecha: 'Date', piezas: 'No. of pieces', idea: 'Your idea',
    submit: 'Send to Rose →', sending: 'Sending…', bad: 'It could not be sent. Try again or email us at hello@bananalab.store.',
    done: 'Sent! Rose will reply within 24-48 working hours. You’ll get an email now: answer it with your logo or a reference image.',
    via: 'Solicitud hecha desde el chat de la web.',
  };
  const MAX_TURNS = 39;
  const BANANA = '<svg viewBox="28 28 120 120" aria-hidden="true"><path d="M50.5 109H70V99.25H83V89.5H96V76.5H102.5V63.5H109V50.5H128.5V63.5H135V83H141.5V115.5H135V128.5H122V135H109V141.5H70V135H57V128.5H50.5V109Z" fill="#111214"/><path d="M57 115.5H76.5V105.75H89.5V96H102.5V83H109V70H115.5V63.5H122V70H128.5V89.5H135V109H128.5V122H115.5V128.5H102.5V135H76.5V128.5H63.5V122H57V115.5Z" fill="#FFDD00"/><path d="M63.5 122H89.5V115.5H109V109H122V96H128.5V89.5H135V109H128.5V122H115.5V128.5H102.5V135H76.5V128.5H63.5V122Z" fill="#FFB900"/></svg>';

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
.bc-fab{position:fixed;right:20px;bottom:20px;z-index:50;display:flex;align-items:center;gap:8px;background:var(--ink);color:#fff;border:0;padding:8px 18px 8px 8px;font:700 14px 'Inter Tight',sans-serif;cursor:pointer}
.bc-fab svg,.bc-top svg{width:40px;height:40px;background:var(--blue);flex:none}
.bc-fab[hidden],.bc[hidden]{display:none}
.bc{position:fixed;right:20px;bottom:20px;z-index:51;width:390px;height:min(640px,calc(100dvh - 40px));display:flex;flex-direction:column;background:#fff;border:2px solid var(--ink);font:15px/1.4 'Inter Tight',sans-serif;color:var(--ink)}
.bc-top{display:flex;align-items:center;gap:10px;background:var(--blue);padding:8px 8px 8px 10px;border-bottom:2px solid var(--ink)}
.bc-top b{display:block;font-size:18px;font-weight:900;letter-spacing:-.03em;line-height:1.1}
.bc-top span{font-size:13px}
.bc-x{margin-left:auto;width:44px;height:44px;border:0;background:none;font-size:26px;line-height:1;cursor:pointer;color:inherit}
.bc-log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px;display:flex;flex-direction:column;gap:10px}
.bc-m{max-width:86%;padding:10px 13px;white-space:pre-wrap;overflow-wrap:anywhere;background:#f2f2f2;align-self:flex-start;margin:0}
.bc-m.me{background:var(--ink);color:#fff;align-self:flex-end}
.bc-chips{display:flex;flex-wrap:wrap;gap:8px}
.bc-chips button{font:600 14px 'Inter Tight',sans-serif;color:var(--ink);background:#fff;border:1px solid var(--ink);padding:9px 12px;cursor:pointer;text-align:left}
.bc-chips button:hover{background:var(--blue)}
.bc-dots{display:flex;gap:5px;padding:15px 13px}
.bc-dots i{width:7px;height:7px;background:var(--ink);animation:bc 1s steps(2) infinite}
.bc-dots i:nth-child(2){animation-delay:.2s}.bc-dots i:nth-child(3){animation-delay:.4s}
@keyframes bc{50%{opacity:.2}}
.bc form{all:unset;box-sizing:border-box}
.bc .bc-card{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px;background:var(--pinkbg);border-top:6px solid var(--pink);padding:14px}
.bc-card h3{margin:0;font-size:20px;font-weight:900;letter-spacing:-.03em}
.bc-card h3,.bc-card .f,.bc-card p{grid-column:1/-1}
.bc-card label{font-size:13px;text-transform:none}
.bc-card .in{font-size:16px}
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
@media (max-width:520px){.bc{inset:auto 0 0 0;width:auto;height:min(88dvh,680px);border-width:2px 0 0}}`;
  document.head.append(css);

  function el(tag, props, ...kids) {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  }

  const fab = el('button', { className: 'bc-fab', type: 'button' });
  fab.innerHTML = BANANA;
  fab.append(T.open);

  const log = el('div', { className: 'bc-log' });
  log.setAttribute('role', 'log');
  const input = el('textarea', { placeholder: T.ph, maxLength: 1000, rows: 1 });
  input.setAttribute('aria-label', T.ph);
  const sendBtn = el('button', { type: 'submit', textContent: T.send });
  const bar = el('form', { className: 'bc-bar' }, input, sendBtn);
  const closeBtn = el('button', { className: 'bc-x', type: 'button', textContent: '×' });
  closeBtn.setAttribute('aria-label', T.close);
  const top = el('div', { className: 'bc-top' });
  top.innerHTML = BANANA;
  top.append(el('div', {}, el('b', { textContent: T.title }), el('span', { textContent: T.sub })), closeBtn);
  const box = el('section', { className: 'bc', hidden: true }, top, log, bar, el('p', { className: 'bc-note', textContent: T.note }));
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', T.title);
  document.body.append(fab, box);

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
    document.getElementById('contacto').scrollIntoView();
    document.getElementById('nombre').focus({ preventScroll: true });
  }

  async function ask() {
    setBusy(true);
    showChips([]);
    const dots = el('div', { className: 'bc-m bc-dots' }, el('i'), el('i'), el('i'));
    dots.setAttribute('aria-label', T.typing);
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
      return el('label', { className: wide ? 'f' : '' }, T[name], i);
    };
    const status = el('p');
    status.setAttribute('role', 'status');
    const go = el('button', { className: 'btn', type: 'submit', textContent: T.submit });
    card = el('form', { className: 'bc-card' },
      el('h3', { textContent: T.card }),
      field('nombre', 'input', { required: true, autocomplete: 'name', value: old.nombre || '', maxLength: 100 }),
      field('email', 'input', { required: true, type: 'email', autocomplete: 'email', value: old.email || '', maxLength: 254 }),
      field('empresa', 'input', { required: true, value: next.empresa, maxLength: 150 }, true),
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
  document.querySelectorAll('[data-chat]').forEach(b => b.addEventListener('click', () => open(b)));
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
