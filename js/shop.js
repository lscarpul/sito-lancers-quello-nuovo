/* Team Store Lancers: carrello salvato nel browser, prenotazione inviata su WhatsApp (o per email) (nessun pagamento online). */
(function () {
  var ROOT = (document.currentScript && document.currentScript.src || '').replace(/js\/shop\.js.*$/, '');
  var KEY = 'lancers-carrello';
  var box = document.querySelector('[data-cart]');
  if (!box) return;
  var EMAIL = box.getAttribute('data-email');
  var WA = (box.getAttribute('data-whatsapp') || '').replace(/[^\d]/g, '');
  var CATS = box.getAttribute('data-cats').split('|');
  var SHOP = box.getAttribute('data-shop');

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return mem; } }
  function save(c) { mem = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} refresh(); }
  var mem = [];
  function euro(v) { return v.toFixed(2).replace('.', ',') + ' €'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function total(c) { return c.reduce(function (t, i) { return t + i.prezzo * i.qta; }, 0); }
  function count(c) { return c.reduce(function (t, i) { return t + i.qta; }, 0); }

  /* ---------- pulsante carrello ---------- */
  var fab = document.querySelector('[data-cart-open]');
  function refresh() {
    var n = count(load());
    document.querySelectorAll('[data-cart-count]').forEach(function (x) { x.textContent = n; });
    if (fab) fab.classList.toggle('has', n > 0);
    if (!box.hidden && view === 'cart') render();
  }

  /* ---------- scheda prodotto ---------- */
  document.querySelectorAll('[data-add]').forEach(function (f) {
    var q = f.querySelector('input[name=qta]');
    f.querySelectorAll('[data-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        q.value = Math.min(20, Math.max(1, (parseInt(q.value, 10) || 1) + parseInt(b.getAttribute('data-q'), 10)));
      });
    });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var s = f.querySelector('input[name=taglia]:checked');
      var ok = f.querySelector('.pd-ok');
      if (!s) { ok.className = 'pd-ok err'; ok.textContent = 'Scegli prima la taglia.'; f.querySelector('.szs').classList.add('need'); return; }
      f.querySelector('.szs').classList.remove('need');
      var n = Math.min(20, Math.max(1, parseInt(q.value, 10) || 1));
      var c = load(), id = f.getAttribute('data-id'), hit = null;
      c.forEach(function (i) { if (i.id === id && i.taglia === s.value) hit = i; });
      if (hit) hit.qta = Math.min(20, hit.qta + n);
      else c.push({ id: id, nome: f.getAttribute('data-nome'), prezzo: parseFloat(f.getAttribute('data-prezzo')), taglia: s.value, qta: n,
        img: f.getAttribute('data-img'), url: f.getAttribute('data-url') });
      save(c);
      ok.className = 'pd-ok';
      ok.innerHTML = 'Aggiunto al carrello: ' + esc(f.getAttribute('data-nome')) + ', taglia ' + esc(s.value) + ' × ' + n + '. <button type="button" data-cart-open>Vai al carrello →</button>';
      ok.querySelector('button').addEventListener('click', open);
      if (fab) { fab.classList.remove('pop'); void fab.offsetWidth; fab.classList.add('pop'); }
    });
  });

  /* ---------- filtro catalogo ---------- */
  document.querySelectorAll('.sp-filter button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.sp-filter button').forEach(function (x) { x.classList.toggle('on', x === b); });
      var f = b.getAttribute('data-f');
      document.querySelectorAll('#catalogo .sp-card').forEach(function (c) { c.hidden = !!f && c.getAttribute('data-cat') !== f; });
    });
  });

  /* ---------- cassetto del carrello ---------- */
  var view = 'cart', lastFocus = null, sending = false;
  function open() {
    lastFocus = document.activeElement;
    view = 'cart'; render();
    box.hidden = false; document.body.classList.add('cart-on');
    requestAnimationFrame(function () { box.classList.add('in'); var x = box.querySelector('.cart-x'); if (x) x.focus(); });
  }
  function close() {
    box.classList.remove('in'); document.body.classList.remove('cart-on');
    setTimeout(function () { box.hidden = true; }, 250);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.querySelectorAll('[data-cart-open]').forEach(function (b) { b.addEventListener('click', open); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !box.hidden) close(); });
  box.addEventListener('click', function (ev) { if (ev.target === box) close(); });

  function head(t) {
    return '<div class="cart-p" role="dialog" aria-modal="true" aria-labelledby="cart-t"><div class="cart-h"><h2 id="cart-t">' + t +
      '</h2><button type="button" class="cart-x" aria-label="Chiudi il carrello">×</button></div><div class="cart-s">';
  }
  function bind() { box.querySelector('.cart-x').addEventListener('click', close); }

  function render() {
    var c = load();
    if (!c.length) {
      box.innerHTML = head('Il tuo carrello') + '<div class="cart-empty"><p>Il carrello è vuoto.</p><a class="btn r" href="' + SHOP + '#catalogo">Scopri i prodotti</a></div></div></div>';
      bind(); return;
    }
    var rows = c.map(function (i, k) {
      return '<li><a href="' + ROOT + esc(i.url) + '"><img src="' + ROOT + esc(i.img) + '" alt=""></a><div><b>' + esc(i.nome) + '</b><span>Taglia ' + esc(i.taglia) +
        '</span><div class="cq"><button type="button" data-k="' + k + '" data-d="-1" aria-label="Uno in meno">−</button><output>' + i.qta +
        '</output><button type="button" data-k="' + k + '" data-d="1" aria-label="Uno in più">+</button><button type="button" class="rm" data-rm="' + k + '">Rimuovi</button></div></div><strong>' +
        euro(i.prezzo * i.qta) + '</strong></li>';
    }).join('');
    var opts = CATS.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('');
    var d = saved();
    box.innerHTML = head('Il tuo carrello') + '<ul class="cart-l">' + rows + '</ul><p class="cart-tot"><span>Totale</span><b>' + euro(total(c)) + '</b></p>' +
      '<form class="cart-f" novalidate><h3>Prenota il materiale</h3>' +
      '<label>Nome e cognome<input name="nome" required autocomplete="name" value="' + esc(d.nome || '') + '"></label>' +
      '<label>Squadra / categoria<select name="categoria" required><option value="">Scegli…</option>' + opts + '</select></label>' +
      '<label>Cellulare<input name="cellulare" type="tel" required autocomplete="tel" inputmode="tel" placeholder="es. 333 1234567" value="' + esc(d.cellulare || '') + '"></label>' +
      '<p class="cart-pay"><b>Pagamento alla consegna</b>Ritiro al Lancers Field (Porto di Mezzo, Lastra a Signa). Ti contattiamo sul cellulare quando il materiale è pronto.</p>' +
      '<p class="cart-err" role="alert"></p><button class="btn r" type="submit">' + (WA ? 'Invia su WhatsApp' : 'Invia la prenotazione') + '</button></form></div></div>';
    if (d.categoria) box.querySelector('select').value = d.categoria;
    bind();
    box.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = load(), i = c[+b.getAttribute('data-k')];
        i.qta += +b.getAttribute('data-d');
        if (i.qta < 1) c.splice(+b.getAttribute('data-k'), 1); else i.qta = Math.min(20, i.qta);
        keep(); save(c);
      });
    });
    box.querySelectorAll('[data-rm]').forEach(function (b) {
      b.addEventListener('click', function () { var c = load(); c.splice(+b.getAttribute('data-rm'), 1); keep(); save(c); });
    });
    box.querySelector('.cart-f').addEventListener('submit', send);
  }

  /* i dati del modulo restano se si cambia una quantità */
  var draft = {};
  function keep() {
    var f = box.querySelector('.cart-f');
    if (f) draft = { nome: f.nome.value, categoria: f.categoria.value, cellulare: f.cellulare.value };
  }
  function saved() { return draft; }

  function code() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return 'LNC-' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  function send(ev) {
    ev.preventDefault();
    if (sending) return;
    var f = ev.target, err = f.querySelector('.cart-err');
    var nome = f.nome.value.trim(), cat = f.categoria.value, tel = f.cellulare.value.trim();
    f.querySelectorAll('.bad').forEach(function (x) { x.classList.remove('bad'); });
    var miss = [];
    if (nome.length < 3) { miss.push('nome e cognome'); f.nome.classList.add('bad'); }
    if (!cat) { miss.push('squadra o categoria'); f.categoria.classList.add('bad'); }
    if (tel.replace(/[^\d]/g, '').length < 8) { miss.push('un numero di cellulare valido'); f.cellulare.classList.add('bad'); }
    if (miss.length) { err.textContent = 'Manca: ' + miss.join(', ') + '.'; f.querySelector('.bad').focus(); return; }
    keep();
    var c = load(), id = code();
    var righe = c.map(function (i) { return i.qta + ' × ' + i.nome + ' (taglia ' + i.taglia + ') = ' + euro(i.prezzo * i.qta); }).join('\n');
    var testo = 'Prenotazione ' + id + '\n\nNome: ' + nome + '\nSquadra / categoria: ' + cat + '\nCellulare: ' + tel +
      '\n\n' + righe + '\n\nTotale da pagare al ritiro: ' + euro(total(c)) + '\nPagamento alla consegna, ritiro al Lancers Field.';
    var mailto = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Ordine Team Store ' + id + ' - ' + nome) + '&body=' + encodeURIComponent(testo);
    var btn = f.querySelector('button[type=submit]');
    if (WA) {
      /* ordine su WhatsApp: si apre la chat con la società e il messaggio già scritto */
      var wa = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(testo);
      window.open(wa, '_blank') || (location.href = wa);
      done(id, nome, c, false, mailto, wa);
      return;
    }
    sending = true; btn.disabled = true; btn.textContent = 'Invio in corso…'; err.textContent = '';
    fetch('https://formsubmit.co/ajax/' + EMAIL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        _subject: 'Ordine Team Store ' + id + ' - ' + nome, _template: 'box', _captcha: 'false',
        Ordine: id, Nome: nome, 'Squadra / categoria': cat, Cellulare: tel,
        Articoli: righe, Totale: euro(total(c)), Pagamento: 'Alla consegna, ritiro al Lancers Field'
      })
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || String(j.success) !== 'true') throw j; }); })
      .then(function () { done(id, nome, c, false, mailto); }, function () { done(id, nome, c, true, mailto); });
  }

  function done(id, nome, c, fail, mailto, wa) {
    sending = false;
    if (fail) {
      var f = box.querySelector('.cart-f'), btn = f.querySelector('button[type=submit]');
      btn.disabled = false; btn.textContent = 'Riprova';
      f.querySelector('.cart-err').innerHTML = 'Non siamo riusciti a inviare la prenotazione da qui. ' +
        '<a class="btn r" href="' + mailto + '">Inviala con la tua email</a>Si apre il programma di posta con l’ordine già scritto.';
      return;
    }
    save([]); draft = {}; view = 'ok';
    box.innerHTML = head('Prenotazione inviata') + '<div class="cart-done"><span class="ok-i" aria-hidden="true">✓</span><p>Grazie <b>' + esc(nome.split(' ')[0]) +
      (wa ? '</b>, invia il messaggio che si è aperto su WhatsApp per completare la prenotazione <b>' + id + '</b>. Se non si è aperto, <a href="' + wa + '" target="_blank" rel="noopener">aprilo qui</a>.</p>' : '</b>, abbiamo ricevuto la tua prenotazione <b>' + id + '</b>.</p>') + '<ul>' + c.map(function (i) { return '<li>' + i.qta + ' × ' + esc(i.nome) + ' · ' + esc(i.taglia) + '</li>'; }).join('') +
      '</ul><p class="cart-tot"><span>Da pagare al ritiro</span><b>' + euro(total(c)) + '</b></p><p>Ti scriviamo sul cellulare quando il materiale è pronto da ritirare al Lancers Field.</p>' +
      '<button type="button" class="btn r" data-close>Continua</button></div></div></div>';
    bind(); box.querySelector('[data-close]').addEventListener('click', close);
  }

  mem = load();
  refresh();
  window.addEventListener('storage', refresh);
})();
