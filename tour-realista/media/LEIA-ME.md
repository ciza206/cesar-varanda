# Tour realista · como pôr os vídeos do Google Flow

A página `tour-realista/` lê tudo de `media/tour.json`. Enquanto lá estiver `"placeholder": true`, aparece o selo
"Pré-visualização · aguarda vídeos reais" e os vídeos são provisórios (feitos a partir do tour 3D).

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

Opções: `CRF=21 ./preparar.sh` (mais qualidade), `LOOP=pingpong ./preparar.sh` (idle vai e volta em vez de dissolver),
`FADE=1.5`, `FORCAR=1` (volta a codificar tudo). Só codifica o que mudou.

Resultado (é isto que vai para o site):

```
media/stills/<id>.webp   media/stills/<id>-sd.webp
media/idle/<id>.mp4      media/idle/<id>-sd.mp4
media/trans/<A>-<B>.mp4  media/trans/<A>-<B>-sd.mp4   (+ o inverso <B>-<A>)
```

A pasta `brutos/` não vai para o git (é pesada).

## 3. Acertar o `tour.json`

```json
{
  "placeholder": false,
  "start": "entrada",
  "reversoAuto": true,
  "sd": true,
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
