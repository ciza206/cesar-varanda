# Tour realista · como pôr os vídeos do Google Flow

A página `tour-realista/` tem dois modos e lê tudo de `media/tour.json`:

- **Filme** (abre por omissão): o visitante desce a página e um filme contínuo avança fotograma a fotograma —
  exterior da torre → sala → as luzes acendem → suite → vista de cima → de volta à torre — com uma etiqueta pequena
  no canto em cada capítulo e, no fim, o cartão "Quero um site assim →".
- **Explorar livremente** (botão no topo): o leitor divisão a divisão, com idle em loop e transições.
  Abre-se também direto com `#sala`, `#livre` ou `?editar` no endereço.

Enquanto estiver `"placeholder": true`, aparece o selo "Pré-visualização · aguarda vídeos reais" e as imagens são
provisórias (feitas a partir do tour 3D).

## 0. Filme em scroll: os clips a gerar no Flow (Veo)

Seis clips curtos (**16:9, 1080p, 4–8 s**, câmara sempre em movimento lento e contínuo, sem cortes). Cada clip deve
**começar exatamente no último fotograma do anterior** (no Flow: *first frame* = último fotograma do clip anterior;
use "Extend" ou exporte o fotograma). É isso que faz o filme parecer um só plano.

Guarde-os com estes nomes exatos:

```
media/brutos/filme/
  01-exterior-sala.mp4         torre de vidro no skyline ao fim da tarde → a câmara voa até à fachada do 11.º andar e entra na sala (luzes apagadas, luz do dia)
  02-sala-luzes.mp4            sala quase parada (deriva lenta); as luzes acendem: sanca dourada, candeeiros, o dia passa a fim de tarde quente
  03-sala-quarto.mp4           a câmara desliza da sala, pela porta, até à suite master (ainda com as luzes apagadas)
  04-quarto-luzes.mp4          suite quase parada; as luzes acendem (cabeceira, sanca), como na sala
  05-quarto-vista-cima.mp4     a câmara sobe através do teto até uma vista de cima, tipo "casa de bonecas", do apartamento inteiro
  06-vista-cima-exterior.mp4   da vista de cima a câmara sobe e afasta-se até ver a torre inteira no skyline
```

O número `NN-` só serve para ordenar; o id (`exterior-sala`, …) tem de ser igual ao `id` do capítulo em `tour.json`.
Pode ter mais ou menos capítulos: basta acrescentar/remover entradas na lista `"filme"` e os clips correspondentes.

Dicas: a sala e a suite no Flow devem ser as mesmas dos stills do modo livre (mesmo estilo e mobiliário).
Movimento de câmara suave e a velocidade constante = scroll suave. Evite pessoas e texto no ecrã.
O que importa fica no centro da imagem: no telemóvel ao alto só se vê o recorte vertical do meio.

Depois: `./preparar.sh` (ver o ponto 2) e, quando os seis estiverem lá, `"placeholder": false`.

Quem tem "reduzir movimento" ligado no sistema vê o filme em passos: um still por capítulo (por omissão o último
fotograma), com um dissolve entre capítulos.

## 1. O que gerar no Flow (Veo)

Tudo em **16:9, 1080p**. O áudio do Flow é descartado.

| O quê | Como gerar | Nome do ficheiro a guardar em `media/brutos/` |
|---|---|---|
| Still de cada divisão | imagem da divisão, câmara à altura dos olhos | `<id>.png` ou `<id>.jpg` |
| Idle de cada divisão (~8 s) | vídeo a partir do still, câmara quase parada (deriva lenta, sem cortes) | `idle-<id>.mp4` |
| Transição A → B | *first frame* = still de A, *last frame* = still de B, câmara a andar de A para B | `<A>-<B>.mp4` |

Ids das divisões (iguais aos do `tour.json`): `entrada`, `sala`, `cozinha`, `varanda`, `quarto`, `casa-de-banho`.

Ficheiros exatos para o apartamento previsto:

```
media/brutos/
  entrada.png   sala.png   cozinha.png   varanda.png   quarto.png   casa-de-banho.png
  idle-entrada.mp4   idle-sala.mp4   idle-cozinha.mp4   idle-varanda.mp4   idle-quarto.mp4   idle-casa-de-banho.mp4
  entrada-sala.mp4   sala-cozinha.mp4   sala-varanda.mp4   sala-quarto.mp4   quarto-casa-de-banho.mp4
```

**Só é preciso gerar um sentido de cada transição.** O inverso (ex.: `sala-entrada.mp4`) é criado pelo script com o vídeo
ao contrário. Se o inverso ao contrário não ficar bem (pessoas, cortinados ao vento…), gere-o no Flow e ponha-o também em
`brutos/` com o nome `<B>-<A>.mp4`: o script passa a usar esse.

Dicas: o idle deve começar exatamente no still (é onde a transição acaba). Movimento lento no idle = loop invisível.

## 2. Preparar para a web

Precisa do `ffmpeg`. Na pasta `tour-realista/media/`:

```bash
./preparar.sh            # lê media/brutos/ e escreve stills/, idle/ e trans/
```

