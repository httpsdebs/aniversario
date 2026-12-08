# Feliz Aniversário!!!

A saudação, o bolo com granulado, as piscadas e os efeitos sonoros da primeira versão inspiram uma festa em tela cheia. O fundo é um shader GLSL ES 3.00 e os fogos, as rajadas, a fumaça, as serpentinas e os confetes são desenhados em Canvas 2D. Os fogos usam composição aditiva com `globalCompositeOperation = 'lighter'`. O motor usa `requestAnimationFrame`, limita o DPR a 2 e tem fallback Canvas 2D. A animação pausa quando a página fica oculta e respeita a preferência de movimento reduzido.

- Toque em uma vela para apagá-la imediatamente. Toque no bolo para apagar a próxima vela acesa. Cada pavio tem luz própria no glacê, brasa de um segundo e fumaça.
- **Assoprar velas** apaga uma vela por clique. Segure o botão para apagar as três em sequência, com uma rajada visível por vela. Só depois da última vela a festa dispara e o botão vira **Reacender velas**.
- **Soprar pelo microfone** exibe um medidor de nível e usa um `AnalyserNode` para comparar energia e distribuição de frequências do sinal com o ruído ambiente. O áudio é processado no navegador. O microfone para ao desligar o controle, apagar a última vela ou ocultar a aba. Requer HTTPS ou localhost e permissão de microfone.
- Toque no céu para soltar fogos extras ou em um balão para estourá-lo. **Som festivo** habilita acordes, a melodia de **Parabéns pra Você** e efeitos de sopro e fogos sintetizados via Web Audio API.
