/* v10 (12/12/2026): igual a v06 + lâminas embed com "tudo": mostram o estado final de uma vez.
   v06: coluna fixa estreita (165 px), número em destaque, descritivo em POP-UP ao passar o mouse.
   Tecla I (ou botão) esconde e mostra a coluna. Botões Copiar e contador da v03. Não altera o _motor. */
(function () {
  var S = window.DECK.slides, SW = 165;
  var palco = document.getElementById('palco');
  function limpa(t) { return String(t || '').replace(/\|/g, ' ').replace(/\*\*|==/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
  function corta(c, n) { return c.length > n ? c.slice(0, n - 2).replace(/\s+\S*$/, '') + '…' : c; }
  function nome(s) { return limpa(s.titulo) || corta(limpa(s.citacao), 70) || limpa(s.kicker) || s.tipo; }
  function desc(s) {
    var t = limpa(s.texto) || (s.itens && s.itens.length ? s.itens.slice(0, 2).map(limpa).join(' · ') : '') ||
      (s.etapas ? s.etapas.map(function (e) { return limpa(e.titulo); }).join(' → ') : '') || limpa(s.legenda) || limpa(s.notas) || limpa(s.citacao);
    return corta(t, 260);
  }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function ir(n) {
    String(n).split('').forEach(function (d) { dispatchEvent(new KeyboardEvent('keydown', { key: d })); });
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  }
  /* coluna */
  var grupos = [];
  S.forEach(function (s, i) {
    var g = s.secao || (grupos.length ? grupos[grupos.length - 1].nome : 'Abertura');
    if (!grupos.length || grupos[grupos.length - 1].nome !== g) grupos.push({ nome: g, itens: [] });
    grupos[grupos.length - 1].itens.push(i);
  });
  var col = document.createElement('nav'); col.id = 'coluna';
  var h = '<div class="cl-top"><b>Índice</b><span title="esconder o índice (tecla I)">✕ I</span></div><div class="cl-lista">';
  grupos.forEach(function (g) {
    h += '<a class="cl-sec" data-n="' + (g.itens[0] + 1) + '"><em>' + (g.itens[0] + 1) + '</em><span>' + esc(limpa(g.nome)) + '</span></a>';
    g.itens.forEach(function (i) {
      var s = S[i], forte = s.tipo === 'secao' || s.tipo === 'capa';
      h += '<a class="cl-it' + (forte ? ' f' : '') + '" data-n="' + (i + 1) + '" data-d="' + esc(desc(s)) + '" data-t="' + esc(nome(s)) + '"><em>' + (i + 1) + '</em><span>' + esc(nome(s)) +
        '</span></a>';
    });
  });
  col.innerHTML = h + '</div>';
  document.body.appendChild(col);
  var lista = col.querySelector('.cl-lista');
  var pop = document.createElement('div'); pop.id = 'cl-pop'; pop.hidden = true; document.body.appendChild(pop);
  col.addEventListener('mouseover', function (e) {
    var a = e.target.closest('a.cl-it'); if (!a) return;
    pop.innerHTML = '<b><em>' + a.dataset.n + '</em> ' + esc(a.dataset.t) + '</b>' + (a.dataset.d ? '<p>' + esc(a.dataset.d) + '</p>' : '');
    var r = a.getBoundingClientRect(); pop.hidden = false;
    var top = Math.max(8, Math.min(r.top - 6, innerHeight - pop.offsetHeight - 8));
    pop.style.left = (r.right + 10) + 'px'; pop.style.top = top + 'px';
  });
  col.addEventListener('mouseleave', function () { pop.hidden = true; });
  lista.addEventListener('scroll', function () { pop.hidden = true; });
  col.addEventListener('click', function (e) { var a = e.target.closest('a[data-n]'); e.stopPropagation(); if (a) ir(a.dataset.n); });
  var bt = document.createElement('button'); bt.id = 'ix-bt'; bt.title = 'Mostrar ou esconder o índice (tecla I)'; bt.textContent = '☰ Índice';
  document.body.appendChild(bt);
  /* palco encolhe ao lado da coluna */
  function aberta() { return !document.body.classList.contains('sem-coluna'); }
  function encaixa() {
    var w = aberta() ? SW : 0, k = Math.min((innerWidth - w) / 1920, innerHeight / 1080);
    palco.style.left = (w + (innerWidth - w) / 2) + 'px';
    palco.style.transform = 'translate(-50%, -50%) scale(' + k + ')';
  }
  addEventListener('resize', encaixa);
  function alterna() { document.body.classList.toggle('sem-coluna'); encaixa(); marca(); }
  bt.addEventListener('click', function (e) { e.stopPropagation(); alterna(); });
  col.querySelector('.cl-top span').addEventListener('click', function (e) { e.stopPropagation(); alterna(); });
  /* lâmina atual: destaca, mostra o descritivo e rola até ela */
  var ult = -1;
  function marca() {
    var n = parseInt((location.hash || '#1').slice(1), 10) || 1;
    if (n === ult) return; ult = n;
    var sl = S[n - 1], el = document.querySelectorAll('#slides > *')[n - 1];
    if (sl && sl.tudo && el) {
      var fr = el.querySelector('iframe');
      var fim = function () { try { fr.contentWindow.postMessage({ piramide: 'passo', passo: 3, modo: 'final' }, '*'); } catch (x) {} };
      if (fr) { [150, 600, 1400, 2600].forEach(function (ms) { setTimeout(function () { if (ult === n) fim(); }, ms); }); fr.addEventListener('load', fim); }
    }
    var at = null;
    col.querySelectorAll('a.cl-it').forEach(function (a) { var on = +a.dataset.n === n; a.classList.toggle('at', on); if (on) at = a; });
    if (at && aberta()) {
      var r = at.getBoundingClientRect(), L = lista.getBoundingClientRect();
      if (r.top < L.top + 40 || r.bottom > L.bottom - 40) lista.scrollTop += (r.top - L.top) - L.height / 3;
    }
  }
  new MutationObserver(function () { marca(); }).observe(document.getElementById('contador'), { childList: true, characterData: true, subtree: true });
  addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !e.isTrusted) return;
    if (e.key === 'i' || e.key === 'I') { e.stopImmediatePropagation(); alterna(); }
  }, true);
  /* botões Copiar: lâminas com o campo "copiar" */
  var lam = document.querySelectorAll('#slides > *');
  function velho(t) { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (x) {} a.parentNode.removeChild(a); }
  S.forEach(function (s, i) {
    if (!s.copiar || !lam[i]) return;
    var bar = document.createElement('div'); bar.className = 'cp-bar';
    s.copiar.forEach(function (c) {
      var b = document.createElement('button'); b.textContent = 'Copiar: ' + c.rotulo;
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var fim = function () { b.classList.add('ok'); b.textContent = 'Copiado!'; setTimeout(function () { b.classList.remove('ok'); b.textContent = 'Copiar: ' + c.rotulo; }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.texto).then(fim, function () { velho(c.texto); fim(); });
        else { velho(c.texto); fim(); }
      });
      bar.appendChild(b);
    });
    lam[i].appendChild(bar); lam[i].classList.add('com-copiar');
  });
  S.forEach(function (s, i) { if (s.compacta && lam[i]) lam[i].classList.add('compacta'); });
  encaixa(); setTimeout(function () { encaixa(); marca(); }, 50);
})();