O script cria, para cada vídeo, uma versão 1920×1080 e uma `-sd` 960×540 (telemóveis): H.264, yuv420p, `+faststart`,
sem áudio, CRF ~23, keyframe a cada 12 fotogramas (saltos rápidos). Os idle ficam em loop sem costura (o fim dissolve-se
no início). Os stills passam a WebP q80 (+ `-sd`). No fim verifica se tudo o que o `tour.json` pede existe.

Para o **filme**, cada `brutos/filme/NN-<id>.mp4` passa a uma sequência de imagens (o scroll desenha-as num canvas,
o que é muito mais suave no telemóvel do que mexer no tempo de um vídeo):

- `filme/<id>/h/0001.webp …` — 16:9, 1280×720 (computador, tablet, telemóvel deitado)
- `filme/<id>/v/0001.webp …` — recorte vertical 9:16 do centro, 720 px de altura (telemóvel ao alto)
- 12 fotogramas por segundo (o Veo dá 24), WebP qualidade 70
- `filme/filme.json` — o n.º de fotogramas de cada capítulo (a página lê-o sozinha)

Um clip de 8 s dá 96 imagens: ~3–5 MB no computador e ~1–2 MB no telemóvel por capítulo. A página carrega o
1.º capítulo inteiro (com a barra de progresso real) e o resto em segundo plano, a começar pelo capítulo onde o visitante está.

Opções: `CRF=21 ./preparar.sh` (mais qualidade), `LOOP=pingpong ./preparar.sh` (idle vai e volta em vez de dissolver),
`FADE=1.5`, `FORCAR=1` (volta a codificar tudo). Só codifica o que mudou.
Filme: `FPS=15` (mais fluido, mais pesado), `QUAL=75`, `FORMATO=jpg`, `LARG=1600`, `ALT_V=960`.

Resultado (é isto que vai para o site):

```
media/stills/<id>.webp   media/stills/<id>-sd.webp
media/idle/<id>.mp4      media/idle/<id>-sd.mp4
media/trans/<A>-<B>.mp4  media/trans/<A>-<B>-sd.mp4   (+ o inverso <B>-<A>)
media/filme/<id>/h/*.webp  media/filme/<id>/v/*.webp  media/filme/filme.json
```

A pasta `brutos/` não vai para o git (é pesada).

## 3. Acertar o `tour.json`

```json
{
  "placeholder": false,
  "start": "entrada",
  "reversoAuto": true,
  "sd": true,
  "filme": [
    { "id": "exterior-sala", "label": "Miradouro Residences · Lisboa", "src": "filme/exterior-sala" },
    { "id": "sala-luzes", "label": "Sala de estar · 11.º andar", "src": "filme/sala-luzes" }
  ],
  "rooms": [
    { "id": "sala", "nome": "Sala de estar", "curto": "Sala", "icone": "sala",
      "m2": 32, "linha": "Vista para o rio",
      "still": "stills/sala.webp", "idle": "idle/sala.mp4",
      "hotspots": [ { "to": "cozinha", "x": 68, "y": 43 } ] }
  ],
  "transitions": [ { "from": "sala", "to": "cozinha", "src": "trans/sala-cozinha.mp4" } ]
}
```

- **`placeholder`**: mudar para `false` quando os vídeos reais estiverem lá (o selo desaparece).
- **`filme`**: os capítulos do filme, pela ordem. `label` = a etiqueta pequena do canto (poucas palavras);
  `src` = a pasta criada pelo `preparar.sh`; `frames` (opcional) = n.º de fotogramas, se não quiser usar o `filme.json`;
  `still` (opcional) = o fotograma (a contar de 0) mostrado a quem tem "reduzir movimento" ligado (por omissão o último).
  Escreva um capítulo por linha (o script lê a lista linha a linha). Sem `filme` (ou sem imagens), a página abre no modo livre.
- **`rooms`**: a ordem é a do dock e do deslizar/setas. `curto` = a palavra no dock. `icone`: `entrada`, `sala`,
  `cozinha`, `quarto`, `varanda`, `banho`, `escritorio` ou `outro`. `m2` e `linha` aparecem pequeninos por baixo do nome.
- **`hotspots`**: `x` e `y` em % do quadro 16:9 (0,0 = canto superior esquerdo), no sítio da porta/passagem.
  Para os medir, abra a página com **`?editar`** (ex.: `tour-realista/?editar`), clique na porta: aparecem as coordenadas
  e ficam copiadas.
- **`foco`** (opcional, 0–100): no telemóvel ao alto só se vê uma faixa do vídeo; por omissão centra-se nas portas,
  com `"foco": 30` força o enquadramento.
- **`transitions`**: só um sentido; com `"reversoAuto": true` o leitor usa `<B>-<A>.mp4` para voltar.
  Divisões que não são vizinhas: o leitor encadeia até 2 transições pelo caminho mais curto; mais longe, faz um
  fundido rápido para branco.
- **`start`**: divisão inicial (também se pode abrir direto numa divisão com `#cozinha` no endereço).

Para acrescentar uma divisão: id novo nos brutos (`escritorio.png`, `idle-escritorio.mp4`, `sala-escritorio.mp4`),
uma entrada em `rooms`, uma em `transitions` e um hotspot na divisão vizinha; depois `./preparar.sh`.
