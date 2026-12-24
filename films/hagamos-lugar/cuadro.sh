#!/bin/sh
# hoja de contacto: sh cuadro.sh salida.jpg t1 t2 … (4 procesos en paralelo)
cd "$(dirname "$0")"; H=$PWD; O=$1; shift; cd ../..; export LEMO_ANGLE=swiftshader; rm -rf $H/stills; N=$(( ($# + 3) / 4 ))
echo "$@" | tr ' ' '\n' | xargs -P4 -n$N node core/render/still.mjs $H 2>&1 | grep -v "Driver\|note\|optional"
.venv/bin/python core/render/sheet.py $H/$O $(ls -v $H/stills/t_*.jpg) --cols ${COLS:-3} --w 900
