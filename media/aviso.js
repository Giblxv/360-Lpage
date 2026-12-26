/* Aviso do pixel do TikTok: nada é carregado do TikTok antes do Aceitar. A escolha fica em localStorage (s360-pixel). */
(() => {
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
  const recusar = () => {
    gravar('nao'); limparCookies(); fechar();
    if (window.pixelLigado) { try { window.ttq.revokeConsent(); } catch (e) {} location.reload(); }
  };
  const abrir = focar => {
    if (caixa) return;
    caixa = document.createElement('section');
    caixa.className = 'aviso-px'; caixa.setAttribute('aria-label', 'Aviso de cookies');
    caixa.innerHTML = `<p>Podemos usar o pixel do TikTok, com cookies, para medir nossos anúncios? <a href="${document.getElementById('privacidade') ? '' : './'}#privacidade">Saiba mais</a></p><div><button type="button" data-v="nao">Recusar</button><button type="button" data-v="sim">Aceitar</button></div>`;
    caixa.querySelector('a').addEventListener('click', () => { const d = document.getElementById('privacidade'); if (d) d.open = true; });
    caixa.querySelector('[data-v=nao]').addEventListener('click', recusar);
    caixa.querySelector('[data-v=sim]').addEventListener('click', () => { gravar('sim'); fechar(); window.ligarPixel(); });
    document.body.append(caixa); document.documentElement.classList.add('tem-aviso');
    if (focar) caixa.querySelector('button').focus();
  };
  window.apagarPixel = () => { gravar(''); limparCookies(); if (window.pixelLigado) { try { window.ttq.revokeConsent(); } catch (e) {} location.reload(); } else abrir(false); };
  const mudar = document.getElementById('mudar-pixel');
  if (mudar) mudar.addEventListener('click', () => abrir(true));
  if (!ler()) abrir(false);

  /* Toque em botão de WhatsApp: evento padrão Contact, só com o pixel aceito. Vai só o nome do botão, nunca a mensagem. */
  const NOMES = {topo: 'Topo ou rodapé', hero: 'Quero o Spinner360', demo: 'Pedir a demo', preco: 'Quanto custa', camera: 'Outra câmera', cabine: 'Lista da cabine', fim: 'Dúvidas', flutuante: 'Botão flutuante'};
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (!a || !window.pixelLigado || ler() !== 'sim') return;
    try { window.ttq.track('Contact', {content_name: NOMES[a.dataset.msg] || 'WhatsApp', content_category: 'WhatsApp'}); } catch (err) {}
  }, true);
})();
