# Feliz Aniversário!!!

O bolo SVG original mantém as piscadas, a montagem da cobertura e dos confeitos, a expressão ao assoprar, as três chamas tremulantes e a saudação **Feliz Aniversário!!!**. O movimento do ponteiro e a intensidade do sopro inclinam as chamas.

- **Assoprar velas** ou tocar no bolo aplica um sopro curto. Segure para manter a pressão. Cada pavio solta fumaça ao apagar. Depois da terceira vela, a chuva de confetes e serpentinas é disparada e o controle muda para **Reacender velas**.
- **Soprar pelo microfone** pede autorização do navegador. O `AnalyserNode` mede a energia do sinal e a distribuição por frequências para detectar o sopro acima do ruído ambiente. O sinal é processado localmente e os dados de áudio não são gravados ou enviados. O microfone para ao desligar o controle, apagar a última vela ou ocultar a aba. O recurso requer HTTPS ou localhost e acesso ao microfone.
- Os fogos reagem a cliques no céu. Os balões sobem continuamente e estouram ao toque. As bandeirinhas reagem ao vento e cada presente abre uma mensagem surpresa.
- **Som festivo** ativa os efeitos e a melodia sintetizada de **Parabéns pra Você** pela Web Audio API.

O shader GLSL ES 3.00 desenha bokeh, ondas de luz e a iluminação do bolo. O Canvas 2D sobreposto desenha rastros dos fogos, fumaça, confetes e serpentinas. A renderização acompanha a taxa de atualização com `requestAnimationFrame`, pausa em aba oculta e limita o DPR a 2. Com movimento reduzido, a cena fica estática enquanto as velas e o detector de sopro continuam operáveis.

Abra [index.html](./index.html) no navegador ou publique a raiz em hospedagem estática.
