/* Cofre: o conteúdo publicado está criptografado (AES-GCM, chave PBKDF2-SHA256). Só abre com a senha. */
(function () {
  var ITER = 250000, enc = new TextEncoder(), dec = new TextDecoder();
  function u8(b) { return new Uint8Array(b); }
  async function chave(senha, salt) {
    var base = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  }
  async function abrir(k, buf) { var b = u8(buf); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)); }
  var MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf' };
  function trocar(o, mapa) {
    if (typeof o === 'string') return mapa[o] || o;
    if (Array.isArray(o)) return o.map(function (x) { return trocar(x, mapa); });
    if (o && typeof o === 'object') { var r = {}; for (var k in o) r[k] = trocar(o[k], mapa); return r; }
    return o;
  }
  var css = "@font-face{font-family:Jaap;src:url(assets/fonts/Jaapokki-Regular.otf)}" +
    "@font-face{font-family:LatoC;src:url(assets/fonts/Lato-Regular.ttf)}@font-face{font-family:LatoC;font-weight:300;src:url(assets/fonts/Lato-Light.ttf)}@font-face{font-family:LatoC;font-weight:700;src:url(assets/fonts/Lato-Bold.ttf)}" +
    "@font-face{font-family:Code;src:url(assets/fonts/SourceCodePro-Regular.ttf)}@font-face{font-family:Code;font-weight:700;src:url(assets/fonts/SourceCodePro-Bold.ttf)}" +
    "html,body{margin:0;height:100%;background:#0A0A0A;overflow-x:hidden}" +
    "#cofre{position:fixed;inset:0;z-index:999;background:#0A0A0A;color:#F4F1EC;font-family:LatoC,Arial,sans-serif;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr auto;padding:clamp(20px,4vw,56px) clamp(20px,6vw,96px);box-sizing:border-box;overflow:auto}" +
    "#cofre *{box-sizing:border-box}" +
    "#cofre .bg{position:fixed;inset:0;z-index:-1;overflow:hidden}" +
    "#cofre .bg video{width:100%;height:100%;object-fit:cover;opacity:.55}" +
    "#cofre .bg::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,10,10,.96) 0%,rgba(10,10,10,.85) 45%,rgba(10,10,10,.35) 100%)}" +
    "#cofre .topo{display:flex;justify-content:space-between;align-items:center;gap:20px}" +
    "#cofre .topo img{height:clamp(22px,2.4vw,32px);display:block}" +
    "#cofre .topo span{font:400 12px Code,monospace;letter-spacing:.26em;color:#B8B4AE;text-transform:uppercase}" +
    "#cofre .meio{align-self:center;min-width:0;width:100%;max-width:620px;padding:40px 0}" +
    "#cofre .k{display:flex;align-items:center;gap:14px;font:700 12px Code,monospace;letter-spacing:.28em;color:#E8341C;text-transform:uppercase}" +
    "#cofre .k::before{content:'';width:36px;height:2px;background:#E8341C}" +
    "#cofre h1{font:400 clamp(28px,4.2vw,64px)/1.1 Jaap,sans-serif;overflow-wrap:break-word;text-transform:uppercase;margin:22px 0 16px}" +
    "#cofre h1 em{font-style:normal;color:#E8341C}" +
    "#cofre .lead{font-weight:300;font-size:clamp(16px,1.3vw,19px);line-height:1.5;color:#B8B4AE;margin:0 0 30px}" +
    "#cofre form{display:grid;grid-template-columns:minmax(0,1fr) auto;width:100%;max-width:460px}" +
    "#cofre .user{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}" +
    "#cofre input[type=password]{min-width:0;font:400 18px Code,monospace;letter-spacing:.14em;color:#F4F1EC;background:rgba(20,20,20,.85);border:1px solid #3A3836;border-right:0;padding:0 18px;height:56px;outline:none;border-radius:0}" +
    "#cofre input[type=password]::placeholder{color:#8A8680;letter-spacing:.2em}" +
    "#cofre input[type=password]:focus{border-color:#E8341C}" +
    "#cofre button{font:700 13px Code,monospace;letter-spacing:.22em;text-transform:uppercase;padding:0 26px;height:56px;border:0;background:#E8341C;color:#fff;cursor:pointer;border-radius:0}" +
    "#cofre button:hover{background:#FF4A2E}#cofre button:disabled{opacity:.6}" +
    "#cofre label{grid-column:1/-1;display:flex;align-items:center;gap:10px;margin-top:14px;font-size:14px;color:#B8B4AE;cursor:pointer}" +
    "#cofre label input{width:16px;height:16px;margin:0;accent-color:#E8341C}" +
    "#cofre .err{grid-column:1/-1;min-height:1.4em;margin-top:10px;font:400 12px Code,monospace;letter-spacing:.14em;color:#FF4A2E;text-transform:uppercase}" +
    "#cofre .pe{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;border-top:1px solid rgba(184,180,174,.18);padding-top:20px}" +
    "#cofre .pe .selos{display:flex;gap:16px}#cofre .pe img{height:36px;display:block}" +
    "#cofre .pe span{font:400 11px Code,monospace;letter-spacing:.24em;color:#B8B4AE;text-transform:uppercase}" +
    "@media (max-width:760px){#cofre .topo span{display:none}#cofre form{grid-template-columns:minmax(0,1fr)}#cofre h1{font-size:clamp(28px,8.5vw,40px)}#cofre .pe{flex-direction:column;align-items:flex-start;gap:12px}#cofre input[type=password]{border-right:1px solid #3A3836}#cofre button{margin-top:10px}#cofre .pe img{height:30px}}";
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = document.createElement('div'); box.id = 'cofre';
  box.innerHTML = '<div class="bg"><video src="assets/cofre/fundo.mp4" autoplay muted loop playsinline></video></div>' +
    '<div class="topo"><img src="assets/brand/muva_logo_full_white.svg" alt="MUVA House"><span>Workshop online · ao vivo</span></div>' +
    '<div class="meio"><div class="k">Material do workshop</div>' +
    '<h1>Agentes de IA para audiovisual e <em>criação de conteúdo</em></h1>' +
    '<p class="lead">Acesso restrito à turma. Digite a senha para abrir a apresentação.</p>' +
    '<form autocomplete="on"><input class="user" type="text" name="username" autocomplete="username" value="workshop" tabindex="-1" aria-hidden="true">' +
    '<input type="password" name="password" autocomplete="current-password" placeholder="SENHA" autofocus><button>Entrar →</button>' +
    '<label><input type="checkbox" checked> Lembrar a senha neste aparelho</label><span class="err"></span></form></div>' +
    '<div class="pe"><div class="selos"><img src="assets/selos/nvidia_inception_program_badge.png" alt="NVIDIA Inception Program"><img src="assets/selos/aws_genai_partnership_badge.svg" alt="AWS GenAI"></div><span>Jean Campos · MUVA House</span></div>';
  document.body.appendChild(box);
  var lembrar = box.querySelector('label input');
  var form = box.querySelector('form'), inp = box.querySelector('input[type=password]'), err = box.querySelector('.err'), btn = box.querySelector('button');
  async function tentar(senha, silencioso) {
    try {
      btn.disabled = true; err.textContent = 'abrindo…';
      var buf = await (await fetch('conteudo.enc', { cache: 'no-store' })).arrayBuffer();
      var b = u8(buf), salt = b.slice(0, 16), k = await chave(senha, salt);
      var txt = dec.decode(await abrir(k, b.slice(16)));
      (new Function(txt))(); var senhaOk = true;
      if (lembrar.checked) localStorage.setItem('cofre', senha); else localStorage.removeItem('cofre'); sessionStorage.setItem('cofre', senha);
      var paths = {}, s = JSON.stringify(window.DECK), m, re = /"(media\/[^"]+)"/g;
      while ((m = re.exec(s))) paths[m[1]] = 1;
      var lista = Object.keys(paths), mapa = {}, feito = 0;
      await Promise.all(lista.map(async function (p) {
        var r = await fetch(p + '.enc', { cache: 'no-cache' }); if (!r.ok) return;
        var plain;
        try { plain = await abrir(k, await r.arrayBuffer()); }
        catch (x) { r = await fetch(p + '.enc?v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; try { plain = await abrir(k, await r.arrayBuffer()); } catch (y) { return; } }
        var ext = p.split('.').pop().toLowerCase();
        mapa[p] = URL.createObjectURL(new Blob([plain], { type: MIME[ext] || 'application/octet-stream' })) + '#arquivo.' + ext;
        err.textContent = 'carregando mídia ' + (++feito) + '/' + lista.length;
      }));
      window.DECK = trocar(window.DECK, mapa);
      box.remove(); st.remove();
      var sc = document.createElement('script'); sc.src = '_motor/deck.js?v=1797114666'; sc.onload = function () { var ix = document.createElement('script'); ix.src = '_motor/indice.js?v=1797114666'; document.body.appendChild(ix); }; document.body.appendChild(sc);
    } catch (e) {
      btn.disabled = false; err.textContent = silencioso ? '' : (typeof senhaOk !== 'undefined' ? 'Erro ao carregar. Recarregue a página.' : 'Senha incorreta.'); sessionStorage.removeItem('cofre'); localStorage.removeItem('cofre');
    }
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); tentar(inp.value, false); });
  var salva = sessionStorage.getItem('cofre') || localStorage.getItem('cofre'); if (salva) tentar(salva, true);
})();
