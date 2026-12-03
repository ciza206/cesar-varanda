#!/usr/bin/env bash
# Tour realista · prepara os ficheiros do Google Flow para a web.
#
# Uso:   ./preparar.sh [pasta_dos_brutos]        (por omissão: media/brutos)
#
# Brutos aceites (nomes exatos, ids iguais aos do tour.json):
#   <id>.png | <id>.jpg | <id>.jpeg | <id>.webp   still da divisão           → stills/<id>.webp + stills/<id>-sd.webp
#   idle-<id>.mp4                                  clip parado (~8 s)         → idle/<id>.mp4 + idle/<id>-sd.mp4 (em loop sem costura)
#   <de>-<para>.mp4                                transição de A para B      → trans/<de>-<para>.mp4 + -sd
#                                                  (o inverso <para>-<de>.mp4 é criado sozinho se não existir nos brutos)
#   filme/NN-<id>.mp4                              capítulo do filme em scroll → filme/<id>/h/0001.webp … (1280×720)
#                                                  (NN = ordem, ex.: 01-exterior-sala.mp4)   filme/<id>/v/0001.webp … (recorte 9:16, 720 px de altura)
#                                                  + filme/filme.json com o n.º de fotogramas de cada capítulo
#
# Variáveis opcionais:
#   CRF=23        qualidade H.264 (menor = melhor e mais pesado)
#   GOP=12        intervalo entre keyframes (12 = saltos rápidos)
#   LOOP=xfade    xfade (dissolve o fim no início) | pingpong (vai e volta) | none
#   FADE=1        segundos do dissolve do loop
#   FORCAR=1      volta a codificar mesmo que o ficheiro web já esteja atualizado
#   FPS=12        fotogramas por segundo que ficam do filme (o Veo dá 24; 12–15 chega para o scroll)
#   QUAL=70       qualidade das imagens do filme (0–100)
#   FORMATO=webp  webp | jpg
#   LARG=1280     largura das imagens 16:9 (computador)      ALT_V=720   altura do recorte vertical (telemóvel)
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IN="${1:-$AQUI/brutos}"
CRF="${CRF:-23}"; GOP="${GOP:-12}"; LOOP="${LOOP:-xfade}"; FADE="${FADE:-1}"; FORCAR="${FORCAR:-0}"
FPS="${FPS:-12}"; QUAL="${QUAL:-70}"; FORMATO="${FORMATO:-webp}"; LARG="${LARG:-1280}"; ALT_V="${ALT_V:-720}"
MANIFEST="$AQUI/tour.json"

command -v ffmpeg >/dev/null || { echo "Falta o ffmpeg (ex.: sudo apt install ffmpeg / brew install ffmpeg)"; exit 1; }
[ -d "$IN" ] || { echo "Pasta de brutos não encontrada: $IN"; exit 1; }
mkdir -p "$AQUI/stills" "$AQUI/idle" "$AQUI/trans" "$AQUI/filme"
shopt -s nullglob nocaseglob

# ids das divisões (lidos do tour.json, fora da lista "filme"): servem para separar "quarto-casa-de-banho" em quarto + casa-de-banho
SEM_FILME() { sed -E '/"filme"[[:space:]]*:/,/\]/d' "$MANIFEST"; }
IDS=()
if [ -f "$MANIFEST" ]; then
  while IFS= read -r l; do IDS+=("$l"); done < <(SEM_FILME | grep -oE '"id"[[:space:]]*:[[:space:]]*"[a-z0-9-]+"' | sed -E 's/.*"([a-z0-9-]+)"$/\1/')
fi
is_id() { local x; for x in "${IDS[@]}"; do [ "$x" = "$1" ] && return 0; done; return 1; }

# separa "<de>-<para>" no 1.º hífen que deixa dois ids conhecidos (põe em $de e $para)
split_ids() {
  local rest="$1" pre_=""; de=""; para=""
  while [[ "$rest" == *-* ]]; do
    pre_="${pre_:+$pre_-}${rest%%-*}"; rest="${rest#*-}"
    if [ "${#IDS[@]}" -eq 0 ] || { is_id "$pre_" && is_id "$rest"; }; then de="$pre_"; para="$rest"; return; fi
  done
}

