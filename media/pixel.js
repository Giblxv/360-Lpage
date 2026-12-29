/* Pixel do TikTok, do código ao aviso: nada é carregado do TikTok antes do Aceitar. A escolha fica em localStorage (s360-pixel).
   Este é o único lugar com o ID do pixel. A página de venda usa <script src="media/pixel.js" data-produto defer> e também conta ViewContent. */
(() => {
  const PIXEL = 'DCO4SAJC77U8PGS38VT0';
  const ehProduto = 'produto' in document.currentScript.dataset;

  /* ===== código do TikTok, como o TikTok entrega: só cria a fila; o pedido sai no ttq.load ===== */
  !function (w, d, t) {
  w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(
var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script")
;n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
  }(window, document, 'ttq');

  let ligado = false;
  const ligar = () => {
    if (ligado) return; ligado = true;
    window.ttq.load(PIXEL);
    window.ttq.page();
    if (ehProduto) window.ttq.track('ViewContent', {contents: [{content_id: 'spinner360-studio-pro', content_type: 'product', content_name: 'Spinner360 Studio Pro'}]});
  };

  /* ===== aviso e escolha ===== */
  const CH = 's360-pixel';
  const ler = () => { try { return localStorage.getItem(CH); } catch (e) { return null; } };
  const gravar = v => { try { v ? localStorage.setItem(CH, v) : localStorage.removeItem(CH); } catch (e) {} };
  const limparCookies = () => {
    const partes = location.hostname.split('.');
    for (const c of document.cookie.split(';')) {
      const n = c.split('=')[0].trim();
      if (!/^(_ttp|_tt_|ttcsid|ttclid|_ttclid)/.test(n)) continue;
      const fim = n + '=; Max-Age=0; path=/';
      document.cookie = fim;
      for (let i = 0; i < partes.length - 1; i++) document.cookie = fim + '; domain=.' + partes.slice(i).join('.');
    }
  };
  const css = document.createElement('style');
  css.textContent = `.aviso-px{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:45;max-width:560px;margin:0 auto;box-sizing:border-box;display:grid;gap:10px;padding:14px 16px;border-radius:16px;background:#22123A;border:1px solid #5B3A82;color:#F5EEFA;font:400 .9375rem/1.4 Inter,system-ui,sans-serif;text-align:left;box-shadow:0 18px 40px -16px #000}
.aviso-px p{margin:0;color:#F5EEFA;max-width:none}
.aviso-px a{all:unset;cursor:pointer;color:#F5EEFA;text-decoration:underline;text-decoration-color:#C6F24E;text-underline-offset:3px}
.aviso-px div{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.aviso-px button{min-height:44px;border-radius:999px;border:1.5px solid #CFC1DE;background:transparent;color:#F5EEFA;font:600 1rem Inter,system-ui,sans-serif;cursor:pointer}
.aviso-px button:hover{background:rgba(255,255,255,.08)}
.aviso-px :focus-visible{outline:3px solid #C6F24E;outline-offset:3px}
.tem-aviso .flut{visibility:hidden}
@media(min-width:861px){.aviso-px{left:auto;right:20px;bottom:20px;width:400px}}
@media print{.aviso-px{display:none}}`;
  document.head.append(css);
  let caixa = null;
  const fechar = () => { if (caixa) caixa.remove(); caixa = null; document.documentElement.classList.remove('tem-aviso'); };
  const desligar = () => { try { window.ttq.revokeConsent(); } catch (e) {} location.reload(); };
  const recusar = () => { gravar('nao'); limparCookies(); fechar(); if (ligado) desligar(); };
  const abrir = focar => {
    if (caixa) return;
    caixa = document.createElement('section');
    caixa.className = 'aviso-px'; caixa.setAttribute('aria-label', 'Aviso de cookies');
    caixa.innerHTML = `<p>Podemos usar o pixel do TikTok, com cookies, para medir nossos anúncios? <a href="${document.getElementById('privacidade') ? '' : './'}#privacidade">Saiba mais</a></p><div><button type="button" data-v="nao">Recusar</button><button type="button" data-v="sim">Aceitar</button></div>`;
    caixa.querySelector('a').addEventListener('click', () => { const d = document.getElementById('privacidade'); if (d) d.open = true; });
    caixa.querySelector('[data-v=nao]').addEventListener('click', recusar);
    caixa.querySelector('[data-v=sim]').addEventListener('click', () => { gravar('sim'); fechar(); ligar(); });
    document.body.append(caixa); document.documentElement.classList.add('tem-aviso');
    if (focar) caixa.querySelector('button').focus();
  };
  window.apagarPixel = () => { gravar(''); limparCookies(); if (ligado) desligar(); else abrir(false); };
  const mudar = document.getElementById('mudar-pixel');
  if (mudar) mudar.addEventListener('click', () => abrir(true));
  if (!ler()) abrir(false);
  else if (ler() === 'sim') ligar();

  /* Toque em botão de WhatsApp: evento padrão Contact, só com o pixel aceito. Vai só o nome do botão (data-botao), nunca a mensagem. */
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (!a || !ligado || ler() !== 'sim') return;
    try { window.ttq.track('Contact', {content_name: a.dataset.botao || 'WhatsApp', content_category: 'WhatsApp'}); } catch (err) {}
  }, true);
})();
