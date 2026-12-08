# Feliz Aniversário!!!

O cartão conserva a saudação original e abre em perspectiva 3D. Três planos com dez discos dourados cada criam bokeh com paralaxe e brilho pulsante sobre ondas de luz sedosa.

Use **Abrir cartão** para revelar a saudação. Cada clique ou toque solta confetes metálicos e faíscas em uma camada transparente de Canvas 2D, com impulso radial, gravidade, arrasto e rotação simulada. Com movimento reduzido, o cartão abre imediatamente e a explosão aparece como uma composição estática.

Abra [index.html](./index.html) diretamente no navegador ou publique a raiz em uma hospedagem estática. O motor compila e liga GLSL ES 3.00 em WebGL2, desenha um quad com `TRIANGLE_STRIP` e passa `uResolution`, `uTime`, `uPointer` e `uClick`. As coordenadas do ponteiro e do disparo vão de 0 a 1 com origem no canto inferior esquerdo. O relógio de animação fornece o timestamp do clique.

A resolução acompanha o tamanho de exibição com DPR limitado a 2. O Canvas 2D mantém uma versão da cena quando o WebGL2 está indisponível. A aba oculta suspende a renderização e a preferência de movimento reduzido desativa a animação contínua.