# precisa de (re)codificar? (saída inexistente ou mais antiga que a entrada)
need() { [ "$FORCAR" = 1 ] || [ ! -s "$2" ] || [ "$1" -nt "$2" ]; }
dur() { ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$1"; }

X264=(-c:v libx264 -preset slow -crf "$CRF" -profile:v high -pix_fmt yuv420p -g "$GOP" -keyint_min "$GOP" -sc_threshold 0 -movflags +faststart -an)
FIT="force_original_aspect_ratio=increase:flags=lanczos"

# codifica um vídeo em 1920×1080 e 960×540 (-sd) numa só passagem; $3 = filtros antes da escala (loop, reverse…)
enc() {
  local in="$1" out="$2" pre="$3" sd="${2%.mp4}-sd.mp4"
  ffmpeg -hide_banner -loglevel error -y -i "$in" -filter_complex \
    "[0:v]${pre}split[x][y];[x]scale=1920:1080:$FIT,crop=1920:1080,setsar=1[hd];[y]scale=960:540:$FIT,crop=960:540,setsar=1[sd]" \
    -map "[hd]" "${X264[@]}" "$out" \
    -map "[sd]" "${X264[@]}" -crf "$((CRF + 2))" "$sd"
  printf '  ✓ %-34s %6s KB  (sd %s KB)\n' "${out#$AQUI/}" "$(( $(stat -c%s "$out") / 1024 ))" "$(( $(stat -c%s "$sd") / 1024 ))"
}

echo "▸ Stills"
for f in "$IN"/*.png "$IN"/*.jpg "$IN"/*.jpeg "$IN"/*.webp; do
  b="$(basename "$f")"; id="${b%.*}"; id="${id,,}"
  [ "${#IDS[@]}" -eq 0 ] || is_id "$id" || { echo "  · ignorado: $b (id não está no tour.json)"; continue; }
  o="$AQUI/stills/$id.webp"
  need "$f" "$o" || { echo "  = stills/$id.webp (já atualizado)"; continue; }
  ffmpeg -hide_banner -loglevel error -y -i "$f" -vf "scale=1920:1080:$FIT,crop=1920:1080" -c:v libwebp -quality 80 "$o"
  ffmpeg -hide_banner -loglevel error -y -i "$f" -vf "scale=960:540:$FIT,crop=960:540" -c:v libwebp -quality 80 "$AQUI/stills/$id-sd.webp"
  echo "  ✓ stills/$id.webp + -sd"
done

echo "▸ Idle (loop)"
for f in "$IN"/idle-*.mp4 "$IN"/idle-*.mov; do
  b="$(basename "$f")"; id="${b#idle-}"; id="${id%.*}"; id="${id,,}"
  o="$AQUI/idle/$id.mp4"
  # sem still? usa o 1.º fotograma do clip (é o mesmo enquadramento onde as transições terminam)
  if [ ! -s "$AQUI/stills/$id.webp" ]; then
    ffmpeg -hide_banner -loglevel error -y -i "$f" -frames:v 1 -vf "scale=1920:1080:$FIT,crop=1920:1080" -c:v libwebp -quality 80 "$AQUI/stills/$id.webp"
    ffmpeg -hide_banner -loglevel error -y -i "$f" -frames:v 1 -vf "scale=960:540:$FIT,crop=960:540" -c:v libwebp -quality 80 "$AQUI/stills/$id-sd.webp"
    echo "  ✓ stills/$id.webp (tirado do idle)"
  fi
  need "$f" "$o" || { echo "  = idle/$id.mp4 (já atualizado)"; continue; }
  case "$LOOP" in
    xfade)
      d="$(dur "$f")"
      off="$(awk -v d="$d" -v f="$FADE" 'BEGIN{ printf "%.3f", d - 2*f }')"
      pre="settb=AVTB,split[a][b];[a]trim=start=$FADE,setpts=PTS-STARTPTS[m];[b]trim=end=$FADE,setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration=$FADE:offset=$off," ;;
    pingpong) pre="split[a][b];[b]reverse,trim=start_frame=1,setpts=PTS-STARTPTS[r];[a][r]concat=n=2:v=1:a=0," ;;
    *) pre="" ;;
  esac
  enc "$f" "$o" "$pre"
done

echo "▸ Transições"
for f in "$IN"/*.mp4 "$IN"/*.mov; do
  b="$(basename "$f")"; s="${b%.*}"; s="${s,,}"
  case "$s" in idle-*) continue ;; esac
  split_ids "$s"
  [ -n "$de" ] || { echo "  · ignorado: $b (não percebi de/para; use <de>-<para>.mp4 com ids do tour.json)"; continue; }
  o="$AQUI/trans/$de-$para.mp4"
  if need "$f" "$o"; then enc "$f" "$o" ""; else echo "  = trans/$de-$para.mp4 (já atualizado)"; fi
  # inverso automático (só se o bruto do inverso não existir)
  inv="$para-$de"
  if [ ! -e "$IN/$inv.mp4" ] && [ ! -e "$IN/$inv.mov" ]; then
    oi="$AQUI/trans/$inv.mp4"
    if need "$f" "$oi"; then enc "$f" "$oi" "reverse,"; echo "    (inverso gerado com reverse)"; else echo "  = trans/$inv.mp4 (já atualizado)"; fi
  fi
done

echo "▸ Filme (capítulos para o scroll)"
case "$FORMATO" in jpg|jpeg) FORMATO=jpg; ENC=(-pix_fmt yuvj420p -c:v mjpeg -q:v "$(( (100 - QUAL) * 30 / 100 + 2 ))") ;; *) FORMATO=webp; ENC=(-c:v libwebp -quality "$QUAL" -compression_level 6 -preset photo) ;; esac
for f in "$IN"/filme/*.mp4 "$IN"/filme/*.mov; do
  b="$(basename "$f")"; s="${b%.*}"; s="${s,,}"
  id="$(printf '%s' "$s" | sed -E 's/^[0-9]+[-_ ]+//')"
  [[ "$id" =~ ^[a-z0-9-]+$ ]] || { echo "  · ignorado: $b (use NN-<id>.mp4, ex.: 01-exterior-sala.mp4)"; continue; }
  d="$AQUI/filme/$id"
  if ! need "$f" "$d/h/0001.$FORMATO"; then echo "  = filme/$id (já atualizado)"; continue; fi
  mkdir -p "$d/h" "$d/v"
  # apaga só os fotogramas antigos deste capítulo (podem sobrar se o clip novo for mais curto)
  find "$d/h" "$d/v" -maxdepth 1 -type f -name '[0-9][0-9][0-9][0-9].*' -delete
  ffmpeg -hide_banner -loglevel error -y -i "$f" -an -vf "fps=$FPS,scale=$LARG:$(( LARG * 9 / 16 )):$FIT,crop=$LARG:$(( LARG * 9 / 16 )),setsar=1" "${ENC[@]}" -start_number 1 "$d/h/%04d.$FORMATO"
  ffmpeg -hide_banner -loglevel error -y -i "$f" -an -vf "fps=$FPS,scale=-2:$ALT_V:flags=lanczos,crop=trunc(ih*9/32)*2:ih,setsar=1" "${ENC[@]}" -start_number 1 "$d/v/%04d.$FORMATO"
  n="$(find "$d/h" -maxdepth 1 -name "*.$FORMATO" | wc -l | tr -d ' ')"
  printf '  ✓ %-34s %4s fotogramas  %6s KB  (telemóvel %s KB)\n' "filme/$id" "$n" "$(du -sk "$d/h" | cut -f1)" "$(du -sk "$d/v" | cut -f1)"
done
# índice: n.º de fotogramas de cada capítulo (a página lê isto; no tour.json pode pôr "frames" à mão)
idx="$AQUI/filme/filme.json"; first=1
{
  printf '{\n  "fps": %s,\n  "ext": "%s",\n  "capitulos": {' "$FPS" "$FORMATO"
  for d in "$AQUI"/filme/*/; do
    id="$(basename "$d")"
    n="$(find "$d/h" -maxdepth 1 -name "[0-9][0-9][0-9][0-9].$FORMATO" 2>/dev/null | wc -l | tr -d ' ')"
    nv="$(find "$d/v" -maxdepth 1 -name "[0-9][0-9][0-9][0-9].$FORMATO" 2>/dev/null | wc -l | tr -d ' ')"
    [ "$n" -gt 0 ] || continue
    [ "$n" = "$nv" ] || echo "  ✗ filme/$id: $n fotogramas em h/ mas $nv em v/ (corra com FORCAR=1)" >&2
    [ $first = 1 ] || printf ','; first=0
    printf '\n    "%s": { "frames": %s }' "$id" "$n"
  done
  printf '\n  }\n}\n'
} > "$idx"
echo "  ✓ filme/filme.json"

