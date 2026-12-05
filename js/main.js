/* Lancers Baseball Club – interazioni del sito (nessuna libreria esterna) */
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---- header: menu mobile, sottomenu, ombra allo scroll ---- */
  var head = $('.site-h'), nav = $('#nav'), burger = $('.burger'), toTop = $('.to-top');
  function setH() { document.documentElement.style.setProperty('--hh', head.offsetHeight + 'px'); }
  function closeNav() {
    nav.classList.remove('open'); document.body.classList.remove('nav-open');
    burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Apri il menu');
  }
  burger.addEventListener('click', function () {
    setH();
    var open = nav.classList.toggle('open');
    document.body.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
  });
  $$('.sub-t').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.parentNode, open = li.classList.toggle('open');
      b.setAttribute('aria-expanded', open);
    });
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 1180) closeNav(); setH(); });
  function onScroll() {
    var y = window.scrollY;
    head.classList.toggle('stuck', y > 40);
    toTop.classList.toggle('show', y > 700);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); setH();
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---- comparsa degli elementi allo scroll + contatori ---- */
  function count(el) {
    var end = +el.dataset.count, t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1200, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        var c = $('[data-count]', en.target); if (c) count(c);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else { $$('.reveal').forEach(function (el) { el.classList.add('in'); }); }

  /* ---- lightbox per foto e gallerie ---- */
  var lb = $('.lb'), lbImg = $('.lb img'), lbCap = $('.lb figcaption'), group = [], idx = 0;
  function show(i) {
    idx = (i + group.length) % group.length;
    lbImg.src = group[idx].href; lbCap.textContent = group[idx].dataset.lb || '';
    var many = group.length > 1; $('.lb-p').hidden = !many; $('.lb-n').hidden = !many;
  }
  function closeLb() { lb.hidden = true; lbImg.src = ''; document.body.style.overflow = ''; }
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[data-lb]');
    if (!a) return;
    ev.preventDefault();
    var box = a.closest('.gallery-x, .slider, .content') || document;
    group = $$('a[data-lb]', box);
    lb.hidden = false; document.body.style.overflow = 'hidden';
    show(group.indexOf(a));
  });
  $('.lb-x').addEventListener('click', closeLb);
  $('.lb-p').addEventListener('click', function () { show(idx - 1); });
  $('.lb-n').addEventListener('click', function () { show(idx + 1); });
  lb.addEventListener('click', function (ev) { if (ev.target === lb || ev.target.tagName === 'FIGURE') closeLb(); });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { if (!lb.hidden) closeLb(); else closeNav(); }
    if (lb.hidden) return;
    if (ev.key === 'ArrowLeft') show(idx - 1);
    if (ev.key === 'ArrowRight') show(idx + 1);
  });
  var tx = null;
  lb.addEventListener('touchstart', function (ev) { tx = ev.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (ev) {
    if (tx === null) return;
    var dx = ev.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  });

  /* ---- slider di foto ---- */
  $$('.slider').forEach(function (sl) {
    var track = $('.slides', sl), slides = $$('.slide', sl), dots = $('.dots', sl), cur = 0;
    if (slides.length < 2) return;
    function go(i) {
      cur = (i + slides.length) % slides.length;
      track.scrollTo({ left: track.clientWidth * cur, behavior: 'smooth' });
    }
    slides.forEach(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', 'Foto ' + (i + 1));
      b.addEventListener('click', function () { go(i); });
      dots.appendChild(b);
    });
    function mark() {
      cur = Math.round(track.scrollLeft / track.clientWidth);
      $$('button', dots).forEach(function (b, i) { b.classList.toggle('on', i === cur); });
    }
    track.addEventListener('scroll', mark, { passive: true }); mark();
    $('.prev', sl).addEventListener('click', function () { go(cur - 1); });
    $('.next', sl).addEventListener('click', function () { go(cur + 1); });
  });

  /* ---- notizie: filtro per categoria, ricerca, carica altre ---- */
  var news = $('#news');
  if (news) {
    var cards = $$('.post', news), q = $('#news-q'), more = $('#news-more'), empty = $('.empty'), cat = '', limit = 12;
    var m = /[?&]cat=([^&]+)/.exec(location.search);
    function apply() {
      var text = q.value.trim().toLowerCase(), shown = 0, total = 0;
      cards.forEach(function (c) {
        var ok = (!cat || (' ' + c.dataset.cat + ' ').indexOf(' ' + cat + ' ') > -1) && (!text || c.dataset.t.indexOf(text) > -1);
        if (ok) total++;
        var vis = ok && shown < limit;
        if (vis) { shown++; c.classList.add('in'); }
        c.hidden = !vis;
      });
      more.parentNode.hidden = shown >= total; empty.hidden = total > 0;
    }
    $$('.chip').forEach(function (b) {
      b.addEventListener('click', function () {
        cat = b.dataset.cat; limit = 12;
        $$('.chip').forEach(function (x) { x.classList.toggle('on', x === b); });
        apply();
      });
      if (m && b.dataset.cat === m[1]) { cat = m[1]; $$('.chip').forEach(function (x) { x.classList.toggle('on', x === b); }); }
    });
    q.addEventListener('input', function () { limit = 12; apply(); });
    more.addEventListener('click', function () { limit += 12; apply(); });
    apply();
  }

  /* ---- roster: ricerca nella tabella ---- */
  $$('[data-filter-table]').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var t = inp.value.trim().toLowerCase();
      $$('.content table.has-head tr').forEach(function (tr, i) {
        if (i) tr.hidden = t && tr.textContent.toLowerCase().indexOf(t) < 0;
      });
      $$('.player, .gp tbody tr').forEach(function (p) { p.hidden = t && p.textContent.toLowerCase().indexOf(t) < 0; });
    });
  });

  /* ---- modulo contatti: prepara l'email ---- */
  $$('form.contact').forEach(function (f) {
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var d = new FormData(f);
      var body = 'Nome: ' + d.get('nome') + '\nTelefono: ' + (d.get('telefono') || '-') + '\n\n' + d.get('messaggio');
      location.href = 'mailto:' + f.dataset.mailto + '?subject=' + encodeURIComponent('Richiesta dal sito Lancers – ' + d.get('nome')) + '&body=' + encodeURIComponent(body);
    });
  });

  /* ---- "Aggiungi al calendario": copia il link del feed ---- */
  $$('.addcal [data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var u = b.dataset.copy, sp = b.querySelector('span'), done = function () { sp.textContent = 'Link copiato! Incollalo in “Aggiungi calendario da URL”'; };
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(done, function () { window.prompt('Copia questo link:', u); });
      else window.prompt('Copia questo link:', u);
    });
  });

  /* ---- stagione: prossima partita, risultati, classifica, social (dati in data/stagione.js) ---- */
  var L = window.LANCERS;
  if (L) {
    var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
    var GIORNI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var nome = function (k) { return esc(L.squadre[k] || k); };
    var games = L.partite.map(function (g) {
      var o = Object.create(g), hm = /^\d\d:\d\d$/.test(g.ora) ? g.ora : '12:00';
      o.when = new Date(g.data + 'T' + hm + ':00');
      o.played = typeof g.puntiCasa === 'number';
      o.home = g.casa === 'LAN'; o.opp = o.home ? g.ospiti : g.casa;
      o.off = g.nota === 'rinviata' || g.nota === 'annullata';
      if (o.played) { o.us = o.home ? g.puntiCasa : g.puntiOspiti; o.them = o.home ? g.puntiOspiti : g.puntiCasa; o.win = o.us > o.them; }
      return o;
    });
    var played = games.filter(function (g) { return g.played; });
    var now = new Date();
    var next = games.filter(function (g) { return !g.played && !g.off && g.when.getTime() + 3 * 3600e3 > now.getTime(); })[0];
    var W = played.filter(function (g) { return g.win; }).length, Lo = played.length - W;
    var table = L.classifica.map(function (r) { var o = Object.create(r); o.pct = r.v + r.p ? r.v / (r.v + r.p) : 0; return o; })
      .sort(function (a, b) { return b.pct - a.pct || b.v - a.v; });
    var pos = table.map(function (r) { return r.squadra; }).indexOf('LAN') + 1;
    var dstr = function (d) { return GIORNI[d.getDay()] + ' ' + d.getDate() + ' ' + MESI[d.getMonth()].slice(0, 3); };
    function row(g) {
      var cls = g.played ? (g.win ? 'w' : 'l') : '', tag = g.boxscore ? 'a' : 'div';
      var href = g.boxscore ? ' href="' + L.stagione.boxscore + g.boxscore + '" target="_blank" rel="noopener" title="Apri il tabellino su FIBS"' : '';
      var score = g.played ? g.us + ' – ' + g.them + '<i>' + (g.win ? 'V' : 'S') + '</i>' : (g.off ? '<i>' + esc(g.nota) + '</i>' : esc(g.ora));
      var note = g.played && g.nota ? ' · ' + esc(g.nota) : '';
      return '<' + tag + ' class="g-row ' + cls + '"' + href + ' data-side="' + (g.home ? 'casa' : 'fuori') + '"><span class="d">' + dstr(g.when) + '<br>' + esc(g.ora) +
        '</span><span class="t">' + (g.home ? 'vs ' : '@ ') + nome(g.opp) + '<small>' + (g.home ? 'In casa' : 'In trasferta') + ' · ' + esc(g.campo) + note + '</small></span><span class="s">' + score + '</span></' + tag + '>';
    }
    $$('[data-next-game]').forEach(function (el) {
      if (next) {
        el.innerHTML = '<div class="next"><div class="kick">Prossima partita · ' + esc(L.stagione.nome) + '</div><h3>' + nome(next.casa) + ' <span class="vs">vs</span> ' + nome(next.ospiti) +
          '</h3><p>' + dstr(next.when) + ' ' + next.when.getFullYear() + ' · ore ' + esc(next.ora) + ' · ' + esc(next.campo) + '</p><div class="cd"><div><b data-cd="g">0</b><span>giorni</span></div><div><b data-cd="h">0</b><span>ore</span></div><div><b data-cd="m">0</b><span>minuti</span></div><div><b data-cd="s">0</b><span>secondi</span></div></div></div>';
        var tick = function () {
          var t = Math.max(0, next.when - new Date()) / 1000 | 0;
          var v = { g: t / 86400 | 0, h: (t % 86400) / 3600 | 0, m: (t % 3600) / 60 | 0, s: t % 60 };
          Object.keys(v).forEach(function (k) { $('[data-cd=' + k + ']', el).textContent = v[k]; });
        };
        tick(); setInterval(tick, 1000);
      } else {
        el.innerHTML = '<div class="next"><div class="kick">' + esc(L.stagione.nome) + ' · ' + esc(L.stagione.girone) + '</div><h3>Stagione conclusa</h3><p>I Lancers chiudono il campionato al ' + pos +
          '° posto. Il nuovo calendario comparirà qui appena la FIBS lo pubblica.</p><div class="rec"><div><b>' + W + '</b><span>vittorie</span></div><div><b>' + Lo + '</b><span>sconfitte</span></div><div><b>' + pos + '°</b><span>posto</span></div></div></div>';
      }
    });
    $$('[data-results]').forEach(function (el) { el.innerHTML = '<div class="res">' + played.slice(-6).reverse().map(row).join('') + '</div>'; });
    $$('[data-season-head]').forEach(function (el) {
      el.innerHTML = '<h2 class="has-text-align-center">' + esc(L.stagione.nome) + ' – ' + esc(L.stagione.girone) + '</h2><div class="season-h"><div><b>' + W + '</b><span>vittorie</span></div><div><b>' + Lo + '</b><span>sconfitte</span></div><div><b>' + pos + '°</b><span>in classifica</span></div></div>';
    });
    $$('[data-calendar]').forEach(function (el) {
      var h = '<div class="cal-f"><button class="chip on" data-side="">Tutte</button><button class="chip" data-side="casa">In casa</button><button class="chip" data-side="fuori">In trasferta</button></div><div class="cal">', m = -1;
      games.forEach(function (g) {
        if (g.when.getMonth() !== m) { m = g.when.getMonth(); h += '<h3 class="month">' + MESI[m] + '</h3>'; }
        h += row(g);
      });
      el.innerHTML = h + '</div>';
      $$('.cal-f .chip', el).forEach(function (b) {
        b.addEventListener('click', function () {
          $$('.cal-f .chip', el).forEach(function (x) { x.classList.toggle('on', x === b); });
          $$('.g-row', el).forEach(function (r) { r.hidden = b.dataset.side && r.dataset.side !== b.dataset.side; });
          $$('.month', el).forEach(function (mh) {
            var n = mh.nextElementSibling, any = false;
            while (n && !n.classList.contains('month')) { if (!n.hidden) any = true; n = n.nextElementSibling; }
            mh.hidden = !any;
          });
        });
      });
    });
    $$('[data-standings]').forEach(function (el) {
      var mini = el.dataset.standings === 'mini', top = table[0];
      var h = '<div class="stand"><div class="table-wrap"><table><thead><tr><th class="n">#</th><th>Squadra</th><th class="n">V</th><th class="n">P</th>' + (mini ? '' : '<th class="n">G</th>') + '<th class="n">%</th>' + (mini ? '' : '<th class="n">Dist.</th>') + '</tr></thead><tbody>';
      table.forEach(function (r, i) {
        var gb = ((top.v - r.v) + (r.p - top.p)) / 2;
        h += '<tr' + (r.squadra === 'LAN' ? ' class="me"' : '') + '><td class="n">' + (i + 1) + '</td><td>' + nome(r.squadra) + '</td><td class="n">' + r.v + '</td><td class="n">' + r.p + '</td>' + (mini ? '' : '<td class="n">' + (r.v + r.p) + '</td>') +
          '<td class="n">' + r.pct.toFixed(3).replace(/^0/, '') + '</td>' + (mini ? '' : '<td class="n">' + (gb ? String(gb).replace('.', ',') : '–') + '</td>') + '</tr>';
      });
      el.innerHTML = h + '</tbody></table></div></div>';
    });
    $$('[data-source]').forEach(function (el) {
      var d = L.stagione.aggiornato.split('-');
      el.innerHTML = 'Dati aggiornati al ' + (+d[2]) + ' ' + MESI[d[1] - 1] + ' ' + d[0] + '. Fonte: <a href="' + L.stagione.fonte + '" target="_blank" rel="noopener">FIBS</a> · <a href="' + L.stagione.calendarioFibs + '" target="_blank" rel="noopener">calendario ufficiale</a>';
    });
    $$('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-tab]').forEach(function (x) { x.classList.toggle('on', x === b); });
        $$('[data-tabp]').forEach(function (p) { p.hidden = p.dataset.tabp !== b.dataset.tab; });
      });
    });
    if (location.hash === '#classifica' && $('[data-tab=cls]')) $('[data-tab=cls]').click();
    var ICO = {
      facebook: '<svg viewBox="0 0 24 24"><path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1C16.500 4 15.500 4 14.400 4 12 4 10.300 5.500 10.300 8.200v2.400H7.500v3.200h2.800V22z"/></svg>',
      instagram: '<svg viewBox="0 0 24 24"><path d="M12 7.300A4.700 4.700 0 1 0 12 16.700 4.700 4.700 0 0 0 12 7.300zm0 7.700a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.900a1.100 1.100 0 1 1-2.200 0 1.100 1.100 0 0 1 2.200 0zM16.500 3h-9A4.500 4.500 0 0 0 3 7.500v9A4.500 4.500 0 0 0 7.500 21h9a4.500 4.500 0 0 0 4.500-4.500v-9A4.500 4.500 0 0 0 16.500 3zm2.800 13.500a2.800 2.800 0 0 1-2.800 2.800h-9a2.800 2.800 0 0 1-2.800-2.800v-9a2.800 2.800 0 0 1 2.800-2.800h9a2.800 2.800 0 0 1 2.800 2.800z"/></svg>',
      youtube: '<svg viewBox="0 0 24 24"><path d="M21.600 7.200a2.500 2.500 0 0 0-1.800-1.800C18.200 5 12 5 12 5s-6.200 0-7.800.4A2.500 2.500 0 0 0 2.400 7.200 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.800 2.500 2.500 0 0 0 1.800 1.800C5.800 19 12 19 12 19s6.200 0 7.800-.4a2.500 2.500 0 0 0 1.800-1.800A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.800zM10 15V9l5.200 3z"/></svg>'
    };
    var NOMI = { facebook: 'Facebook', instagram: 'Instagram', youtube: 'YouTube' };
    $$('[data-social]').forEach(function (el) {
      var lab = el.dataset.social === 'label';
      el.innerHTML = Object.keys(ICO).filter(function (k) { return L.social && L.social[k]; }).map(function (k) {
        return '<a href="' + esc(L.social[k]) + '" target="_blank" rel="noopener" aria-label="' + NOMI[k] + '">' + ICO[k] + (lab ? '<span>' + NOMI[k] + '</span>' : '') + '</a>';
      }).join('');
    });
  }
  /* ---- statistiche dei giocatori (dati in data/statistiche.js, presi dal sito FIBS) ---- */
  var ST = window.LANCERS_STATS;
  $$('[data-player-stats]').forEach(function (el) {
    var g = ST && ST.giocatori[el.dataset.playerStats];
    var TIPI = [['batting', 'Battuta'], ['pitching', 'Lancio'], ['fielding', 'Difesa']].filter(function (t) { return g && g[t[0]] && g[t[0]].length; });
    if (!TIPI.length) return;
    var e2 = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var d = (ST.aggiornato || '').split('-');
    var h = '<h2>Statistiche</h2><p class="pstats-sub">Tutte le stagioni registrate sul sito della FIBS, anno per anno.</p>';
    if (TIPI.length > 1) h += '<div class="tabs" role="tablist">' + TIPI.map(function (t, i) { return '<button class="chip' + (i ? '' : ' on') + '" data-st="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    TIPI.forEach(function (t, i) {
      var cols = ST.colonne[t[0]];
      h += '<div data-stp="' + t[0] + '"' + (i ? ' hidden' : '') + '>' + (TIPI.length > 1 ? '' : '<h3 class="pstats-one">' + t[1] + '</h3>') +
        '<div class="table-wrap"><table><thead><tr><th>Anno</th><th>Campionato</th><th>Squadra</th>' +
        cols.map(function (c) { return '<th class="n"><abbr title="' + e2(c[1]) + '">' + e2(c[0]) + '</abbr></th>'; }).join('') + '</tr></thead><tbody>';
      g[t[0]].forEach(function (r) {
        h += '<tr' + (r.tot ? ' class="tot"' : '') + '><td>' + e2(r.anno) + '</td><td>' + e2(r.camp) + '</td><td>' + e2(r.sq) + '</td>' +
          r.v.map(function (v, k) { return '<td class="n">' + e2(cols[k][0] === 'WHIP' && typeof v === 'number' ? v.toFixed(2) : v) + '</td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table></div><p class="pstats-leg">' + cols.map(function (c) { return '<b>' + e2(c[0]) + '</b> ' + e2(c[1]); }).join(' · ') + '</p></div>';
    });
    h += '<p class="psrc">' + (d.length === 3 ? 'Dati aggiornati al ' + (+d[2]) + '/' + (+d[1]) + '/' + d[0] + '. ' : '') + 'Fonte: <a href="' + e2(g.fibs) + '" target="_blank" rel="noopener">scheda FIBS del giocatore</a></p>';
    el.innerHTML = h;
    $$('[data-st]', el).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-st]', el).forEach(function (x) { x.classList.toggle('on', x === b); });
        $$('[data-stp]', el).forEach(function (x) { x.hidden = x.dataset.stp !== b.dataset.st; });
      });
    });
  });
  /* ---- linea del tempo (pagina Il Club): la riga rossa si riempie scorrendo ---- */
  $$('[data-timeline]').forEach(function (tl) {
    var bar = $('.tl-line i', tl), tick = false;
    function lay() {
      /* su schermi larghi ogni scheda sale accanto alla precedente, senza sovrapporsi a quella sopra dello stesso lato */
      var it = $$('.tl-item', tl), wide = window.innerWidth > 820, side = [0, 0], prevTop = 0, flow = 0;
      it.forEach(function (x) { x.style.marginTop = ''; });
      tl.style.paddingBottom = '';
      if (wide) {
        it.forEach(function (x, i) {
          var t = i ? Math.max(prevTop + 110, side[i % 2]) : 0;
          if (i) x.style.marginTop = (t - flow) + 'px';
          prevTop = t; flow = t + x.offsetHeight; side[i % 2] = flow;
        });
        tl.style.paddingBottom = (30 + Math.max(0, Math.max(side[0], side[1]) - flow)) + 'px';
      }
      upd();
    }
    function upd() {
      tick = false;
      var r = tl.getBoundingClientRect(), mid = window.innerHeight * 0.6;
      var f = Math.max(0, Math.min(1, (mid - r.top) / r.height));
      bar.style.height = (f * 100) + '%';
      $$('.tl-item', tl).forEach(function (it) { it.classList.toggle('past', it.getBoundingClientRect().top + 30 < mid); });
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    window.addEventListener('resize', lay);
    window.addEventListener('load', lay);
    $$('img', tl).forEach(function (im) { im.addEventListener('load', lay); });
    lay();
  });

  /* Regole a capitoli con quiz */
  $$('[data-steps]').forEach(function (box) {
    var steps = $$('.step', box), nav = $$('.st-nav button', box), bar = box.querySelector('.st-prog span'),
      end = box.querySelector('.st-end'), cur = 0, voti = {};
    box.classList.add('js');
    function show(i, scroll) {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach(function (s, k) { s.hidden = k !== cur; });
      nav.forEach(function (b, k) { b.classList.toggle('on', k === cur); b.classList.toggle('done', !!voti[k] && voti[k].fatte === voti[k].tot); });
      end.hidden = true;
      bar.style.width = ((cur + 1) / steps.length * 100) + '%';
      if (scroll) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    steps.forEach(function (s, k) {
      var qs = $$('.q', s), res = s.querySelector('.quiz-res');
      voti[k] = { tot: qs.length, fatte: 0, giuste: 0 };
      qs.forEach(function (q) {
        var ok = +q.getAttribute('data-ok');
        $$('.q-a', q).forEach(function (b) {
          b.addEventListener('click', function () {
            if (q.classList.contains('answered')) return;
            q.classList.add('answered');
            var i = +b.getAttribute('data-i');
            $$('.q-a', q).forEach(function (x) { x.disabled = true; if (+x.getAttribute('data-i') === ok) x.classList.add('right'); });
            if (i !== ok) b.classList.add('wrong'); else voti[k].giuste++;
            q.classList.add(i === ok ? 'is-ok' : 'is-ko');
            q.querySelector('.q-why').hidden = false;
            voti[k].fatte++;
            if (voti[k].fatte === voti[k].tot) {
              var g = voti[k].giuste, t = voti[k].tot;
              res.textContent = (g === t ? 'Perfetto! ' : g ? 'Bene! ' : 'Riprova a rileggere il capitolo. ') + g + ' risposte giuste su ' + t + '.';
              res.className = 'quiz-res show' + (g === t ? ' full' : '');
              nav[k].classList.add('done');
            }
          });
        });
      });
      var p = s.querySelector('[data-prev]'), n = s.querySelector('[data-next]'), f = s.querySelector('[data-finish]');
      if (p) p.addEventListener('click', function () { show(k - 1, true); });
      if (n) n.addEventListener('click', function () { show(k + 1, true); });
      if (f) f.addEventListener('click', function () {
        var g = 0, t = 0;
        Object.keys(voti).forEach(function (x) { g += voti[x].giuste; t += voti[x].tot; });
        steps.forEach(function (st) { st.hidden = true; });
        end.hidden = false;
        end.querySelector('.st-score').innerHTML = '<b>' + g + '</b> su ' + t + ' risposte giuste' +
          (g === t ? ': sei pronto per scendere in campo!' : g >= t * 0.6 ? ': ottimo lavoro!' : ': rileggi qualche capitolo e riprova.');
        bar.style.width = '100%';
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    nav.forEach(function (b, k) { b.addEventListener('click', function () { show(k, false); }); });
    end.querySelector('[data-restart]').addEventListener('click', function () {
      steps.forEach(function (s, k) {
        voti[k].fatte = voti[k].giuste = 0;
        $$('.q', s).forEach(function (q) { q.className = 'q'; q.querySelector('.q-why').hidden = true; $$('.q-a', q).forEach(function (x) { x.disabled = false; x.className = 'q-a'; }); });
        var r = s.querySelector('.quiz-res'); r.textContent = ''; r.className = 'quiz-res';
      });
      show(0, true);
    });
    var h = location.hash.match(/^#capitolo-(\d+)$/);
    show(h ? +h[1] - 1 : 0, false);
  });


  // tabelle statistiche ordinabili (clic sull'intestazione)
  $$('table[data-sort]').forEach(function (t) {
    var ths = $$('thead th', t), body = t.tBodies[0];
    var basso = t.closest('[data-tabp=pitching]') ? /^(ERA|WHIP|P|H|R|ER|BB)$/ : /^E$/;
    var val = function (td) {
      var x = td.textContent.trim().replace(',', '.');
      var n = parseFloat(x.charAt(0) === '.' ? '0' + x : x);
      return isNaN(n) ? null : n;
    };
    ths.forEach(function (th, i) {
      th.setAttribute('tabindex', '0');
      var go = function () {
        var cur = th.getAttribute('aria-sort');
        var asc = cur ? cur === 'descending' : (i === 0 || basso.test(th.textContent.trim()));
        ths.forEach(function (x) { x.removeAttribute('aria-sort'); });
        th.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
        var rows = Array.prototype.slice.call(body.rows);
        rows.sort(function (a, b) {
          if (i === 0) return a.cells[0].textContent.localeCompare(b.cells[0].textContent, 'it') * (asc ? 1 : -1);
          var x = val(a.cells[i]), y = val(b.cells[i]);
          if (x === null) return 1;
          if (y === null) return -1;
          return asc ? x - y : y - x;
        });
        rows.forEach(function (r) { body.appendChild(r); });
      };
      th.addEventListener('click', go);
      th.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
    });
  });

  /* ---- homepage: ultimi post Instagram (dati in data/instagram.js, aggiornati da tools/aggiorna_instagram.py) ---- */
  var IG = window.LANCERS_IG, igBox = $('[data-ig]');
  if (igBox && IG) {
    var e3 = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var igSrc = $('script[src*="data/instagram.js"]');
    var igRoot = igSrc ? igSrc.src.replace(/data\/instagram\.js.*$/, '') : '';
    var MES = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
    var igIco = '<svg viewBox="0 0 24 24"><path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM16.5 3h-9A4.5 4.5 0 0 0 3 7.5v9A4.5 4.5 0 0 0 7.5 21h9a4.5 4.5 0 0 0 4.5-4.5v-9A4.5 4.5 0 0 0 16.5 3zm2.8 13.5a2.8 2.8 0 0 1-2.8 2.8h-9a2.8 2.8 0 0 1-2.8-2.8v-9a2.8 2.8 0 0 1 2.8-2.8h9a2.8 2.8 0 0 1 2.8 2.8z"/></svg>';
    var TIPO = { VIDEO: '<i class="ig-t" title="Video"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></i>',
      CAROUSEL_ALBUM: '<i class="ig-t" title="Più foto"><svg viewBox="0 0 24 24"><path d="M7 3h12a2 2 0 0 1 2 2v12h-2V5H7zM3 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/></svg></i>' };
    var posts = (IG.post || []).slice(0, 8);
    var follow = '<a class="ig-follow" href="' + e3(IG.profilo) + '" target="_blank" rel="noopener">' + igIco + '<span><b>Seguici su Instagram</b>@' + e3(IG.account) + '</span><em>Segui →</em></a>';
    if (!posts.length) { igBox.innerHTML = follow; igBox.classList.add('ig-empty'); }
    else {
      igBox.innerHTML = '<div class="ig-grid">' + posts.map(function (p) {
        var d = (p.data || '').slice(0, 10).split('-');
        var quando = d.length === 3 ? (+d[2]) + ' ' + MES[+d[1] - 1] + ' ' + d[0] : '';
        var testo = (p.testo || '').replace(/\s+/g, ' ').trim();
        return '<a class="ig-p" href="' + e3(p.link) + '" target="_blank" rel="noopener">' +
          '<img src="' + e3(igRoot + p.img) + '" alt="' + e3(testo.slice(0, 120) || 'Post Instagram dei Lancers') + '" loading="lazy">' + (TIPO[p.tipo] || '') + (quando ? '<time class="ig-d">' + quando + '</time>' : '') +
          '<span class="ig-c">' + (testo ? '<span>' + e3(testo.length > 140 ? testo.slice(0, 137) + '…' : testo) + '</span>' : '') + '</span></a>';
      }).join('') + '</div>' + follow;
    }
  }

})();
