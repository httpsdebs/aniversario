# Feliz Aniversário!!!

O bolo SVG da primeira versão voltou à cena com olhos que piscam, cobertura e confeitos animados, expressão de esforço ao assoprar, velas que reaparecem em sequência e chamas tremulantes. A saudação original, **Feliz Aniversário!!!**, entra letra por letra e recebe brilho pulsante.

O shader GLSL ES 3.00 desenha o bokeh dourado, as ondas de luz e a iluminação que diminui ao apagar as velas. O motor usa um quad WebGL2 com `TRIANGLE_STRIP`, DPR até 2, fallback Canvas 2D e os uniforms `uResolution`, `uTime`, `uPointer`, `uClick` e `uLit`. A camada de partículas acompanha o refresh da tela por `requestAnimationFrame`, com integração pelo tempo de cada frame. Abas ocultas pausam a renderização e a preferência de movimento reduzido mantém uma composição estática, com reações aos controles.

- Clique ou toque no céu para disparar fogos no ponto escolhido. Fogos automáticos também iluminam o fundo.
- Clique ou toque nos balões para estourá-los. O próximo balão volta a subir.
- Clique no bolo ou em **Assoprar as velas** para disparar confetes e serpentinas. Use **Reacender as velas** para repetir.
- Use **Som festivo** para ativar ou silenciar os efeitos e a melodia sintetizados com Web Audio.

Abra [index.html](./index.html) em um navegador ou publique a raiz como site estático.