# verificação: tudo o que o tour.json pede existe?
if [ -f "$MANIFEST" ]; then
  echo "▸ Verificação do tour.json"
  falta=0
  while IFS= read -r p; do
    for q in "$p" "${p%.*}-sd.${p##*.}"; do
      [ -s "$AQUI/$q" ] || { echo "  ✗ falta: $q"; falta=1; }
    done
    # transições: o inverso também tem de existir (o leitor usa-o para voltar para trás)
    if [[ "$p" == trans/*.mp4 ]]; then
      split_ids "$(basename "$p" .mp4)"
      if [ -n "$de" ]; then
        for q in "trans/$para-$de.mp4" "trans/$para-$de-sd.mp4"; do [ -s "$AQUI/$q" ] || { echo "  ✗ falta: $q"; falta=1; }; done
      fi
    fi
  done < <(SEM_FILME | grep -oE '"(still|idle|src)"[[:space:]]*:[[:space:]]*"[^"]+"' | sed -E 's/.*"([^"]+)"$/\1/')
  # capítulos do filme: cada "src" tem de ter fotogramas nos dois conjuntos
  while IFS= read -r p; do
    for q in "${p%/}/h/0001.$FORMATO" "${p%/}/v/0001.$FORMATO"; do
      [ -s "$AQUI/$q" ] || { echo "  ✗ falta: $q (ponha o clip em brutos/filme/NN-$(basename "$p").mp4)"; falta=1; }
    done
  done < <(sed -nE '/"filme"[[:space:]]*:/,/\]/p' "$MANIFEST" | grep -oE '"src"[[:space:]]*:[[:space:]]*"[^"]+"' | sed -E 's/.*"([^"]+)"$/\1/')
  [ "$falta" = 0 ] && echo "  ✓ todos os ficheiros do tour.json existem (HD + -sd, filme h + v)"
fi
echo "▸ Total web: $(du -ch "$AQUI"/stills "$AQUI"/idle "$AQUI"/trans "$AQUI"/filme | tail -1 | cut -f1)"
