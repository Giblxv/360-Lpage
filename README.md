# Spinner360 Studio Pro: landing page

Página de vendas do Spinner360 Studio Pro, com cena 3D (three.js), fundo animado, vídeos das telas do programa e botões de WhatsApp.

## Arquivos

- `index.html`: a página inteira (HTML, CSS e JavaScript, sem etapa de build).
- `guia.html`: como ligar a cabine (desenho em `media/ligacao.svg`), teste em casa, lista do dia da festa e problemas comuns.
  Cada problema tem endereço próprio, para mandar direto a quem pediu ajuda: `guia.html#tv-sem-som`, `guia.html#giro-perdido`, `guia.html#gopro-desconectada` e assim por diante.
- `media/moldura-exemplo.png`: moldura de exemplo do guia (1080 por 1920, meio transparente), desenho próprio.
- `media/aviso-de-filmagem.pdf`: aviso A4 para imprimir e pôr perto da plataforma, desenho próprio.
- `media/como-pegar-o-video.pdf`: passo a passo A4 para o convidado, com espaço para escrever a rede e a senha, desenho próprio.
- `sw.js`: guarda uma cópia do guia no aparelho, para ele abrir sem internet. Só cuida do guia; ao trocar uma fonte ou o desenho do guia, atualize a lista no começo do arquivo.
- `media/pixel.js`: tudo do pixel do TikTok (código, ID, aviso de cookies e eventos), usado pelas quatro páginas.
- `media/`: vídeos e capas dos cartões, logo, ícones, imagem de compartilhamento, QR code do WhatsApp, contato (`spinner360.vcf`), a convidada 3D (`boneco.js`), o three.js r128 e as letras Inter e Inter Tight (`fontes/`), com as licenças.
- `404.html`, `robots.txt`, `sitemap.xml`, `manifest.webmanifest` e `llms.txt` (resumo do programa para buscadores de IA).

Letras, 3D e vídeos vêm do próprio endereço. A única coisa de fora é o pixel do TikTok (`DCO4SAJC77U8PGS38VT0`), que só carrega depois que a pessoa toca em Aceitar. Com o pixel aceito, a página principal envia `ViewContent` (sem valor, porque o preço não está na página) e cada toque num botão de WhatsApp envia o evento `Contact` com o nome do botão (o `data-botao` do link). Se trocar o pixel, troque só o `PIXEL` em `media/pixel.js`.

## Antes de divulgar

- Rodapé com o responsável (Gabriel Araújo Da Silva, São Paulo, SP). Termos de uso e política de reembolso em `termos.html` (aprovados em 24/12/2026).
- O número e a mensagem de cada botão do WhatsApp ficam no próprio link, no HTML; o JavaScript lê de lá. Se mudar o número, procure e troque `5511953336229` e `95333-6229` em `index.html`, `guia.html`, `termos.html`, `llms.txt` e `media/spinner360.vcf`, e gere de novo o `media/qr-whatsapp.svg`.
- O endereço usado na busca e no compartilhamento é `https://giblxv.github.io/360-Lpage/`. Se publicar em outro endereço, troque em `index.html` (canonical e og), `sitemap.xml`, `robots.txt`, `llms.txt` e `404.html` (o `<base>`).

## Publicar no GitHub Pages

Settings > Pages > Deploy from a branch > `main` / raiz. O arquivo `.nojekyll` já está no repositório.

## Testes

Os testes de cada ciclo de melhorias (endereços, uso, celular antigo, peso e acessibilidade) rodam em Node com jsdom e axe, fora deste repositório. Antes disso, a página passou por 15 rodadas de 15 melhorias. Cada rodada foi testada 5 vezes seguidas, num Chromium automático, sem nenhuma falha no fim de cada rodada: erros no console, HTML válido, acessibilidade (axe), celular de 320 a 1440 px, vídeos, cena 3D, WhatsApp, QR code, funcionamento sem JavaScript, rede lenta, privacidade (nenhum pedido a outros sites) e o resto. O histórico de cada rodada está nos commits "Rodada N de 15".
