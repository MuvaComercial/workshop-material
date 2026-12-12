/* Motor de apresentação MUVA, offline (abre por file://, sem servidor e sem internet).
   Lê window.DECK de conteudo.js e monta as lâminas. Não editar por deck. */
(function () {
  'use strict';
  var W = 1920, H = 1080;
  var D = window.DECK;
  var palco = document.getElementById('palco');
  var caixa = document.getElementById('slides');
  var els = [], atual = -1, buffer = '', bufT = null, janelaP = null, somLigado = false;
  var t0 = null, tPausa = 0, tRodando = false;

  function erro(msg) {
    var e = document.createElement('div'); e.id = 'erro';
    e.innerHTML = '<b>Erro no conteudo.js</b>\n\n' + esc(String(msg)) + '\n\nConfira vírgulas, aspas e colchetes perto do ponto indicado.';
    document.body.appendChild(e);
  }
  window.addEventListener('error', function (ev) { if (!els.length) erro(ev.message + (ev.lineno ? '  (linha ' + ev.lineno + ')' : '')); });
  if (!D || !D.slides || !D.slides.length) { erro('window.DECK não encontrado ou sem lâminas (slides: [...]).'); return; }

  /* ---------- texto ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // marcação simples: **negrito**  ==vermelho==  quebra de linha com \n
  function tx(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/\n/g, '<br>');
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var rvN = 0;
  function rv(e) { rvN++; e.classList.add('rv', 'd' + Math.min(rvN, 8)); return e; }
  function linhas(t) { return Array.isArray(t) ? t : String(t || '').split('|'); }

  /* ---------- mídia ---------- */
  var VID = /\.(mp4|webm|mov|m4v|ogv)$/i;
  function midia(src, o) {
    o = o || {};
    var f = el('figure', 'mid' + (o.ajuste === 'conter' ? ' conter' : ''));
    f.style.margin = '0';
    if (!src) {
      f.appendChild(el('div', 'vazio', 'mídia a definir' + (o.legenda ? '<br>' + esc(o.legenda) : '')));
      return f;
    }
    if (VID.test(src)) {
      var v = document.createElement('video');
      v.setAttribute('playsinline', ''); v.muted = true; v.loop = o.loop !== false; v.preload = 'metadata';
      v.src = src; if (o.poster) v.poster = o.poster;
      v.dataset.som = o.som ? '1' : '';
      v.addEventListener('error', function () { f.appendChild(el('div', 'vazio', 'não abriu: ' + esc(src) + '<br>converta para MP4 H.264')); });
      f.appendChild(v);
      if (o.som) f.appendChild(el('div', 'som', 'M = SOM'));
    } else {
      var i = document.createElement('img'); i.src = src; i.alt = o.legenda || ''; i.decoding = 'async';
      i.addEventListener('error', function () { f.appendChild(el('div', 'vazio', 'arquivo não encontrado<br>' + esc(src))); });
      f.appendChild(i);
    }
    if (o.legenda) f.appendChild(el('figcaption', '', tx(o.legenda)));
    return f;
  }
  function m(x) { return typeof x === 'string' ? { src: x } : (x || {}); }

  /* ---------- topo ---------- */
  function topo(s) {
    var t = el('div', 'topo');
    t.innerHTML = '<img class="br" src="assets/brand/muva_logo_full_white.svg" alt=""><img class="pr" src="assets/brand/muva_symbol_red.svg" alt="">' +
      '<span>' + esc(s.secao || '') + '</span><span class="ev">' + esc(D.evento || '') + '</span>';
    return t;
  }

  /* ---------- tipos de lâmina ---------- */
  var T = {};
  T.capa = function (s, e) {
    if (s.midia) { var fu = el('div', 'fundo'); fu.appendChild(midia(s.midia, { som: false })); e.appendChild(fu); }
    e.appendChild(el('div', 'diag'));
    if (s.selos) { var sl = el('div', 'selos'); s.selos.forEach(function (x) { var i = el('img'); i.src = x.src; i.alt = x.alt || ''; sl.appendChild(i); }); e.appendChild(sl); }
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    var h = el('h1');
    linhas(s.titulo).forEach(function (l) { h.appendChild(el('span', 'ln', '<span>' + tx(l) + '</span>')); });
    e.appendChild(h);
    if (s.subtitulo) e.appendChild(rv(el('p', 'lead', tx(s.subtitulo))));
    if (s.chips) { var c = rv(el('div', 'chips')); s.chips.forEach(function (x, i) { c.appendChild(el('span', 'chip' + (i === 0 ? ' r' : ''), esc(x))); }); e.appendChild(c); }
  };
  T.secao = function (s, e) {
    if (s.midia) { e.classList.add('com-fundo'); var fu = el('div', 'fundo'); fu.appendChild(midia(s.midia, { som: false })); e.appendChild(fu); }
    e.appendChild(rv(el('div', 'num', esc(s.numero || ''))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.texto) e.appendChild(rv(el('p', 'lead', tx(s.texto))));
    if (s.itens) e.appendChild(lista(s.itens));
    if (s.links) { var lk = rv(el('div', 'links fimlinks')); s.links.forEach(function (l) { var x = el('a', 'lk', icone(l.icone || 'entrega') + '<span>' + tx(l.rotulo) + '</span>'); x.href = l.href; x.target = '_blank'; x.rel = 'noopener'; lk.appendChild(x); }); e.appendChild(lk); }
  };
  function lista(it) { var u = el('ul', 'itens'); (it || []).forEach(function (x) { u.appendChild(rv(el('li', '', tx(x)))); }); return u; }
  function iconeAuto(t, i) {
    var x = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var R = [[/custo|us\$|gasto|preco|credito|dolar|r\$|token|orcamento/, 'moeda'], [/pasta|arquivo|disco|storage/, 'pasta'], [/regra|nunca|trava|seguranca|senha|login|acesso|chave/, 'regra'],
      [/imagem|keyframe|foto|concept|board|estilo/, 'imagem'], [/memoria|aprend|correc|corrig|ajust/, 'corrige'], [/prompt|pedido|chat|mensagem|whats|e-mail|email|fala|pergunta/, 'chat'],
      [/maquina|aws|gpu|nuvem|servidor|h100|l40s/, 'divide'], [/entrega|envia|export|final|saida/, 'entrega'], [/confer|aprova|revis|valid|check|qualidade/, 'check'],
      [/erro|alerta|atencao|risco|perigo|falha/, 'alerta'], [/manual|doc|roteiro|texto|guia|descri/, 'manual'], [/fila|lista|organiz|gestao|tarefa|dono/, 'lista'],
      [/escala|volume|lote|camada|versao|versoes/, 'camadas'], [/agente|pessoa|diretor|turma|time|equipe|artista|cliente|voce/, 'pessoa'],
      [/tempo|rapido|dia|hora|semana|minuto|ciclo|repet/, 'repete'], [/ver |olha|assist|tela|janela|navegador|browser/, 'olho'], [/video|anima|render|shot|cena|clipe/, 'camadas'], [/troca|muda|substitu/, 'troca']];
    for (var k = 0; k < R.length; k++) if (R[k][0].test(x)) return R[k][1];
    return ['alvo', 'estrela', 'check', 'lista', 'camadas'][i % 5];
  }
  function cardsDe(itens) {
    return (itens || []).map(function (it, i) {
      var m = String(it).match(/^\*\*(.+?)\*\*\s*:?\s*(.*)$/), ti, te;
      if (m) { ti = m[1].replace(/:$/, ''); te = m[2]; }
      else { var p = String(it).split(/:\s+/); if (p.length > 1 && p[0].length < 34) { ti = p[0]; te = p.slice(1).join(': '); } else { ti = ''; te = it; } }
      return { icone: iconeAuto(it, i), titulo: ti, texto: te };
    });
  }
  T.texto = function (s, e) {
    if (s.itens && !s.lista) {
      var cs = cardsDe(s.itens), n = cs.length;
      e.classList.add('s-cards', 'auto');
      T.cards({ kicker: s.kicker, titulo: s.titulo, texto: s.texto, cards: cs, links: s.links, colunas: s.colunas || (n <= 4 ? n : (n === 5 ? 5 : 3)) }, e);
      return;
    }
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.texto && s.itens) {
      var c = el('div', 'cols'); c.style.marginTop = '50px';
      c.appendChild(rv(el('p', 'lead', tx(s.texto)))); c.appendChild(lista(s.itens)); e.appendChild(c);
    } else {
      if (s.texto) e.appendChild(rv(el('p', 'lead', tx(s.texto))));
      if (s.itens) e.appendChild(lista(s.itens));
    }
  };
  T.midia = function (s, e) {
    e.appendChild(midia(s.midia, { ajuste: s.ajuste, som: s.som, poster: s.poster, legenda: null }));
    if (s.titulo || s.legenda) {
      e.classList.add('comrotulo');
      var r = el('div', 'rotulo');
      if (s.titulo) r.appendChild(rv(el('h3', '', tx(s.titulo))));
      if (s.legenda) r.appendChild(rv(el('div', 'leg', tx(s.legenda))));
      e.appendChild(r);
    }
  };
  T.midia_texto = function (s, e) {
    if (s.lado === 'dir') e.classList.add('dir');
    if (s.midias && s.midias.length) {
      var du = el('div', 'duo');
      s.midias.slice(0, 2).forEach(function (x) { x = m(x); du.appendChild(midia(x.src, { ajuste: x.ajuste || s.ajuste, som: x.som, legenda: x.legenda })); });
      e.appendChild(rv(du));
    } else e.appendChild(rv(midia(s.midia, { ajuste: s.ajuste, som: s.som, poster: s.poster, legenda: s.legenda })));
    var t = el('div', 'tx');
    if (s.kicker) t.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    t.appendChild(rv(el('h3', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.texto) t.appendChild(rv(el('p', 'lead', tx(s.texto))));
    function botoes(alvo) { if (!s.links) return; var lk = rv(el('div', 'links')); s.links.forEach(function (l) { var a = el('a', 'lk', icone(l.icone || 'entrega') + '<span>' + tx(l.rotulo) + '</span>'); a.href = l.href; a.target = '_blank'; a.rel = 'noopener'; lk.appendChild(a); }); alvo.appendChild(lk); }
    if (s.itens) { var u = el('ul', 'itens ic'); s.itens.forEach(function (x, i) { var li = rv(el('li', '', icone(iconeAuto(x, i)) + '<span>' + tx(x) + '</span>')); u.appendChild(li); }); t.appendChild(u); }
    botoes(t);
    e.appendChild(t);
  };
  T.galeria = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h3', '', tx(s.titulo))));
    var ms = (s.midias || []).slice(0, 12), g = el('div', 'gal n' + Math.max(ms.length, 1));
    ms.forEach(function (x) { x = m(x); g.appendChild(rv(midia(x.src, { ajuste: x.ajuste || s.ajuste, legenda: x.legenda }))); });
    e.appendChild(g);
  };
  T.comparar = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h3', '', tx(s.titulo))));
    var a = m(s.antes), b = m(s.depois);
    function com(x, rot, cls) { var f = midia(x.src, { ajuste: x.ajuste || s.ajuste }); if (cls) f.classList.add(cls); f.appendChild(el('div', 'tag', esc(rot))); return f; }
    if (s.modo === 'cortina') {
      var c = rv(el('div', 'cortina'));
      c.appendChild(com(a, a.rotulo || 'antes', 'a')); c.appendChild(com(b, b.rotulo || 'depois', 'b')); c.appendChild(el('div', 'linha'));
      function mov(ev) { var r = c.getBoundingClientRect(); var x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); c.style.setProperty('--x', (x * 100).toFixed(2) + '%'); }
      c.addEventListener('pointermove', mov); c.addEventListener('click', function (ev) { ev.stopPropagation(); });
      e.appendChild(c);
    } else {
      var p = el('div', 'par'); p.appendChild(rv(com(a, a.rotulo || 'antes'))); p.appendChild(rv(com(b, b.rotulo || 'depois'))); e.appendChild(p);
    }
  };
  T.numeros = function (s, e) {
    e.classList.add('s-cards', 'nums2');
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    var ns = s.numeros || [], g = el('div', 'cgrid c' + ns.length); g.style.gridTemplateColumns = 'repeat(' + Math.max(ns.length, 1) + ', 1fr)';
    var maxc = Math.max.apply(null, ns.map(function (n) { return String(n.v).length; }).concat([1]));
    var fs = Math.min(110, Math.floor((1480 / Math.max(ns.length, 1) - 70) / (maxc * 0.62)));
    ns.forEach(function (n, i) {
      var d = el('div', 'card'); d.style.setProperty('--i', i);
      d.innerHTML = '<div class="ci">' + icone(iconeAuto(n.l + ' ' + n.v, i)) + '</div><div class="v" style="font-size:' + fs + 'px">' + esc(n.v).replace(/([%x+×≈]|US\$|R\$)/g, '<i>$1</i>') + '</div><p>' + tx(n.l) + '</p>';
      g.appendChild(d);
    });
    e.appendChild(g);
    if (s.fonte) e.appendChild(rv(el('div', 'fonte', tx(String(s.fonte).replace(/^fonte:\s*/i, '')))));
  };
  T.citacao = function (s, e) {
    var q = rv(el('blockquote', /\|/.test(s.citacao || s.texto || '') ? 'quebra' : '', '“' + linhas(s.citacao || s.texto).map(tx).join('<br>') + '”'));
    if (q.className.indexOf('quebra') >= 0) { var mx = Math.max.apply(null, linhas(s.citacao || s.texto).map(function (l) { return String(l).replace(/==|\*\*/g, '').length; })); q.style.fontSize = Math.min(68, Math.floor(1500 / (mx * 0.5))) + 'px'; }
    if (s.autor) q.appendChild(el('cite', '', esc(s.autor)));
    e.appendChild(q);
  };
  var ICO = {
    imagem: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
    nao: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    pasta: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    salvar: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
    regra: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    entrega: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    manual: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
    corrige: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    olho: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    estrela: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    repete: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
    alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v5"/><path d="M12 18h.01"/>',
    pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    divide: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    moeda: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5"/><path d="M12 6v2M12 16v2"/>',
    troca: '<path d="M7 7h13l-3-3"/><path d="M17 17H4l3 3"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    local: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    camadas: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>'
  };
  function icone(n) { return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (ICO[n] || ICO.check) + '</svg>'; }
  T.cards = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.texto) e.appendChild(rv(el('p', 'lead', tx(s.texto))));
    var cs = s.cards || [], nc = s.colunas || Math.min(cs.length, 3), g = el('div', 'cgrid c' + nc + (s.fluxo ? ' fluxo' : '') + (cs.length > nc ? ' duas' : ''));
    g.style.gridTemplateColumns = 'repeat(' + nc + ', minmax(0, 1fr))';
    cs.forEach(function (c, i) {
      var d = el('div', 'card' + (c.destaque ? ' r' : ''));
      d.style.setProperty('--i', i);
      d.innerHTML = '<div class="ci">' + icone(c.icone) + (c.etapa ? '<span class="et">' + esc(c.etapa) + '</span>' : '') + '</div>' + (c.titulo ? '<h3>' + tx(c.titulo) + '</h3>' : '') + (c.texto ? '<p>' + tx(c.texto) + '</p>' : '');
      g.appendChild(d);
    });
    e.appendChild(g);
    if (s.comando) { var cmd = rv(el('div', 'caminho cmd')); cmd.innerHTML = '<span class="lb">comando usado</span><code>' + esc(s.comando) + '</code>'; e.appendChild(cmd); }
    if (s.caminho) { var cm = rv(el('div', 'caminho')); cm.innerHTML = '<span class="lb">pasta no Windows</span><code>' + esc(s.caminho) + '</code><button>copiar</button>'; cm.querySelector('button').onclick = function (ev) { ev.stopPropagation(); var bt = this, fim = function () { bt.textContent = 'copiado'; setTimeout(function () { bt.textContent = 'copiar'; }, 1500); }; if (navigator.clipboard) navigator.clipboard.writeText(s.caminho).then(fim, fim); else fim(); }; e.appendChild(cm); }
    if (s.links) { var lk = rv(el('div', 'links')); s.links.forEach(function (l) { var a = el('a', 'lk', icone(l.icone || 'manual') + '<span>' + tx(l.rotulo) + '</span>'); a.href = l.href; a.target = '_blank'; a.rel = 'noopener'; lk.appendChild(a); }); e.appendChild(lk); }
  };
  T.anatomia = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    var an = rv(el('div', 'an')), cod = el('div', 'cod'), ex = el('div', 'ex');
    cod.innerHTML = '<div class="bar"><i></i><i></i><i></i><span>' + esc(s.arquivo || '') + '</span></div>';
    var corpo = el('div', 'corpo');
    (s.blocos || []).forEach(function (b, i) {
      var n = String(i + 1).padStart(2, '0');
      var bl = el('div', 'bl'); bl.dataset.b = i;
      bl.innerHTML = '<span class="n">' + n + '</span>' + String(b.codigo || '').split('\n').map(function (l) {
        var x = esc(l); return /^\s*#/.test(l) ? '<span class="c">' + x + '</span>' : x; }).join('\n');
      corpo.appendChild(bl);
      var it = el('div', 'it'); it.dataset.b = i;
      it.innerHTML = '<div class="hd">' + icone(b.icone) + '<span class="n">' + n + '</span><h3>' + tx(b.titulo || '') + '</h3></div><p>' + tx(b.texto || '') + '</p>';
      ex.appendChild(it);
    });
    cod.appendChild(corpo); an.appendChild(cod); an.appendChild(ex); e.appendChild(an);
  };
  function aplicaPasso(i) {
    var e = els[i]; if (!e || !e.classList.contains('s-anatomia')) return;
    e.querySelectorAll('[data-b]').forEach(function (x) { var b = +x.dataset.b; x.classList.toggle('vis', b <= passo); x.classList.toggle('on', b === passo); });
  }
  T.tabela = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.texto) e.appendChild(rv(el('p', 'lead', tx(s.texto))));
    var t = el('div', 'tab'); t.style.gridTemplateColumns = s.larguras || ('repeat(' + (s.colunas || []).length + ', 1fr)');
    (s.colunas || []).forEach(function (c, j) { var h = el('div', 'th' + (j === s.destaque ? ' r' : ''), tx(c)); h.style.setProperty('--i', 0); t.appendChild(h); });
    (s.linhas || []).forEach(function (l, i) { l.forEach(function (c, j) { var d = el('div', 'td' + (j === 0 ? ' c0' : '') + (j === s.destaque ? ' r' : ''), tx(c)); d.style.setProperty('--i', i + 1); t.appendChild(d); }); });
    e.appendChild(t);
    if (s.rodape) e.appendChild(rv(el('div', 'leg rodape', tx(s.rodape))));
  };
  T.mosaico = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    var w = el('div', 'mos'), g = el('div', 'mg');
    (s.midias || []).slice(0, 12).forEach(function (x, i) { var f = midia(m(x).src, { ajuste: 'cobrir' }); f.style.setProperty('--i', i); g.appendChild(f); });
    w.appendChild(g);
    if (s.final) { var fx = el('div', 'mf'); var f = midia(m(s.final).src, { ajuste: 'cobrir' }); fx.appendChild(f); fx.appendChild(el('div', 'tag', '<b>escolhido</b> ' + esc(s.final.legenda || ''))); w.appendChild(fx); }
    e.appendChild(w);
  };
  T.inout = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    var w = el('div', 'io');
    function lado(x, cls) { var b = el('div', 'lado ' + cls); b.appendChild(midia(m(x).src, { ajuste: 'cobrir', som: false })); b.appendChild(el('div', 'rot', esc(x.rotulo || ''))); return b; }
    w.appendChild(lado(s.input, 'in'));
    var f = el('div', 'fluxo'); f.innerHTML = '<div class="trilho"><i></i><i></i><i></i><i></i><i></i></div><div class="seta">→</div><div class="ml">modelo de vídeo</div>'; w.appendChild(f);
    w.appendChild(lado(s.output, 'out'));
    e.appendChild(w);
    if (s.frase) e.appendChild(el('div', 'frase', tx(s.frase)));
  };
  T.receita = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    var w = el('div', 'rc'), g = el('div', 'ent');
    (s.entradas || []).forEach(function (x, i) { var b = el('div', 'it'); b.style.setProperty('--i', i); b.appendChild(midia(m(x).src, { ajuste: 'cobrir' })); b.appendChild(el('div', 'rot', '<b>+</b> ' + esc(x.rotulo || ''))); g.appendChild(b); });
    w.appendChild(g);
    w.appendChild(el('div', 'seta', '<span>→</span>'));
    if (s.saida) { var o = el('div', 'sai'); o.appendChild(midia(m(s.saida).src, { ajuste: 'cobrir' })); o.appendChild(el('div', 'rot', '= ' + esc(s.saida.rotulo || ''))); w.appendChild(o); }
    e.appendChild(w);
  };
  T.estilos = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.legenda_grupos) { var lg = rv(el('div', 'lgs')); s.legenda_grupos.forEach(function (x) { lg.appendChild(el('span', 'g-' + x.g.replace(/[^a-z]/g, ''), esc(x.t))); }); e.appendChild(lg); }
    var g = el('div', 'egrid');
    (s.itens || []).forEach(function (x, i) { var b = el('div', 'ei g-' + String(x.grupo || '').replace(/[^a-z]/g, '')); b.style.setProperty('--i', i); b.appendChild(midia(x.src, { ajuste: 'cobrir' })); b.appendChild(el('div', 'rot', esc(x.rotulo || ''))); g.appendChild(b); });
    e.appendChild(g);
  };
  T.status = function (s, e) {
    var top = el('div', 'st-top'), tt = el('div', 'st-tt');
    if (s.kicker) tt.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    tt.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    top.appendChild(tt);
    if (s.resumo) { var r = rv(el('div', 'st-res')); s.resumo.forEach(function (x) { r.appendChild(el('div', '', '<b>' + esc(x.v) + '</b><span>' + esc(x.l) + '</span>')); }); top.appendChild(r); }
    e.appendChild(top);
    var g = el('div', 'st-grid');
    (s.maquinas || []).forEach(function (m, i) {
      var c = el('div', 'mq' + (m.estado ? ' ' + m.estado : '')); c.style.setProperty('--i', i); c.style.setProperty('--p', (m.pct || 0) + '%');
      c.innerHTML = '<div class="l1"><b>' + esc(m.nome) + '</b><span class="tp ' + esc(m.tipo).toLowerCase() + '">' + esc(m.tipo) + '</span><span class="eta">' + esc(m.estado === 'carregando' ? 'carregando' : m.eta) + '</span></div>' +
        '<div class="pl">' + esc(m.plano) + '</div><div class="bar"><i></i></div><div class="cu">' + esc(m.custo || '') + '</div>';
      g.appendChild(c);
    });
    e.appendChild(g);
    if (s.rodape) e.appendChild(rv(el('div', 'st-rod', esc(s.rodape))));
  };
  T.agenda = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    var mi = el('div', 'ag-meio');
    if (s.midia) mi.appendChild(rv(midia(s.midia, { ajuste: s.ajuste, som: false, legenda: s.legenda })));
    (s.blocos || []).forEach(function (b) {
      var d = rv(el('div', 'ag-box'));
      d.innerHTML = '<div class="h">' + esc(b.hora || '') + '</div><h3>' + tx(b.titulo || '') + '</h3>' + (b.texto ? '<p>' + tx(b.texto) + '</p>' : '');
      if (b.itens) { var u = el('ul'); b.itens.forEach(function (x) { u.appendChild(el('li', '', tx(x))); }); d.appendChild(u); }
      mi.appendChild(d);
    });
    e.appendChild(mi);
    if (s.linha) {
      var l = rv(el('div', 'ag-linha'));
      s.linha.forEach(function (x) { l.appendChild(el('div', 'p' + (x.destaque ? ' r' : ''), '<b>' + esc(x.hora) + '</b><span>' + tx(x.nome) + '</span>')); });
      e.appendChild(l);
    }
  };
  T.processo = function (s, e) {
    var et = s.etapas || [], n = et.length;
    e.classList.add('s-cards', 'proc');
    var cs = et.map(function (x, k) { return { icone: x.icone || iconeAuto(x.titulo + ' ' + (x.texto || ''), k), etapa: String(k + 1).padStart(2, '0'), titulo: x.titulo, texto: x.texto }; });
    T.cards({ kicker: s.kicker, titulo: s.titulo, texto: s.texto, cards: cs, colunas: n <= 5 ? n : 3, fluxo: n <= 5, caminho: s.caminho, links: s.links, comando: s.comando }, e);
  };
  T.codigo = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h3', '', tx(s.titulo))));
    var t = rv(el('div', 'term'));
    t.innerHTML = '<div class="bar"><i></i><i></i><i></i><span>' + esc(s.arquivo || 'terminal') + '</span></div>';
    var pre = el('pre');
    pre.innerHTML = String(s.codigo || '').split('\n').map(function (l, i) {
      var x = esc(l) || ' ';
      if (/^\s*(#|\/\/)/.test(l)) x = '<span class="c">' + x + '</span>';
      else x = x.replace(/^(\s*)(\$|&gt;)/, '$1<span class="k">$2</span>');
      return '<span class="ln" style="--i:' + i + '">' + x + '</span>';
    }).join('');
    t.appendChild(pre); e.appendChild(t);
    if (s.legenda) e.appendChild(rv(el('div', 'leg rodape', tx(s.legenda))));
  };
  T.fim = function (s, e) {
    e.appendChild(rv(el('img', 'logo'))).src = 'assets/brand/muva_logo_full_white.svg';
    e.appendChild(rv(el('h2', '', linhas(s.titulo || 'Obrigado').map(tx).join('<br>'))));
    if (s.linhas) { var l = el('div', 'linhas'); s.linhas.forEach(function (x) { l.appendChild(rv(el('div', '', tx(x)))); }); e.appendChild(l); }
  };

  /* ---------- tipos no padrão da palestra VOA (fundo claro, destaque ciano): quem · premios ---------- */
  function aoEntrar(e, fn) {
    if (!window.MutationObserver) return;
    var on = false;
    new MutationObserver(function () { var a = e.classList.contains('atual'); if (a && !on) fn(); on = a; })
      .observe(e, { attributes: true, attributeFilter: ['class'] });
  }
  function contar(sp, ate, dur) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { sp.textContent = String(ate); return; }
    var t0 = null, vez = (sp._vez = (sp._vez || 0) + 1);
    sp.textContent = '0';
    function f(t) {
      if (sp._vez !== vez) return;
      if (t0 == null) t0 = t;
      var k = Math.min(1, (t - t0) / dur); k = 1 - Math.pow(1 - k, 3);
      sp.textContent = String(Math.round(ate * k));
      if (k < 1) requestAnimationFrame(f);
    }
    setTimeout(function () { if (sp._vez === vez) requestAnimationFrame(f); }, 450);
    setTimeout(function () { if (sp._vez === vez) { sp._vez++; sp.textContent = String(ate); } }, dur + 1200);
  }
  function retrato(src, cls) {
    var r = el('div', 'v-retrato ' + cls);
    if (src) { var i = document.createElement('img'); i.src = src; i.alt = ''; r.appendChild(i); }
    r.appendChild(el('i'));
    return r;
  }
  function tituloVoa(t) {
    var ls = linhas(t), h = el('div', 'v-titulo');
    ls.forEach(function (l, i) { h.appendChild(el('div', i === 0 ? 'l1' : 'l2', tx(l))); });
    return h;
  }
  T.quem = function (s, e) {
    e.classList.add('semtopo', 'voa');
    e.appendChild(rv(retrato(s.foto, 'g')));
    e.appendChild(rv(tituloVoa(s.titulo)));
    if (s.texto) e.appendChild(rv(el('p', 'v-bio', tx(s.texto))));
    var alvos = [];
    (s.numeros || []).slice(0, 3).forEach(function (n, i) {
      var c = rv(el('div', 'v-num' + (i === 0 ? ' ink' : '')));
      c.style.left = (96 + i * 584) + 'px';
      var m = /^(\D*)(\d+)(.*)$/.exec(String(n.v == null ? '' : n.v));
      c.appendChild(el('div', 'r', tx(n.rotulo || '')));
      var v = el('div', 'v');
      if (m) { v.appendChild(document.createTextNode(m[1])); var sp = el('span', '', m[2]); v.appendChild(sp); v.appendChild(document.createTextNode(m[3])); alvos.push([sp, parseInt(m[2], 10)]); }
      else v.textContent = String(n.v || '');
      c.appendChild(v);
      c.appendChild(el('div', 'l', tx(n.l || '')));
      if (i === 0) { var a = el('img', 'seta'); a.src = 'assets/voa/voa_arrow_ne_cyan.svg'; a.alt = ''; c.appendChild(a); }
      e.appendChild(c);
    });
    aoEntrar(e, function () { alvos.forEach(function (a, i) { setTimeout(function () { contar(a[0], a[1], 1400); }, i * 150); }); });
  };
  T.premios = function (s, e) {
    e.classList.add('semtopo', 'voa');
    e.appendChild(rv(tituloVoa(s.titulo)));
    if (s.foto) e.appendChild(rv(retrato(s.foto, 'p')));
    var fx = rv(el('div', 'v-faixa'));
    if (s.faixa) { var fi = document.createElement('img'); fi.src = s.faixa; fi.alt = ''; fx.appendChild(fi); }
    e.appendChild(fx);
    (s.premios || []).slice(0, 7).forEach(function (p, i) {
      var c = rv(el('div', 'v-card' + (i === 0 ? ' ink' : '')));
      c.style.left = (96 + i * 248.857) + 'px';
      c.appendChild(el('div', 'r', tx(p.rotulo || '')));
      c.appendChild(el('div', 'n', tx(p.nome || '')));
      e.appendChild(c);
    });
    var cx = rv(el('div', 'v-marcas'));
    if (s.rotulo_marcas) cx.appendChild(el('div', 'r', tx(s.rotulo_marcas)));
    var ms = s.marcas || [], meio = Math.ceil(ms.length / 2);
    [ms.slice(0, meio), ms.slice(meio)].forEach(function (lista, n) {
      var fa = el('div', 'fila f' + n), tr = el('div', 'trilho');
      lista.concat(lista).forEach(function (src) { var i = document.createElement('img'); i.src = src; i.alt = ''; tr.appendChild(i); });
      fa.appendChild(tr); cx.appendChild(fa);
    });
    e.appendChild(cx);
  };

  /* ---------- EMBED: app animado em iframe 1920x1080 com passos internos (ex.: pirâmides VOA) ----------
     campos: src (html do app), passos (nº de passos internos). O deck manda {piramide:'passo', passo, modo} ao iframe;
     → / ← andam os passos e só depois trocam de lâmina. O iframe não recebe mouse nem foco (teclas lá dentro voltam pra cá). */
  T.embed = function (s, e) {
    var f = document.createElement('iframe');
    f.className = 'embed';
    if (s.interativo) e.classList.add('interativo');
    f.src = s.src; f.title = s.titulo || 'animação';
    f.setAttribute('tabindex', '-1'); f.setAttribute('scrolling', 'no'); f.setAttribute('frameborder', '0');
    f.setAttribute('allow', 'autoplay; fullscreen'); // clipe_voa toca com som dentro do iframe
    e.appendChild(f);
  };
  function embedDe(i) { return els[i] && els[i].querySelector('iframe.embed'); }
  function passosDe(i) { var s = D.slides[i]; if (s && s.tipo === 'anatomia') return Math.max(1, (s.blocos || []).length); return s && s.tipo === 'embed' ? Math.max(1, s.passos | 0 || 1) : 1; }
  var passo = 0, zerarT = {};
  function embedCmd(i, modo) {
    var f = embedDe(i); if (!f) return;
    f._ultimo = { piramide: 'passo', passo: passo, modo: modo };
    try { f.contentWindow.postMessage(f._ultimo, '*'); } catch (x) {}
  }
  function avancar() {
    if (passo < passosDe(atual) - 1) { passo++; embedCmd(atual, 'fwd'); aplicaPasso(atual); contador(); return; }
    go(atual + 1);
  }
  function voltar() {
    if (passo > 0) { passo--; embedCmd(atual, 'back'); aplicaPasso(atual); contador(); return; }
    go(atual - 1);
  }

  addEventListener('blur', function () { setTimeout(function () { var a = document.activeElement; if (a && a.tagName === 'IFRAME') { a.blur(); window.focus(); } }, 0); });
  /* ---------- montar ---------- */
  document.title = D.titulo || 'Apresentação';
  if (D.cor) document.documentElement.style.setProperty('--acc', D.cor);
  D.slides.forEach(function (s, i) {
    rvN = 0;
    var tipo = T[s.tipo] ? s.tipo : 'texto';
    var e = el('section', 'slide s-' + tipo);
    if (s.fundo === 'claro') e.classList.add('claro');
    if (s.fundo === 'tinta') e.classList.add('tinta');
    if (s.alerta) e.classList.add('alerta');
    if (s.cor) e.style.setProperty('--acc', s.cor);
    if (s.semtopo || tipo === 'capa' || tipo === 'midia' || tipo === 'fim') e.classList.add('semtopo');
    e.appendChild(topo(s));
    try { T[tipo](s, e); } catch (x) { e.appendChild(el('div', 'vazio', 'erro na lâmina ' + (i + 1) + ': ' + esc(x.message))); }
    e.dataset.n = i;
    caixa.appendChild(e); els.push(e);
  });

  /* ---------- escala ---------- */
  function escala() {
    var k = Math.min(innerWidth / W, innerHeight / H);
    palco.style.transformOrigin = '50% 50%';
    palco.style.transform = 'translate(-50%, -50%) scale(' + k + ')';
  }
  addEventListener('resize', escala); escala();

  /* ---------- navegação ---------- */
  function vids(e) { return Array.prototype.slice.call(e.querySelectorAll('video')); }
  function go(n) {
    n = Math.max(0, Math.min(els.length - 1, n | 0));
    if (n === atual) return;
    var de = atual;
    if (atual >= 0) { els[atual].classList.remove('atual'); vids(els[atual]).forEach(function (v) { v.pause(); }); }
    if (de >= 0 && embedDe(de)) try { embedDe(de).contentWindow.postMessage({ piramide: 'parar' }, '*'); } catch (x) {} // clipe_voa: para o som na hora
    if (de >= 0 && embedDe(de)) { (function (i) { clearTimeout(zerarT[i]); zerarT[i] = setTimeout(function () { if (atual !== i) embedCmd(i, 'zerar'); }, 700); })(de); }
    atual = n;
    // embed: vindo de trás começa do passo 0 (monta animando); vindo da frente fica no último passo (quadro final)
    if (embedDe(n)) { clearTimeout(zerarT[n]); if (de > n) { passo = passosDe(n) - 1; embedCmd(n, 'final'); } else { passo = 0; embedCmd(n, 'boot'); var ini = D.slides[n].inicio | 0; (function (i, k) { for (var q = 1; q <= k; q++) (function (q) { setTimeout(function () { if (atual === i && passo === q - 1) { passo = q; embedCmd(i, 'fwd'); contador(); } }, 350 + q * 650); })(q); })(n, ini); } }
    else passo = (de > n && D.slides[n].tipo === 'anatomia') ? passosDe(n) - 1 : 0;
    aplicaPasso(n);
    var e = els[n]; e.classList.add('atual');
    vids(e).forEach(function (v) {
      try { v.currentTime = 0; } catch (x) {}
      v.muted = !(somLigado && v.dataset.som);
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
    // pré-carrega a próxima
    if (els[n + 1]) vids(els[n + 1]).forEach(function (v) { v.preload = 'auto'; });
    try { history.replaceState(null, '', '#' + (n + 1)); } catch (x) {}
    document.querySelector('#barra i').style.width = ((n + 1) / els.length * 100) + '%';
    contador();
    notas(); enviar();
  }
  function contador() {
    var p = passosDe(atual);
    document.getElementById('contador').textContent = (atual + 1) + (p > 1 ? '.' + (passo + 1) : '') + ' / ' + els.length;
  }
  function notas() {
    var b = document.getElementById('notas'), s = D.slides[atual];
    b.innerHTML = '<b class="t">Notas · ' + (atual + 1) + '</b>' + (s.notas ? tx(s.notas) : '<i>sem notas</i>');
  }
  function alterna(id) { var b = document.getElementById(id); b.hidden = !b.hidden; return !b.hidden; }

  addEventListener('keydown', tecla);
  function tecla(ev) {
    var k = ev.key;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (!document.getElementById('grade').hidden && k !== 'g' && k !== 'G' && k !== 'Escape') return;
    if (/^[0-9]$/.test(k)) { buffer += k; clearTimeout(bufT); bufT = setTimeout(function () { buffer = ''; }, 1500); return; }
    if (k === 'Enter' && buffer) { go(parseInt(buffer, 10) - 1); buffer = ''; return; }
    switch (k) {
      case 'ArrowRight': case 'PageDown': case ' ': case 'ArrowDown': ev.preventDefault(); avancar(); break;
      case 'ArrowLeft': case 'PageUp': case 'ArrowUp': case 'Backspace': ev.preventDefault(); voltar(); break;
      case 'Home': go(0); break;
      case 'End': go(els.length - 1); break;
      case 'f': case 'F': if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {}); else document.exitFullscreen(); break;
      case 'n': case 'N': alterna('notas'); break;
      case 'b': case 'B': case '.': alterna('preto'); break;
      case 't': case 'T': relogio(); break;
      case 'g': case 'G': grade(); break;
      case 'p': case 'P': apresentador(); break;
      case 'm': case 'M': if (embedDe(atual)) { try { embedDe(atual).contentWindow.postMessage({ piramide: 'mudo' }, '*'); } catch (x) {} break; } somLigado = !somLigado; vids(els[atual]).forEach(function (v) { if (v.dataset.som) v.muted = !somLigado; }); break;
      case 'k': case 'K': if (embedDe(atual)) try { embedDe(atual).contentWindow.postMessage({ piramide: 'pausa' }, '*'); } catch (x) {} break;
      case '?': case 'h': case 'H': alterna('ajuda'); break;
      case 'Escape': ['grade', 'ajuda', 'preto'].forEach(function (i) { document.getElementById(i).hidden = true; }); break;
    }
  }
  palco.addEventListener('click', function (ev) {
    if (ev.target.closest('.cortina, video[controls]')) return;
    if (ev.clientX < innerWidth * 0.3) voltar(); else avancar();
  });
  var tx0 = null;
  addEventListener('touchstart', function (ev) { tx0 = ev.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', function (ev) { if (tx0 == null) return; var d = ev.changedTouches[0].clientX - tx0; if (Math.abs(d) > 50) { if (d < 0) avancar(); else voltar(); } tx0 = null; });
  var cT = null;
  addEventListener('mousemove', function () { document.body.classList.remove('semcursor'); clearTimeout(cT); cT = setTimeout(function () { document.body.classList.add('semcursor'); }, 2000); });

  /* ---------- cronômetro ---------- */
  function fmt(ms) { var s = Math.floor(ms / 1000); return String(Math.floor(s / 3600)).padStart(1, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function decorrido() { return tRodando ? tPausa + (Date.now() - t0) : tPausa; }
  function relogio() {
    var r = document.getElementById('relogio');
    if (r.hidden) { r.hidden = false; if (!tRodando && tPausa === 0) { t0 = Date.now(); tRodando = true; } }
    else if (tRodando) { tPausa = decorrido(); tRodando = false; r.style.opacity = .5; }
    else { r.hidden = true; r.style.opacity = 1; tPausa = 0; }
  }
  setInterval(function () { document.getElementById('relogio').textContent = fmt(decorrido()); enviarT(); }, 500);

  /* ---------- grade ---------- */
  var gradeFeita = false;
  function grade() {
    var g = document.getElementById('grade'), gw = g.querySelector('.gw');
    if (!gradeFeita) {
      els.forEach(function (e, i) {
        var mi = el('div', 'mini'), inn = el('div', 'in'), c = e.cloneNode(true);
        c.classList.add('atual');
        Array.prototype.forEach.call(c.querySelectorAll('video'), function (v) { var p = el('div', 'vazio', '▶ vídeo'); v.parentNode.replaceChild(p, v); });
        Array.prototype.forEach.call(c.querySelectorAll('iframe'), function (v) { v.parentNode.replaceChild(el('div', 'embed-mini', esc(D.slides[i].titulo || 'animação')), v); });
        inn.appendChild(c); mi.appendChild(inn); mi.appendChild(el('b', '', String(i + 1)));
        mi.addEventListener('click', function () { g.hidden = true; go(i); });
        gw.appendChild(mi);
      });
      gradeFeita = true;
    }
    g.hidden = !g.hidden;
    if (!g.hidden) {
      Array.prototype.forEach.call(gw.children, function (mi, i) {
        mi.classList.toggle('atual', i === atual);
        mi.querySelector('.in').style.transform = 'scale(' + (mi.clientWidth / W) + ')';
      });
      var a = gw.children[atual]; if (a) a.scrollIntoView({ block: 'center' });
    }
  }

  /* ---------- janela do apresentador (postMessage: funciona em file://) ---------- */
  function apresentador() {
    if (janelaP && !janelaP.closed) { janelaP.focus(); return; }
    janelaP = window.open('_motor/apresentador.html', 'apresentador', 'width=1280,height=760');
    setTimeout(enviar, 600); setTimeout(enviar, 1500);
  }
  function limpo(e) {
    if (!e) return ''; var c = e.cloneNode(true); c.classList.add('atual');
    Array.prototype.forEach.call(c.querySelectorAll('video'), function (v) { v.removeAttribute('autoplay'); v.muted = true; });
    Array.prototype.forEach.call(c.querySelectorAll('iframe'), function (v) { var d = document.createElement('div'); d.className = 'embed-mini'; d.textContent = v.title || 'animação'; v.parentNode.replaceChild(d, v); });
    return c.outerHTML;
  }
  function enviar() {
    if (!janelaP || janelaP.closed) return;
    var s = D.slides[atual], p = D.slides[atual + 1];
    janelaP.postMessage({ deck: 1, n: atual, total: els.length, notas: s.notas ? tx(s.notas) : '', titulo: D.titulo || '',
      agora: limpo(els[atual]), prox: limpo(els[atual + 1]), proxNome: p ? (p.titulo ? linhas(p.titulo).join(' ') : p.tipo) : 'fim' }, '*');
  }
  function enviarT() { if (janelaP && !janelaP.closed) janelaP.postMessage({ deck: 1, relogio: fmt(decorrido()) }, '*'); }
  addEventListener('message', function (ev) {
    var d = ev.data || {};
    // embed: app pronto (reenvia o estado) ou tecla apertada com o foco dentro do iframe
    if (d.piramide === 'pronto') { els.forEach(function (e, i) { var f = embedDe(i); if (f && f.contentWindow === ev.source && f._ultimo) f.contentWindow.postMessage(f._ultimo, '*'); }); return; }
    if (d.piramide === 'tecla') { tecla({ key: String(d.key), preventDefault: function () {}, ctrlKey: false, metaKey: false, altKey: false }); return; }
    if (d.cmd === 'prox') avancar();
    else if (d.cmd === 'ant') voltar();
    else if (d.cmd === 'ir') go(d.n);
    else if (d.cmd === 'relogio') relogio();
    else if (d.cmd === 'pronto') enviar();
  });

  /* ---------- início ---------- */
  var h = parseInt((location.hash || '').slice(1), 10);
  go(isNaN(h) ? 0 : h - 1);
  window.__deck = { go: go, total: els.length, atual: function () { return atual; } };
})();
